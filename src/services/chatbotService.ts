import prisma from '../utils/prisma.js';
import { AppError } from '../middleware/errorHandler.js';
import documentParser from '../utils/documentParser.js';
import { sanitizeMarkdown } from '../utils/textSanitizer.js';
import path from 'path';
import knowledgeBaseService from './knowledgeBaseService.js';

export type ChatTopic = 'CUSTOMER_SERVICE' | 'SCHEDULING' | 'COURSE_SUMMARY';

export class ChatbotService {
  /**
   * Create a new chat session for a user.
   */
  async createSession(userId: number, topic: string) {
    const validTopics: ChatTopic[] = ['CUSTOMER_SERVICE', 'SCHEDULING', 'COURSE_SUMMARY'];
    if (!validTopics.includes(topic as ChatTopic)) {
      throw new AppError(`Invalid topic. Must be one of: ${validTopics.join(', ')}`, 400);
    }

    // Create session in DB
    const session = await prisma.chatSession.create({
      data: {
        userId,
        topic,
      },
      include: {
        messages: true,
      },
    });

    return session;
  }

  /**
   * Get all chat sessions for a user.
   */
  async getSessions(userId: number) {
    const sessions = await prisma.chatSession.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      include: {
        _count: { select: { messages: true } },
      },
    });
    return sessions;
  }

  /**
   * Get message history for a specific chat session.
   */
  async getSessionMessages(userId: number, sessionId: string) {
    const session = await prisma.chatSession.findUnique({
      where: { id: sessionId },
      include: {
        messages: {
          orderBy: { createdAt: 'asc' },
        },
      },
    });

    if (!session) {
      throw new AppError('Chat session not found', 404);
    }

    if (session.userId !== userId) {
      throw new AppError('Access denied: session does not belong to you', 403);
    }

    return session.messages;
  }

  /**
   * Delete a chat session.
   */
  async deleteSession(userId: number, sessionId: string) {
    const session = await prisma.chatSession.findUnique({
      where: { id: sessionId },
    });

    if (!session) {
      throw new AppError('Chat session not found', 404);
    }

    if (session.userId !== userId) {
      throw new AppError('Access denied: session does not belong to you', 403);
    }

    await prisma.chatSession.delete({
      where: { id: sessionId },
    });

    return { success: true, message: 'Chat session deleted successfully' };
  }

  /**
   * Send a user message, query context from DB, query the LLM API (or mock fallback), and save the response.
   */
  async sendMessage(userId: number, sessionId: string, content: string) {
    // 1. Validate session and ownership
    const session = await prisma.chatSession.findUnique({
      where: { id: sessionId },
      include: {
        messages: {
          orderBy: { createdAt: 'asc' },
        },
      },
    });

    if (!session) {
      throw new AppError('Chat session not found', 404);
    }

    if (session.userId !== userId) {
      throw new AppError('Access denied: session does not belong to you', 403);
    }

    if (!content || content.trim().length === 0) {
      throw new AppError('Message content cannot be empty', 400);
    }

    if (content.length > 1000) {
      throw new AppError('Message is too long (maximum 1000 characters)', 400);
    }

    // 2. Save User message in DB
    const userMessage = await prisma.chatMessage.create({
      data: {
        sessionId,
        sender: 'USER',
        content,
      },
    });

    // Add user message to local history array for this request
    const fullHistory = [...session.messages, userMessage];

    // 3. Fetch Database Context based on Topic
    const context = await this.getDatabaseContext(userId, session.topic as ChatTopic);

    // 3.5. Search Knowledge Base for relevant UGN general information
    const knowledgeContext = knowledgeBaseService.searchKnowledge(content, 3);
    const knowledgeText = knowledgeBaseService.formatKnowledgeForContext(knowledgeContext);

    // 4. Construct System Instruction
    const systemInstruction = this.constructSystemInstruction(
      session.topic as ChatTopic, 
      context, 
      knowledgeText
    );

    // 5. Query LLM API
    let botResponse = '';
    try {
      botResponse = await this.callLLM(systemInstruction, fullHistory, content);
    } catch (error: any) {
      console.warn('[Chatbot] LLM API call failed, using mock responder fallback:', error.message);
      botResponse = this.generateMockResponse(session.topic as ChatTopic, context, content);
    }

    // 6. Sanitize markdown (hapus bullet, bold, italic, ***, dsb.) sebelum simpan
    const sanitizedResponse = sanitizeMarkdown(botResponse);

    // 7. Save Bot response in DB
    const botMessage = await prisma.chatMessage.create({
      data: {
        sessionId,
        sender: 'BOT',
        content: sanitizedResponse,
      },
    });

    return botMessage;
  }

  /**
   * Queries relevant academic/personal data based on the topic.
   */
  private async getDatabaseContext(userId: number, topic: ChatTopic): Promise<any> {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { role: true, email: true },
    });

    if (!user) return null;

    if (topic === 'CUSTOMER_SERVICE') {
      const activePaths = await prisma.admissionPath.findMany({
        where: { status: 'ACTIVE' },
        select: { id: true, name: true, startDate: true, endDate: true, description: true },
      });

      const faculties = await prisma.faculty.findMany({
        include: {
          departments: {
            include: {
              majors: {
                select: { id: true, name: true },
              },
            },
          },
        },
      });

      const registration = await prisma.registration.findUnique({
        where: { userId },
        include: {
          registrationData: {
            select: {
              fullName: true,
              email: true,
              phoneNumber: true,
            } as any, // Cast to prevent type mismatch in registrationData fields query
          },
        },
      });

      // Mata kuliah yang DAPAT DIIKUTI oleh pengguna berdasarkan JURUSAN-nya.
      // Kalau pengguna adalah mahasiswa/calon dengan major, ambil daftar mata
      // kuliah pada major tersebut saja — jangan tampilkan semua jurusan.
      let myMajor: { id: number; name: string } | null = null;
      let availableCourses: { id: number; title: string; description: string | null; credits: number }[] = [];

      if (user.role === 'student' || user.role === 'calon_mahasiswa') {
        const student = await prisma.student.findFirst({
          where: { creator: { id: userId }, recordStatus: 'active' },
          select: { majorId: true, major: { select: { id: true, name: true } } },
        });

        if (student?.majorId) {
          myMajor = student.major;
          availableCourses = await prisma.course.findMany({
            where: { majorId: student.majorId, recordStatus: 'active' },
            select: { id: true, title: true, description: true, credits: true },
            orderBy: { title: 'asc' },
          });
        }
      }

      return {
        activePaths,
        faculties,
        registrationStatus: registration?.status || 'NOT_REGISTERED',
        registrationData: registration?.registrationData || null,
        myMajor,
        availableCourses,
      };
    }

    if (topic === 'SCHEDULING') {
      if (user.role === 'student' || user.role === 'calon_mahasiswa') {
        const student = await prisma.student.findFirst({
          where: { creator: { id: userId }, recordStatus: 'active' },
        });

        if (!student) return { message: 'No student record found for this user.' };

        const classStudents = await prisma.classStudent.findMany({
          where: { studentId: student.id },
          include: {
            class: {
              select: {
                id: true,
                name: true,
                courses: {
                  where: { recordStatus: 'active' },
                  select: {
                    id: true,
                    title: true,
                    description: true,
                    assignments: {
                      where: { recordStatus: 'active' },
                      orderBy: { dueDate: 'asc' },
                      select: { id: true, title: true, dueDate: true, maxScore: true },
                    },
                  },
                },
                classLecturers: {
                  include: {
                    lecturer: { select: { fullName: true } },
                  },
                },
              },
            },
          },
        });

        const attendances = await prisma.attendance.findMany({
          where: { studentId: student.id },
          orderBy: { presenseDate: 'desc' },
          take: 10,
          include: { class: { select: { name: true } } },
        });

        return {
          role: 'student',
          classes: classStudents.map((cs) => (cs as any).class),
          recentAttendances: attendances,
        };
      }

      if (user.role === 'lecturer') {
        const lecturer = await prisma.lecturer.findUnique({
          where: { userId },
        });

        if (!lecturer) return { message: 'No lecturer record found for this user.' };

        const classLecturers = await prisma.classLecturer.findMany({
          where: { lecturerId: lecturer.id },
          include: {
            class: {
              select: {
                id: true,
                name: true,
                courses: {
                  where: { recordStatus: 'active' },
                  select: {
                    id: true,
                    title: true,
                    description: true,
                    assignments: {
                      where: { recordStatus: 'active' },
                      orderBy: { dueDate: 'asc' },
                      select: { id: true, title: true, dueDate: true },
                    },
                  },
                },
              },
            },
          },
        });

        return {
          role: 'lecturer',
          lecturerName: lecturer.fullName,
          classes: classLecturers.map((cl) => cl.class),
        };
      }

      return { message: 'Scheduling is only supported for Students and Lecturers.' };
    }

    if (topic === 'COURSE_SUMMARY') {
      if (user.role === 'student' || user.role === 'calon_mahasiswa') {
        const student = await prisma.student.findFirst({
          where: { creator: { id: userId }, recordStatus: 'active' },
        });

        if (!student) return { message: 'No student record found for this user.' };

        const classStudents = await prisma.classStudent.findMany({
          where: { studentId: student.id },
          include: {
            class: {
              select: {
                name: true,
                courses: {
                  where: { recordStatus: 'active' },
                  include: {
                    assignments: {
                      where: { recordStatus: 'active' },
                      include: {
                        submissions: {
                          where: { studentId: student.id },
                          select: { score: true, feedback: true, submittedAt: true },
                        },
                      },
                    },
                  },
                },
              },
            },
          },
        });

        return {
          role: 'student',
          coursesData: classStudents.map((cs) => cs.class),
        };
      }

      if (user.role === 'lecturer') {
        const lecturer = await prisma.lecturer.findUnique({
          where: { userId },
        });

        if (!lecturer) return { message: 'No lecturer record found for this user.' };

        const classLecturers = await prisma.classLecturer.findMany({
          where: { lecturerId: lecturer.id },
          include: {
            class: {
              select: {
                name: true,
                courses: {
                  where: { recordStatus: 'active' },
                  include: {
                    assignments: {
                      where: { recordStatus: 'active' },
                      select: {
                        id: true,
                        title: true,
                        dueDate: true,
                        _count: { select: { submissions: true } },
                      },
                    },
                  },
                },
              },
            },
          },
        });

        return {
          role: 'lecturer',
          coursesData: classLecturers.map((cl) => cl.class),
        };
      }

      return { message: 'Course summarizer is only supported for Students and Lecturers.' };
    }

    return null;
  }

  /**
   * Compiles the system prompt that feeds context to the LLM.
   */
  private constructSystemInstruction(topic: ChatTopic, context: any, knowledgeText?: string): string {
    const ugnScopeEnforcement = knowledgeBaseService.getUGNScopeEnforcement();
    
    const base = `Anda adalah asisten layanan akademik untuk Universitas Global Nusantara (UGN).
Tugas Anda adalah membantu mahasiswa, calon mahasiswa, dan civitas akademika dengan ramah dan jelas.
PENTING: Anda HARUS selalu menjawab dalam Bahasa Indonesia. Jangan gunakan bahasa lain apapun.
PENTING: Nama universitas adalah "Universitas Global Nusantara" (disingkat "UGN"). JANGAN pernah menyebut nama universitas lain (misalnya UIGM atau Universitas Indo Global Mandiri).
${ugnScopeEnforcement}
Ikuti aturan berikut:
- Selalu gunakan Bahasa Indonesia yang sopan, ramah, dan mudah dipahami
- Akui pertanyaan pengguna terlebih dahulu sebelum menjawab
- Ajukan pertanyaan klarifikasi singkat jika diperlukan
- Gunakan hanya informasi yang tersedia dalam basis data yang diberikan
- Jika tidak mengetahui jawabannya, katakan dengan jujur dan tawarkan untuk menghubungkan ke petugas akademik
- Jangan mengarang kebijakan atau janji yang tidak ada
- JANGAN mengarang tanggal, jadwal, atau nominal (misalnya batas/periode pembayaran UKT) yang tidak tercantum dalam data yang diberikan. Jika data tersebut tidak ada, katakan bahwa Anda belum memiliki informasinya dan arahkan pengguna ke petugas akademik.
- Sertakan panduan langkah-langkah yang jelas jika perlu

${knowledgeText ? knowledgeText + '\n---\n' : ''}
`;

    if (topic === 'CUSTOMER_SERVICE') {
      const activePathsText = context?.activePaths?.length
        ? context.activePaths.map((p: any) => `- Jalur: "${p.name}" (${p.startDate.toISOString().split('T')[0]} s/d ${p.endDate.toISOString().split('T')[0]}). Keterangan: ${p.description || 'Tidak ada keterangan'}`).join('\n')
        : 'Tidak ada';

      const facultiesText = context?.faculties?.length
        ? context.faculties.map((f: any) => `- Fakultas: "${f.name}". Program Studi: [${f.departments.flatMap((d: any) => d.majors).map((m: any) => m.name).join(', ')}]`).join('\n')
        : 'Tidak ada';

      const regStatus = context?.registrationStatus || 'BELUM_MENDAFTAR';
      const regDetails = context?.registrationData
        ? `Nama Terdaftar: ${context.registrationData.fullName}, Email: ${context.registrationData.email}, Status: ${regStatus}`
        : `Status pendaftaran pengguna: ${regStatus}`;

      // Mata kuliah yang dapat diikuti pengguna sesuai JURUSAN-nya.
      const majorName = context?.myMajor?.name || null;
      const availableCoursesText = context?.availableCourses?.length
        ? context.availableCourses.map((c: any) => `- "${c.title}" (${c.credits} SKS)${c.description ? `: ${c.description}` : ''}`).join('\n')
        : (majorName ? 'Belum ada mata kuliah aktif yang terdaftar untuk jurusan Anda.' : null);

      const myCoursesSection = majorName
        ? `- Jurusan Pengguna: "${majorName}"
- Mata Kuliah yang Dapat Diikuti Pengguna (khusus jurusan "${majorName}"):\n${availableCoursesText}`
        : `- Jurusan Pengguna: Belum ditentukan (pengguna belum memiliki jurusan/mahasiswa aktif).`;

      return `${base}
Topik: Layanan Pelanggan & Informasi Penerimaan Mahasiswa Baru.
- Jalur Penerimaan Aktif:\n${activePathsText}
- Fakultas dan Program Studi di Kampus:\n${facultiesText}
${myCoursesSection}
- Status Pendaftaran Pengguna Saat Ini:\n${regDetails}
---
ATURAN PENTING MATA KULIAH:
- Jika pengguna bertanya tentang "mata kuliah saya", "mata kuliah untuk saya", "mata kuliah yang bisa saya ambil/ikuti", atau sejenisnya, jawab HANYA dengan daftar "Mata Kuliah yang Dapat Diikuti Pengguna" di atas (sesuai jurusan pengguna). JANGAN menyebutkan mata kuliah dari jurusan lain.
- Jika pengguna belum memiliki jurusan, jelaskan dengan sopan bahwa mata kuliah ditentukan setelah jurusan terdaftar, dan arahkan untuk menyelesaikan pendaftaran.
- Daftar Fakultas & Program Studi hanya untuk pertanyaan umum tentang pilihan prodi kampus, BUKAN untuk menjawab "mata kuliah saya".
PENTING: Jawab HANYA dalam Bahasa Indonesia. Pastikan jawaban ramah dan membimbing pengguna melalui langkah pendaftaran atau persyaratan yang dibutuhkan.`;
    }

    if (topic === 'SCHEDULING') {
      if (context?.role === 'student') {
        const classesText = context.classes?.length
          ? context.classes.map((c: any) => {
            const lecturers = c.classLecturers?.map((cl: any) => cl.lecturer.fullName).join(', ') || 'Belum ada dosen pengampu';
            const courses = c.courses?.map((co: any) => {
              const assignments = co.assignments?.map((a: any) => `- Tugas: "${a.title}" tenggat ${a.dueDate?.toISOString().split('T')[0] || 'N/A'}`).join('\n') || '';
              return `  * Mata Kuliah: "${co.title}" (Dosen: ${lecturers})\n${assignments}`;
            }).join('\n') || '  Tidak ada mata kuliah aktif.';
            return `- Kelas yang Diikuti: "${c.name}"\n${courses}`;
          }).join('\n') : 'Tidak ada kelas yang diikuti.';

        const attendanceText = context.recentAttendances?.length
          ? context.recentAttendances.map((a: any) => `- Hadir di Kelas "${a.class.name}" pada ${a.presenseDate.toISOString().split('T')[0]}`).join('\n')
          : 'Tidak ada riwayat kehadiran terbaru.';

        return `${base}
Topik: Jadwal & Kelas yang Diikuti.
Peran Pengguna: Mahasiswa.
- Jadwal Kelas dan Tugas Mahasiswa:\n${classesText}
- Riwayat Kehadiran Terbaru:\n${attendanceText}
---
Bantu mahasiswa memeriksa daftar kelas, dosen, judul tugas, tenggat waktu, dan kehadiran. Jawab HANYA dalam Bahasa Indonesia.`;
      }

      if (context?.role === 'lecturer') {
        const classesText = context.classes?.length
          ? context.classes.map((c: any) => {
            const courses = c.courses?.map((co: any) => {
              const assignments = co.assignments?.map((a: any) => `- Tugas: "${a.title}" tenggat ${a.dueDate?.toISOString().split('T')[0] || 'N/A'}`).join('\n') || '';
              return `  * Mata Kuliah: "${co.title}"\n${assignments}`;
            }).join('\n') || '  Tidak ada mata kuliah aktif.';
            return `- Kelas yang Diajar: "${c.name}"\n${courses}`;
          }).join('\n') : 'Tidak ada kelas yang diajarkan.';

        return `${base}
Topik: Jadwal Mengajar & Tugas.
Peran Pengguna: Dosen (Nama: ${context.lecturerName || 'Tidak Diketahui'}).
- Jadwal Mengajar:\n${classesText}
---
Bantu dosen dengan jadwal mengajar, mata kuliah yang diajarkan, dan tugas yang telah ditetapkan. Jawab HANYA dalam Bahasa Indonesia.`;
      }

      return `${base}
Topik: Jadwal.
Konteks: ${context?.message || 'Tidak ada konteks jadwal'}`;
    }

    if (topic === 'COURSE_SUMMARY') {
      if (context?.role === 'student') {
        const coursesText = context.coursesData?.length
          ? context.coursesData.map((c: any) => {
            return c.courses?.map((co: any) => {
              const assignments = co.assignments?.map((a: any) => {
                const submission = a.submissions?.[0];
                const subStatus = submission
                  ? `Dikumpulkan pada ${submission.submittedAt.toISOString().split('T')[0]}. Nilai: ${submission.score !== null ? submission.score : 'Menunggu penilaian'}. Umpan Balik: ${submission.feedback || 'Tidak ada'}`
                  : 'Belum dikumpulkan';
                return `  * Assignment: "${a.title}" (${subStatus})`;
              }).join('\n') || '  Tidak ada tugas';
              return `- Mata Kuliah: "${co.title}" (Kelas: ${c.name})\n  Deskripsi: ${co.description || 'Tidak ada deskripsi'}\n${assignments}`;
            }).join('\n');
          }).join('\n') : 'Tidak ada data mata kuliah.';

        return `${base}
Topik: Ringkasan Mata Kuliah.
Peran Pengguna: Mahasiswa.
- Mata Kuliah yang Diikuti dan Performa:\n${coursesText}
---
Ringkas mata kuliah mahasiswa, nilai performa, status pengumpulan tugas, dan umpan balik. Jawab HANYA dalam Bahasa Indonesia.`;
      }

      if (context?.role === 'lecturer') {
        const coursesText = context.coursesData?.length
          ? context.coursesData.map((c: any) => {
            return c.courses?.map((co: any) => {
              const assignments = co.assignments?.map((a: any) => {
                return `  * Assignment: "${a.title}" (Tenggat: ${a.dueDate?.toISOString().split('T')[0] || 'N/A'}, Jumlah pengumpulan: ${a._count?.submissions || 0})`;
              }).join('\n') || '  Tidak ada tugas';
              return `- Mata Kuliah: "${co.title}" (Kelas: ${c.name})\n  Deskripsi: ${co.description || 'Tidak ada deskripsi'}\n${assignments}`;
            }).join('\n');
          }).join('\n') : 'Tidak ada data mata kuliah.';

        return `${base}
Topik: Ringkasan Mata Kuliah.
Peran Pengguna: Dosen.
- Courses and Assignment Configurations:\n${coursesText}
---
Ringkas mata kuliah yang diajarkan dosen, beserta deskripsi dan detail tugas (termasuk jumlah mahasiswa yang mengumpulkan). Jawab HANYA dalam Bahasa Indonesia.`;
      }

      return `${base}
Topik: Ringkasan Mata Kuliah.
Konteks: ${context?.message || 'No course context'}`;
    }

    return base;
  }

  /**
   * Helper that executes the call to the configured LLM API.
   */
  private async callLLM(systemInstruction: string, history: any[], userMessage: string): Promise<string> {
    const provider = process.env.CHATBOT_PROVIDER || 'ollama';
    const apiUrl = process.env.CHATBOT_API_URL || 'http://localhost:11434';
    const model = process.env.CHATBOT_MODEL || 'gemma3:1b';
    const apiKey = process.env.CHATBOT_API_KEY || '';

    // Ignore calling the actual API if the key is default test key or empty for Gemini/OpenAI
    if ((provider === 'gemini' && (!apiKey || apiKey === 'test_api_key')) ||
      (provider === 'openai' && (!apiKey || apiKey === 'test_api_key'))) {
      throw new Error('API key is unconfigured');
    }

    // 1. Ollama Provider
    if (provider === 'ollama') {
      const url = apiUrl.endsWith('/api/chat') ? apiUrl : `${apiUrl.replace(/\/$/, '')}/api/chat`;

      const messages = [
        { role: 'system', content: systemInstruction },
        ...history.map((m) => ({
          role: m.sender === 'USER' ? 'user' : 'assistant',
          content: m.content,
        })),
        { role: 'user', content: userMessage },
      ];

      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ model, messages, stream: false }),
        signal: AbortSignal.timeout(120_000), // 2 min — model may need cold-load time
      });

      if (!response.ok) {
        throw new Error(`Ollama response error: ${response.statusText}`);
      }

      const data: any = await response.json();
      return data?.message?.content || '';
    }

    // 2. OpenAI-compatible Provider
    if (provider === 'openai') {
      const url = apiUrl.endsWith('/v1/chat/completions') ? apiUrl : `${apiUrl.replace(/\/$/, '')}/v1/chat/completions`;

      const messages = [
        { role: 'system', content: systemInstruction },
        ...history.map((m) => ({
          role: m.sender === 'USER' ? 'user' : 'assistant',
          content: m.content,
        })),
        { role: 'user', content: userMessage },
      ];

      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (apiKey) {
        headers['Authorization'] = `Bearer ${apiKey}`;
      }

      const response = await fetch(url, {
        method: 'POST',
        headers,
        body: JSON.stringify({ model, messages, stream: false }),
      });

      if (!response.ok) {
        throw new Error(`OpenAI-compatible endpoint error: ${response.statusText}`);
      }

      const data: any = await response.json();
      return data?.choices?.[0]?.message?.content || '';
    }

    // 3. Gemini Provider
    if (provider === 'gemini') {
      const geminiModel = model.includes('gemini') ? model : 'gemini-1.5-flash';
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${geminiModel}:generateContent?key=${apiKey}`;

      const contents = history.map((m) => ({
        role: m.sender === 'USER' ? 'user' : 'model',
        parts: [{ text: m.content }],
      }));

      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents,
          systemInstruction: {
            parts: [{ text: systemInstruction }],
          },
        }),
      });

      if (!response.ok) {
        throw new Error(`Gemini response error: ${response.statusText}`);
      }

      const data: any = await response.json();
      return data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
    }

    throw new Error(`Unknown provider: ${provider}`);
  }

  /**
   * Static mock responder in case of network failures or missing API credentials.
   */
  private generateMockResponse(topic: ChatTopic, context: any, message: string): string {
    const normalizedQuery = message.toLowerCase();

    if (topic === 'CUSTOMER_SERVICE') {
      if (normalizedQuery.includes('path') || normalizedQuery.includes('jalur') || normalizedQuery.includes('daftar') || normalizedQuery.includes('register')) {
        if (context?.activePaths?.length) {
          const pathList = context.activePaths.map((p: any) => `• *${p.name}* (Tersedia hingga ${p.endDate.toISOString().split('T')[0]}): ${p.description || 'Tidak ada keterangan'}`).join('\n');
          return `Berikut adalah jalur penerimaan aktif di kampus kami:\n\n${pathList}\n\nAnda dapat mendaftar langsung melalui portal pendaftaran di dashboard Anda!`;
        }
        return `Saat ini belum ada jalur penerimaan yang aktif. Silakan cek kembali nanti atau hubungi tim dukungan kami.`;
      }

      // Pertanyaan tentang mata kuliah pengguna → jawab sesuai JURUSAN pengguna.
      // Dicek lebih dulu agar tidak salah tertangkap cabang "jurusan"/"saya".
      if (
        normalizedQuery.includes('mata kuliah') ||
        normalizedQuery.includes('matkul') ||
        normalizedQuery.includes('mata pelajaran') ||
        normalizedQuery.includes('materi kuliah') ||
        normalizedQuery.includes('course')
      ) {
        const majorName = context?.myMajor?.name || null;
        if (!majorName) {
          return `Mata kuliah yang dapat Anda ikuti ditentukan berdasarkan jurusan Anda. Saat ini jurusan Anda belum ditentukan, jadi silakan selesaikan proses pendaftaran terlebih dahulu agar daftar mata kuliah dapat ditampilkan.`;
        }
        if (context?.availableCourses?.length) {
          const courseList = context.availableCourses
            .map((c: any) => `- ${c.title} (${c.credits} SKS)${c.description ? `: ${c.description}` : ''}`)
            .join('\n');
          return `Berikut mata kuliah yang dapat Anda ikuti sesuai jurusan Anda (${majorName}):\n\n${courseList}\n\nBeritahu saya jika ingin penjelasan salah satu mata kuliah.`;
        }
        return `Saat ini belum ada mata kuliah aktif yang terdaftar untuk jurusan Anda (${majorName}). Silakan cek kembali nanti atau hubungi petugas akademik.`;
      }

      if (normalizedQuery.includes('faculty') || normalizedQuery.includes('fakultas') || normalizedQuery.includes('major') || normalizedQuery.includes('jurusan')) {
        if (context?.faculties?.length) {
          const facultyList = context.faculties.map((f: any) => `• *${f.name}*\n  Program Studi: ${f.departments.flatMap((d: any) => d.majors).map((m: any) => m.name).join(', ')}`).join('\n\n');
          return `Kampus UGN menawarkan fakultas dan program studi berikut:\n\n${facultyList}\n\nBeritahu saya jika ingin mengetahui lebih lanjut tentang program studi tertentu!`;
        }
        return `Kami memiliki berbagai pilihan fakultas dan program studi. Silakan rujuk katalog resmi atau konfigurasi pendaftaran universitas untuk detailnya.`;
      }

      if (normalizedQuery.includes('status') || normalizedQuery.includes('registrasi') || normalizedQuery.includes('my registration') || normalizedQuery.includes('saya')) {
        const status = context?.registrationStatus || 'NOT_REGISTERED';
        if (context?.registrationData) {
          return `Status pendaftaran Anda saat ini adalah **${status.toUpperCase()}**.
- Nama: ${context.registrationData.fullName}
- Email: ${context.registrationData.email}
- Nomor Telepon: ${context.registrationData.phoneNumber || 'Tidak tersedia'}

Jika perlu memperbarui informasi pendaftaran, silakan periksa formulir di dashboard profil Anda.`;
        }
        return `Anda belum memulai jalur pendaftaran. Silakan pilih jalur penerimaan aktif untuk memulai!`;
      }

      return `Halo! Saya asisten layanan mahasiswa UGN. Saya dapat membantu Anda dengan:\n1. Jalur Penerimaan Aktif (tanya: "jalur penerimaan apa yang sedang buka?")\n2. Fakultas dan Program Studi (tanya: "program studi apa saja yang tersedia?")\n3. Status Pendaftaran Anda (tanya: "cek status pendaftaran saya")\n\nAda yang bisa saya bantu?`;
    }

    if (topic === 'SCHEDULING') {
      if (context?.role === 'student') {
        if (context.classes?.length) {
          const classList = context.classes.map((c: any) => {
            const courseTitles = c.courses?.map((co: any) => `  - *${co.title}*`).join('\n') || '  - Tidak ada mata kuliah';
            return `• Class: **${c.name}**\n${courseTitles}`;
          }).join('\n');

          let upcomingAssignments = '';
          context.classes.forEach((c: any) => {
            c.courses?.forEach((co: any) => {
              co.assignments?.forEach((a: any) => {
                upcomingAssignments += `• *${a.title}* (Course: ${co.title}) — Tenggat: ${a.dueDate?.toISOString().split('T')[0] || 'N/A'}\n`;
              });
            });
          });

          return `Berikut ringkasan jadwal akademik Anda:\n\n*Kelas & Mata Kuliah yang Diikuti:*\n${classList}\n\n*Tugas Mendatang:*\n${upcomingAssignments || 'Tidak ada tugas mendatang yang harus diselesaikan!'}`;
        }
        return `Tampaknya Anda belum terdaftar di kelas aktif manapun. Silakan hubungi bagian administrasi akademik.`;
      }

      if (context?.role === 'lecturer') {
        if (context.classes?.length) {
          const classList = context.classes.map((c: any) => {
            const courses = c.courses?.map((co: any) => `  - *${co.title}* (with ${co.assignments?.length || 0} assignments)`).join('\n') || '  - Tidak ada mata kuliah aktif';
            return `• Class: **${c.name}**\n${courses}`;
          }).join('\n');

          return `Halo Bapak/Ibu ${context.lecturerName || 'Dosen'}. Berikut jadwal mengajar Anda:\n\n${classList}\n\nSilakan tanyakan detail kelas atau mata kuliah tertentu!`;
        }
        return `Anda belum ditugaskan untuk mengajar kelas aktif saat ini.`;
      }

      return `Asisten Jadwal: ${context?.message || 'Konteks jadwal tidak ditemukan. Pastikan Anda login sebagai mahasiswa atau dosen.'}`;
    }

    if (topic === 'COURSE_SUMMARY') {
      if (context?.role === 'student') {
        if (context.coursesData?.length) {
          let summary = 'Berikut ringkasan performa dan perkembangan mata kuliah Anda:\n\n';

          context.coursesData.forEach((c: any) => {
            c.courses?.forEach((co: any) => {
              summary += `*${co.title}* (${c.name})\n`;
              summary += `  Deskripsi: ${co.description || 'Tidak ada deskripsi.'}\n`;

              if (co.assignments?.length) {
                summary += `  Status Tugas:\n`;
                co.assignments.forEach((a: any) => {
                  const sub = a.submissions?.[0];
                  if (sub) {
                    summary += `    - "${a.title}": **Sudah Dikumpulkan**. Nilai: ${sub.score !== null ? sub.score : 'Menunggu penilaian'}\n`;
                  } else {
                    summary += `    - "${a.title}": **Belum Dikumpulkan**\n`;
                  }
                });
              } else {
                summary += `  Belum ada tugas yang ditetapkan untuk mata kuliah ini.\n`;
              }
              summary += '\n';
            });
          });

          return summary;
        }
        return `Anda belum memiliki data mata kuliah yang dapat diringkas saat ini.`;
      }

      if (context?.role === 'lecturer') {
        if (context.coursesData?.length) {
          let summary = `Berikut ringkasan mata kuliah yang Anda ajarkan:\n\n`;

          context.coursesData.forEach((c: any) => {
            c.courses?.forEach((co: any) => {
              summary += `*${co.title}* (Class: ${c.name})\n`;
              summary += `  Deskripsi: ${co.description || 'Tidak ada deskripsi.'}\n`;
              if (co.assignments?.length) {
                summary += `  Tugas:\n`;
                co.assignments.forEach((a: any) => {
                  summary += `    - "${a.title}" (Tenggat: ${a.dueDate?.toISOString().split('T')[0] || 'N/A'}) — pengumpulan: ${a._count?.submissions || 0}\n`;
                });
              } else {
                summary += `  Belum ada tugas yang ditetapkan.\n`;
              }
              summary += '\n';
            });
          });

          return summary;
        }
        return `Anda belum mengajar mata kuliah aktif saat ini.`;
      }

      return `Asisten Ringkasan Mata Kuliah: ${context?.message || 'Konteks mata kuliah tidak ditemukan. Pastikan Anda login sebagai mahasiswa atau dosen.'}`;
    }

    return `Halo! Saya dapat membantu meringkas dan mengambil informasi akademik Anda. Silakan tanyakan apa saja!`;
  }

  /**
   * Summarize a course material document (PDF/TXT).
   * Reads the document, extracts text, and sends it to LLM for summarization.
   */
  async summarizeMaterial(userId: number, materialId: number, forceRefresh = false) {
    // 1. Fetch the material from database
    const material = await prisma.courseMaterial.findUnique({
      where: { id: materialId },
      include: {
        course: {
          select: {
            id: true,
            title: true,
            classId: true,
          },
        },
      },
    });

    if (!material || material.recordStatus !== 'active') {
      throw new AppError('Material not found', 404);
    }

    if (!material.fileUrl) {
      throw new AppError('This material has no attached document', 400);
    }

    // 2. Check user access (student enrolled in course or lecturer teaching it)
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { role: true },
    });

    if (!user) {
      throw new AppError('User not found', 404);
    }

    let hasAccess = false;

    if (user.role === 'admin') {
      hasAccess = true;
    } else if (user.role === 'lecturer') {
      const lecturer = await prisma.lecturer.findUnique({
        where: { userId },
      });

      if (lecturer) {
        const teachingClass = await prisma.classLecturer.findFirst({
          where: {
            lecturerId: lecturer.id,
            classId: material.course.classId,
          },
        });
        hasAccess = !!teachingClass;
      }
    } else if (user.role === 'student' || user.role === 'calon_mahasiswa') {
      const student = await prisma.student.findFirst({
        where: {
          creator: { id: userId },
          recordStatus: 'active',
        },
      });

      if (student) {
        const enrollment = await prisma.classStudent.findFirst({
          where: {
            studentId: student.id,
            classId: material.course.classId,
          },
        });
        hasAccess = !!enrollment;
      }
    }

    if (!hasAccess) {
      throw new AppError('Access denied: you are not enrolled in this course', 403);
    }

    // 2b. Cache hit — serve the stored summary and skip both the document
    // parsing and the (expensive) LLM call. Sanitize cache before returning.
    const cachedMaterial = material as typeof material & {
      aiSummary: string | null;
      aiSummarySourceUrl: string | null;
      aiSummaryGeneratedAt: Date | null;
    };

    if (
      !forceRefresh &&
      cachedMaterial.aiSummary &&
      cachedMaterial.aiSummarySourceUrl === material.fileUrl
    ) {
      return {
        material: {
          id: material.id,
          title: material.title,
          description: material.description,
          fileUrl: material.fileUrl,
          course: material.course.title,
        },
        summary: sanitizeMarkdown(cachedMaterial.aiSummary), // Sanitasi cache
        cached: true,
        generatedAt: cachedMaterial.aiSummaryGeneratedAt,
      };
    }

    // 3. Parse the document
    const uploadsRoot = path.resolve(process.cwd(), 'uploads');
    const relativePath = material.fileUrl.replace(/^\/?uploads\/?/, '');
    const filePath = path.resolve(uploadsRoot, relativePath);

    if (filePath !== uploadsRoot && !filePath.startsWith(uploadsRoot + path.sep)) {
      throw new AppError('Invalid material file path', 400);
    }

    let parsedDoc;
    try {
      parsedDoc = await documentParser.parseDocument(filePath);
    } catch (error: any) {
      throw new AppError(`Failed to parse document: ${error.message}`, 500);
    }

    // 4. Truncate text if too long
    const truncatedText = documentParser.truncateText(parsedDoc.text, 15000);

    // 5. Construct summarization prompt
    const systemInstruction = `Kamu adalah asisten akademik. Tugasmu hanya satu: meringkas dokumen dalam Bahasa Indonesia. WAJIB menulis dalam Bahasa Indonesia. DILARANG menulis dalam bahasa lain.`;

    const userPrompt = `INSTRUKSI: Tulis ringkasan singkat dalam BAHASA INDONESIA. Maksimal 5 kalimat. Tanpa judul, tanpa poin, tanpa markdown.

Dokumen:
Judul: "${material.title}"
Mata Kuliah: "${material.course.title}"
${material.description ? `Deskripsi: ${material.description}` : ''}

Isi dokumen:
${truncatedText}

RINGKASAN DALAM BAHASA INDONESIA (langsung mulai kalimat pertama, tanpa awalan):`;


    // 6. Deklarasikan variabel kontrol sekali saja
    let summary = '';
    let llmSucceeded = false;

    // 7. Panggil LLM dan lakukan sanitasi
    try {
      const rawSummary = await this.callLLM(systemInstruction, [], userPrompt);

      // Pembersihan markdown dari output LLM
      summary = sanitizeMarkdown(rawSummary);
      llmSucceeded = true;
    } catch (error: any) {
      console.warn('[Chatbot] LLM API call failed for document summarization:', error.message);

      // Fallback jika LLM gagal
      const paragraphs = parsedDoc.text.split('\n\n').filter((p: string) => p.trim().length > 50);
      const preview = paragraphs.slice(0, 3).join('\n\n');
      summary = sanitizeMarkdown(preview);
    }

    // 8. Persist summary ke database
    let generatedAt: Date | null = null;
    if (llmSucceeded && summary && summary.trim().length > 0) {
      const updated = await prisma.courseMaterial.update({
        where: { id: material.id },
        data: {
          aiSummary: summary,
          aiSummarySourceUrl: material.fileUrl,
          aiSummaryGeneratedAt: new Date(),
        },
        select: { aiSummaryGeneratedAt: true },
      });
      generatedAt = updated.aiSummaryGeneratedAt;
    }

    return {
      material: {
        id: material.id,
        title: material.title,
        description: material.description,
        fileUrl: material.fileUrl,
        course: material.course.title,
      },
      documentInfo: {
        fileType: parsedDoc.fileType,
        pageCount: parsedDoc.pageCount,
        textLength: parsedDoc.text.length,
        truncated: parsedDoc.text.length > 15000,
      },
      summary,
      cached: false,
      generatedAt,
    };
  }
}

export default new ChatbotService();
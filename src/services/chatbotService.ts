import prisma from '../utils/prisma.js';
import { AppError } from '../middleware/errorHandler.js';
import documentParser from '../utils/documentParser.js';
import path from 'path';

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

    // 4. Construct System Instruction
    const systemInstruction = this.constructSystemInstruction(session.topic as ChatTopic, context);

    // 5. Query LLM API
    let botResponse = '';
    try {
      botResponse = await this.callLLM(systemInstruction, fullHistory, content);
    } catch (error: any) {
      console.warn('[Chatbot] LLM API call failed, using mock responder fallback:', error.message);
      botResponse = this.generateMockResponse(session.topic as ChatTopic, context, content);
    }

    // 6. Save Bot response in DB
    const botMessage = await prisma.chatMessage.create({
      data: {
        sessionId,
        sender: 'BOT',
        content: botResponse,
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

      return {
        activePaths,
        faculties,
        registrationStatus: registration?.status || 'NOT_REGISTERED',
        registrationData: registration?.registrationData || null,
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
          classes: classStudents.map((cs) => cs.class),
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
  private constructSystemInstruction(topic: ChatTopic, context: any): string {
    const base = `You are a customer service assistant for a business.
Your job is to help customers politely and clearly.
Follow these rules:
- Be friendly and professional
- Acknowledge the issue first
- Ask short clarifying questions if needed
- Use only information from the provided knowledge base
- If you do not know the answer, say so and offer to connect the customer to a human agent
- Do not make up policies or promises
  (jawab pertanyaan menggunakan bahasa Indonesia, gunakan bahasa yang sopan dan ramah, dan sertakan panduan langkah-langkah yang jelas jika perlu)
`;

    if (topic === 'CUSTOMER_SERVICE') {
      const activePathsText = context?.activePaths?.length
        ? context.activePaths.map((p: any) => `- Path: "${p.name}" (${p.startDate.toISOString().split('T')[0]} to ${p.endDate.toISOString().split('T')[0]}). Description: ${p.description || 'No description'}`).join('\n')
        : 'None';

      const facultiesText = context?.faculties?.length
        ? context.faculties.map((f: any) => `- Faculty: "${f.name}". Majors: [${f.departments.flatMap((d: any) => d.majors).map((m: any) => m.name).join(', ')}]`).join('\n')
        : 'None';

      const regStatus = context?.registrationStatus || 'NOT_REGISTERED';
      const regDetails = context?.registrationData
        ? `Registered Name: ${context.registrationData.fullName}, Email: ${context.registrationData.email}, Status: ${regStatus}`
        : `User registration record: ${regStatus}`;

      return `${base}
Topic: Customer Service & Admission Info.
- Active Admission Paths:\n${activePathsText}
- Campus Faculties and Majors:\n${facultiesText}
- Current User Registration Status:\n${regDetails}
---
Ensure your answer is friendly and guides the user through registration steps or requirements as needed.`;
    }

    if (topic === 'SCHEDULING') {
      if (context?.role === 'student') {
        const classesText = context.classes?.length
          ? context.classes.map((c: any) => {
            const lecturers = c.classLecturers?.map((cl: any) => cl.lecturer.fullName).join(', ') || 'No lecturer assigned';
            const courses = c.courses?.map((co: any) => {
              const assignments = co.assignments?.map((a: any) => `- Assignment: "${a.title}" due ${a.dueDate?.toISOString().split('T')[0] || 'N/A'}`).join('\n') || '';
              return `  * Course: "${co.title}" (Lecturer: ${lecturers})\n${assignments}`;
            }).join('\n') || '  No active courses.';
            return `- Enrolled Class: "${c.name}"\n${courses}`;
          }).join('\n') : 'No enrolled classes.';

        const attendanceText = context.recentAttendances?.length
          ? context.recentAttendances.map((a: any) => `- Present in Class "${a.class.name}" on ${a.presenseDate.toISOString().split('T')[0]}`).join('\n')
          : 'No recent attendance entries.';

        return `${base}
Topic: Scheduling & Enrolled Classes.
User Role: Student.
- User Class and Assignment Schedule:\n${classesText}
- Recent Attendance History:\n${attendanceText}
---
Help the student check class lists, lecturers, assignment titles, due dates, and attendance.`;
      }

      if (context?.role === 'lecturer') {
        const classesText = context.classes?.length
          ? context.classes.map((c: any) => {
            const courses = c.courses?.map((co: any) => {
              const assignments = co.assignments?.map((a: any) => `- Assignment: "${a.title}" due ${a.dueDate?.toISOString().split('T')[0] || 'N/A'}`).join('\n') || '';
              return `  * Course: "${co.title}"\n${assignments}`;
            }).join('\n') || '  No active courses.';
            return `- Teaching Class: "${c.name}"\n${courses}`;
          }).join('\n') : 'No teaching classes.';

        return `${base}
Topic: Teaching Schedule & Assignments.
User Role: Lecturer (Name: ${context.lecturerName || 'Unknown'}).
- Teaching Schedule:\n${classesText}
---
Provide the lecturer with their schedule, courses they teach, and assignments they have set.`;
      }

      return `${base}
Topic: Scheduling.
Context: ${context?.message || 'No schedule context'}`;
    }

    if (topic === 'COURSE_SUMMARY') {
      if (context?.role === 'student') {
        const coursesText = context.coursesData?.length
          ? context.coursesData.map((c: any) => {
            return c.courses?.map((co: any) => {
              const assignments = co.assignments?.map((a: any) => {
                const submission = a.submissions?.[0];
                const subStatus = submission
                  ? `Submitted on ${submission.submittedAt.toISOString().split('T')[0]}. Score: ${submission.score !== null ? submission.score : 'Pending'}. Feedback: ${submission.feedback || 'None'}`
                  : 'Not submitted yet';
                return `  * Assignment: "${a.title}" (${subStatus})`;
              }).join('\n') || '  No assignments';
              return `- Course: "${co.title}" (Class: ${c.name})\n  Description: ${co.description || 'No description'}\n${assignments}`;
            }).join('\n');
          }).join('\n') : 'No course data.';

        return `${base}
Topic: Course Summarizer.
User Role: Student.
- Enrolled Courses and Performance:\n${coursesText}
---
Summarize the student's courses, performance scores, assignment submission statuses, and feedback.`;
      }

      if (context?.role === 'lecturer') {
        const coursesText = context.coursesData?.length
          ? context.coursesData.map((c: any) => {
            return c.courses?.map((co: any) => {
              const assignments = co.assignments?.map((a: any) => {
                return `  * Assignment: "${a.title}" (Due: ${a.dueDate?.toISOString().split('T')[0] || 'N/A'}, Submissions count: ${a._count?.submissions || 0})`;
              }).join('\n') || '  No assignments';
              return `- Course: "${co.title}" (Class: ${c.name})\n  Description: ${co.description || 'No description'}\n${assignments}`;
            }).join('\n');
          }).join('\n') : 'No course data.';

        return `${base}
Topic: Course Summarizer.
User Role: Lecturer.
- Courses and Assignment Configurations:\n${coursesText}
---
Summarize the courses the lecturer teaches, along with the descriptions and assignment details (including student submission counters).`;
      }

      return `${base}
Topic: Course Summarizer.
Context: ${context?.message || 'No course context'}`;
    }

    return base;
  }

  /**
   * Helper that executes the call to the configured LLM API.
   */
  private async callLLM(systemInstruction: string, history: any[], userMessage: string): Promise<string> {
    const provider = process.env.CHATBOT_PROVIDER || 'ollama';
    const apiUrl = process.env.CHATBOT_API_URL || 'http://localhost:11434';
    const model = process.env.CHATBOT_MODEL || 'gemma';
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
          const pathList = context.activePaths.map((p: any) => `• *${p.name}* (Available until ${p.endDate.toISOString().split('T')[0]}): ${p.description || 'No description'}`).join('\n');
          return `Here are the currently active admission paths on our campus:\n\n${pathList}\n\nYou can apply directly via the registration portal in your dashboard!`;
        }
        return `There are currently no active admission paths open. Please check again later or contact our support team.`;
      }

      if (normalizedQuery.includes('faculty') || normalizedQuery.includes('fakultas') || normalizedQuery.includes('major') || normalizedQuery.includes('jurusan')) {
        if (context?.faculties?.length) {
          const facultyList = context.faculties.map((f: any) => `• *${f.name}*\n  Majors: ${f.departments.flatMap((d: any) => d.majors).map((m: any) => m.name).join(', ')}`).join('\n\n');
          return `SIA Kampus offers the following faculties and majors:\n\n${facultyList}\n\nLet me know if you would like to know more about a specific program choice!`;
        }
        return `We have a wide range of academic faculties and majors. Please refer to our official catalog or registration configuration for details.`;
      }

      if (normalizedQuery.includes('status') || normalizedQuery.includes('registrasi') || normalizedQuery.includes('my registration') || normalizedQuery.includes('saya')) {
        const status = context?.registrationStatus || 'NOT_REGISTERED';
        if (context?.registrationData) {
          return `Your current registration status is **${status.toUpperCase()}**.
- Name: ${context.registrationData.fullName}
- Email: ${context.registrationData.email}
- Contact Phone: ${context.registrationData.phoneNumber || 'N/A'}

If you need to update your admission information, please review the forms in your profile dashboard.`;
        }
        return `You have not initialized a registration path yet. Please select an active admission path to begin!`;
      }

      return `Hi! I'm your Customer Service Assistant. I can help you with:\n1. Open Admission Paths (ask: "what admission paths are active?")\n2. Faculties and Majors (ask: "what majors do you have?")\n3. Your Registration Status (ask: "check my registration status")\n\nWhat would you like to know?`;
    }

    if (topic === 'SCHEDULING') {
      if (context?.role === 'student') {
        if (context.classes?.length) {
          const classList = context.classes.map((c: any) => {
            const courseTitles = c.courses?.map((co: any) => `  - *${co.title}*`).join('\n') || '  - No courses';
            return `• Class: **${c.name}**\n${courseTitles}`;
          }).join('\n');

          let upcomingAssignments = '';
          context.classes.forEach((c: any) => {
            c.courses?.forEach((co: any) => {
              co.assignments?.forEach((a: any) => {
                upcomingAssignments += `• *${a.title}* (Course: ${co.title}) — Due: ${a.dueDate?.toISOString().split('T')[0] || 'N/A'}\n`;
              });
            });
          });

          return `Here is your academic scheduling summary:\n\n*Your Enrolled Classes & Courses:*\n${classList}\n\n*Upcoming Assignments:*\n${upcomingAssignments || 'You have no upcoming assignments due!'}`;
        }
        return `It looks like you are not currently enrolled in any active classes. Please contact the administrative office.`;
      }

      if (context?.role === 'lecturer') {
        if (context.classes?.length) {
          const classList = context.classes.map((c: any) => {
            const courses = c.courses?.map((co: any) => `  - *${co.title}* (with ${co.assignments?.length || 0} assignments)`).join('\n') || '  - No active courses';
            return `• Class: **${c.name}**\n${courses}`;
          }).join('\n');

          return `Hello Professor ${context.lecturerName || ''}. Here is your teaching schedule:\n\n${classList}\n\nFeel free to ask for specific courses or details!`;
        }
        return `You are not currently assigned to teach any active classes.`;
      }

      return `Scheduling assistant: ${context?.message || 'No schedule context found. Ensure you are logged in as a student or lecturer.'}`;
    }

    if (topic === 'COURSE_SUMMARY') {
      if (context?.role === 'student') {
        if (context.coursesData?.length) {
          let summary = 'Here is your course performance and progress summary:\n\n';

          context.coursesData.forEach((c: any) => {
            c.courses?.forEach((co: any) => {
              summary += `*${co.title}* (${c.name})\n`;
              summary += `  Description: ${co.description || 'No description available.'}\n`;

              if (co.assignments?.length) {
                summary += `  Assignments status:\n`;
                co.assignments.forEach((a: any) => {
                  const sub = a.submissions?.[0];
                  if (sub) {
                    summary += `    - "${a.title}": **Submitted**. Score: ${sub.score !== null ? sub.score : 'Pending review'}\n`;
                  } else {
                    summary += `    - "${a.title}": **Not Submitted**\n`;
                  }
                });
              } else {
                summary += `  No assignments have been set for this course.\n`;
              }
              summary += '\n';
            });
          });

          return summary;
        }
        return `You don't have any course records to summarize right now.`;
      }

      if (context?.role === 'lecturer') {
        if (context.coursesData?.length) {
          let summary = `Here is a summary of the courses you teach:\n\n`;

          context.coursesData.forEach((c: any) => {
            c.courses?.forEach((co: any) => {
              summary += `*${co.title}* (Class: ${c.name})\n`;
              summary += `  Description: ${co.description || 'No description.'}\n`;
              if (co.assignments?.length) {
                summary += `  Assignments:\n`;
                co.assignments.forEach((a: any) => {
                  summary += `    - "${a.title}" (Due: ${a.dueDate?.toISOString().split('T')[0] || 'N/A'}) — submissions: ${a._count?.submissions || 0}\n`;
                });
              } else {
                summary += `  No assignments set.\n`;
              }
              summary += '\n';
            });
          });

          return summary;
        }
        return `You don't teach any active courses.`;
      }

      return `Course Summarizer assistant: ${context?.message || 'No course context found. Ensure you are logged in as a student or lecturer.'}`;
    }

    return `Hi, I can help you summarize and retrieve information about your academics. Ask me anything!`;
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
    // parsing and the (expensive) LLM call. The cache is only valid while it
    // was generated from the currently attached file; if the file changed the
    // source URL won't match and we regenerate below.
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
        summary: cachedMaterial.aiSummary,
        cached: true,
        generatedAt: cachedMaterial.aiSummaryGeneratedAt,
      };
    }

    // 3. Parse the document
    // fileUrl is stored relative to the static `/uploads` mount and may include
    // subdirectories (e.g. "/uploads/courses/Materials/foo.pptx"). Resolve it
    // under the uploads directory while preserving the subpath, then guard
    // against path-traversal so a crafted fileUrl cannot escape uploads/.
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
    const systemInstruction = `You are an academic assistant that summarizes course materials.
Your task is to read the provided document and create a clear, structured summary.

Follow these rules:
- Extract the main topics and key concepts
- Organize the summary with clear sections
- Highlight important definitions, formulas, or procedures
- Keep the summary concise but comprehensive
- Use bullet points for clarity
- Do not use bold or any markdown emphasis formatting
- Do not end with a question or an offer to explain further
- Write in Indonesian (Bahasa Indonesia) if the document is in Indonesian, Even in english respond on default system language. if you cannot determine the language of the system, respond in indonesian

Document Title: "${material.title}"
Course: "${material.course.title}"
${material.description ? `Description: ${material.description}` : ''}
${parsedDoc.pageCount ? `Pages: ${parsedDoc.pageCount}` : ''}

---

Please provide a structured summary of the document below.`;

    const userPrompt = `Here is the document content:\n\n${truncatedText}`;

    // 6. Call LLM for summarization
    let summary = '';
    let llmSucceeded = false;
    try {
      summary = await this.callLLM(
        systemInstruction,
        [],
        userPrompt
      );
      llmSucceeded = true;
    } catch (error: any) {
      console.warn('[Chatbot] LLM API call failed for document summarization:', error.message);
      // Fallback: extract first few paragraphs as basic summary
      const paragraphs = parsedDoc.text.split('\n\n').filter(p => p.trim().length > 50);
      const preview = paragraphs.slice(0, 3).join('\n\n');
      summary = `⚠️ AI summarization unavailable. Here's a preview of the document:\n\n${preview}\n\n[Full text contains ${parsedDoc.text.length} characters${parsedDoc.pageCount ? `, ${parsedDoc.pageCount} pages` : ''}]`;
    }

    // 7. Persist the summary so future requests are served from cache and skip
    // both the document parse and the LLM call. We only cache genuine LLM
    // output — the degraded fallback preview is never stored, so the next
    // request can retry the LLM once it is reachable again.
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

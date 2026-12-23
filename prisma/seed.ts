import { PrismaClient } from "../generated/prisma/index.js";
import * as bcrypt from "bcrypt";
import * as crypto from "crypto";
import { auth } from "../src/lib/auth.js";
import { buildNim } from "../src/utils/studentIdentifier.js";

const prisma = new PrismaClient();

// Deterministic RNG for reproducible but varied seed data
function createRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffle<T>(items: T[], rng: () => number): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

// Realistic Indonesian names, keyed by account email so the BetterAuth user
// record and the RegistrationData record stay consistent for every person.
const PERSON_NAMES: Record<string, string> = {
  "admin@sia.com": "Rina Wijaya",
  "manager@sia.com": "Hendra Kusuma",
  "student@sia.com": "Ahmad Fauzi Rahman",
  "student2@sia.com": "Siti Nurhaliza Putri",
  "student3@sia.com": "Budi Prasetyo Wibowo",
  "student4@sia.com": "Dewi Anggraini Lestari",
  "student5@sia.com": "Rizky Maulana Saputra",
  "lecturer@sia.com": "Dr. Budi Santoso, M.T.",
  "lecturer2@sia.com": "Dr. Sari Dewi, M.Kom.",
  "guest@sia.com": "Putri Ayu Ramadhani",
  "guest2@sia.com": "Fajar Nugroho",
};

function nameFor(email: string): string {
  return PERSON_NAMES[email] ?? email.split("@")[0];
}

interface CourseTemplate {
  title: string;
  description: string;
  credits: number;
}

const COURSE_CATALOG: Record<string, CourseTemplate[]> = {
  "Teknik Informatika": [
    {
      title: "Pemrograman Web",
      description:
        "Konsep dasar pemrograman web: HTML, CSS, JavaScript, serta pengembangan backend dan frontend dengan framework modern.",
      credits: 3,
    },
    {
      title: "Struktur Data dan Algoritma",
      description:
        "Struktur data (array, linked list, stack, queue, tree, graph) dan algoritma dasar untuk pemecahan masalah komputasi.",
      credits: 3,
    },
    {
      title: "Basis Data Relasional",
      description:
        "Perancangan basis data relasional, normalisasi, dan penggunaan SQL untuk mengelola serta memanipulasi data.",
      credits: 3,
    },
    {
      title: "Jaringan Komputer",
      description:
        "Model OSI/TCP-IP, protokol jaringan, routing, switching, dan keamanan jaringan dasar.",
      credits: 3,
    },
    {
      title: "Pemrograman Berorientasi Objek",
      description:
        "Konsep OOP: enkapsulasi, inheritance, polymorphism, serta desain kelas dan pola sederhana.",
      credits: 3,
    },
    {
      title: "Sistem Operasi",
      description:
        "Proses, thread, manajemen memori, sistem berkas, dan scheduling pada sistem operasi modern.",
      credits: 3,
    },
    {
      title: "Rekayasa Perangkat Lunak",
      description:
        "Siklus pengembangan perangkat lunak, requirement, desain, pengujian, dan manajemen konfigurasi.",
      credits: 4,
    },
  ],
  "Sistem Informasi": [
    {
      title: "Sistem Informasi Manajemen",
      description:
        "Peran sistem informasi dalam organisasi dan dukungannya terhadap pengambilan keputusan manajemen.",
      credits: 3,
    },
    {
      title: "Analisis dan Perancangan Sistem",
      description:
        "Metodologi pengembangan sistem informasi, analisis kebutuhan, dan pemodelan UML.",
      credits: 4,
    },
    {
      title: "Manajemen Proyek TI",
      description:
        "Penjadwalan, estimasi biaya, manajemen risiko, dan pengendalian kualitas proyek teknologi informasi.",
      credits: 3,
    },
    {
      title: "E-Business",
      description:
        "Model bisnis digital, e-commerce, payment gateway, dan strategi transformasi digital.",
      credits: 3,
    },
    {
      title: "Audit Sistem Informasi",
      description:
        "Prinsip audit TI, kontrol internal, keamanan informasi, dan kepatuhan regulasi.",
      credits: 3,
    },
    {
      title: "Data Mining",
      description:
        "Teknik eksplorasi data, klasifikasi, clustering, dan evaluasi model untuk pengambilan keputusan.",
      credits: 3,
    },
  ],
};

function pickRandomCourses(
  majorName: string,
  count: number,
  rng: () => number,
): CourseTemplate[] {
  const catalog = COURSE_CATALOG[majorName] ?? [];
  const shuffled = shuffle(catalog, rng);
  return shuffled.slice(0, Math.min(count, shuffled.length));
}

async function enrollStudentInClassCourses(
  studentId: number,
  classId: number,
  academicTermId: number,
): Promise<void> {
  const existingEnrollment = await prisma.classStudent.findFirst({
    where: { classId, studentId },
  });
  if (!existingEnrollment) {
    await prisma.classStudent.create({ data: { classId, studentId } });
  }

  let krs = await prisma.krs.findFirst({
    where: { studentId, academicTermId },
  });
  if (!krs) {
    krs = await prisma.krs.create({
      data: {
        studentId,
        academicTermId,
        status: "APPROVED",
        totalCredits: 0,
      },
    });
  }

  const courses = await prisma.course.findMany({
    where: { classId, recordStatus: "active" },
  });

  let totalCredits = 0;
  for (const course of courses) {
    const krsItem = await prisma.krsItem.findFirst({
      where: { krsId: krs.id, courseId: course.id },
    });
    if (!krsItem) {
      await prisma.krsItem.create({
        data: { krsId: krs.id, courseId: course.id },
      });
    }
    totalCredits += course.credits;
  }

  await prisma.krs.update({
    where: { id: krs.id },
    data: { totalCredits, status: "APPROVED" },
  });
}

interface FieldConfig {
  fieldName: string;
  displayLabel: string;
  isRequired?: boolean;
}

interface SubsectionConfig {
  name: string;
  fields: FieldConfig[];
}

interface SectionConfig {
  name: string;
  subsections: SubsectionConfig[];
  fields: FieldConfig[];
}

async function main(): Promise<void> {
  console.log("Starting database seed...");

  try {
    const adminPassword = await bcrypt.hash("admin123", 10);
    const adminUser = await prisma.user.upsert({
      where: { email: "admin@sia.com" },
      update: {},
      create: {
        email: "admin@sia.com",
        password: adminPassword,
        role: "admin",
        recordStatus: "active",
      },
    });

    const managerPassword = await bcrypt.hash("manager123", 10);
    const managerUser = await prisma.user.upsert({
      where: { email: "manager@sia.com" },
      update: {},
      create: {
        email: "manager@sia.com",
        password: managerPassword,
        role: "manager",
        recordStatus: "active",
      },
    });

    const studentPassword = await bcrypt.hash("student123", 10);
    const studentUser = await prisma.user.upsert({
      where: { email: "student@sia.com" },
      update: {},
      create: {
        email: "student@sia.com",
        password: studentPassword,
        role: "student",
        recordStatus: "active",
      },
    });

    const lecturerPassword = await bcrypt.hash("lecturer123", 10);
    const lecturerUser = await prisma.user.upsert({
      where: { email: "lecturer@sia.com" },
      update: {},
      create: {
        email: "lecturer@sia.com",
        password: lecturerPassword,
        role: "lecturer",
        recordStatus: "active",
      },
    });

    const guestPassword = await bcrypt.hash("guest123", 10);
    const guestUser = await prisma.user.upsert({
      where: { email: "guest@sia.com" },
      update: {},
      create: {
        email: "guest@sia.com",
        password: guestPassword,
        role: "guest",
        recordStatus: "active",
      },
    });

    const student2Password = await bcrypt.hash("student123", 10);
    const student2User = await prisma.user.upsert({
      where: { email: "student2@sia.com" },
      update: {},
      create: {
        email: "student2@sia.com",
        password: student2Password,
        role: "student",
        recordStatus: "active",
      },
    });

    const lecturer2Password = await bcrypt.hash("lecturer123", 10);
    const lecturer2User = await prisma.user.upsert({
      where: { email: "lecturer2@sia.com" },
      update: {},
      create: {
        email: "lecturer2@sia.com",
        password: lecturer2Password,
        role: "lecturer",
        recordStatus: "active",
      },
    });

    const guest2Password = await bcrypt.hash("guest123", 10);
    const guest2User = await prisma.user.upsert({
      where: { email: "guest2@sia.com" },
      update: {},
      create: {
        email: "guest2@sia.com",
        password: guest2Password,
        role: "guest",
        recordStatus: "active",
      },
    });

    const additionalStudents = [];
    for (let i = 3; i <= 5; i++) {
      const p = await bcrypt.hash("student123", 10);
      const u = await prisma.user.upsert({
        where: { email: `student${i}@sia.com` },
        update: {},
        create: {
          email: `student${i}@sia.com`,
          password: p,
          role: "student",
          recordStatus: "active",
        },
      });
      additionalStudents.push(u);
    }

    await seedRegistrationFormStructure();
    await seedAdmissionPaths();
    await seedFacultiesAndMajors();
    await seedAcademicTerms();
    await seedBetterAuthUsers();
    await seedRegistrationsAndPayments(adminUser, [studentUser, student2User, ...additionalStudents]);

    // Single class, single course, single material, single assignment.
    // The primary student + lecturer anchor the class; every other student
    // (student2 + student3-5) is then enrolled into the same class so the
    // "Peserta Kuliah" list is populated.
    await seedAcademicData(adminUser, studentUser, lecturerUser, "Teknik Informatika", "TI-2026-A");
    await seedAdditionalStudentsToClass(adminUser, [student2User, ...additionalStudents], "TI-2026-A");

    console.log("Seed data created successfully!");
    console.log("Sample accounts:");
    console.log(`   Admin: admin@sia.com / admin123 (${nameFor("admin@sia.com")})`);
    console.log(`   Manager: manager@sia.com / manager123 (${nameFor("manager@sia.com")})`);
    console.log(`   Student: student@sia.com / student123 (${nameFor("student@sia.com")})`);
    console.log(`   Student 2: student2@sia.com / student123 (${nameFor("student2@sia.com")})`);
    console.log(`   Student 3-5: student3@sia.com, student4@sia.com, student5@sia.com / student123`);
    console.log(`   Lecturer: lecturer@sia.com / lecturer123 (${nameFor("lecturer@sia.com")})`);
    console.log(`   Lecturer 2: lecturer2@sia.com / lecturer123 (${nameFor("lecturer2@sia.com")})`);
    console.log(`   Guest: guest@sia.com / guest123 (${nameFor("guest@sia.com")})`);
    console.log(`   Guest 2: guest2@sia.com / guest123 (${nameFor("guest2@sia.com")})`);
  } catch (error) {
    console.error("Error seeding database:", error);
    throw error;
  }
}

async function seedAcademicTerms(): Promise<void> {
  const termName = "Ganjil 2026/2027";
  let term = await prisma.academicTerm.findFirst({
    where: { name: termName }
  });
  if (!term) {
    await prisma.academicTerm.create({
      data: {
        name: termName,
        startDate: new Date("2026-08-01"),
        endDate: new Date("2027-01-31"),
        isActive: true,
      }
    });
    console.log(`Created Academic Term: ${termName}`);
  } else {
    console.log(`Academic Term already exists: ${termName}`);
  }
}

async function seedBetterAuthUsers(): Promise<void> {
  const users = [
    { email: "admin@sia.com", password: "admin123", role: "admin" },
    { email: "manager@sia.com", password: "manager123", role: "manager" },
    { email: "student@sia.com", password: "student123", role: "student" },
    { email: "lecturer@sia.com", password: "lecturer123", role: "lecturer" },
    { email: "guest@sia.com", password: "guest123", role: "guest" },
    { email: "student2@sia.com", password: "student123", role: "student" },
    { email: "lecturer2@sia.com", password: "lecturer123", role: "lecturer" },
    { email: "guest2@sia.com", password: "guest123", role: "guest" },
    { email: "student3@sia.com", password: "student123", role: "student" },
    { email: "student4@sia.com", password: "student123", role: "student" },
    { email: "student5@sia.com", password: "student123", role: "student" },
  ].map((u) => ({ ...u, name: nameFor(u.email) }));

  // Get BetterAuth's real password hasher (scrypt-based) from context
  const ctx = await auth.$context;

  for (const u of users) {
    const existing = await prisma.authUser.findUnique({
      where: { email: u.email },
    });
    if (existing) {
      console.log(`  BetterAuth user already exists: ${u.email}`);
      continue;
    }

    const now = new Date();
    const id = crypto.randomUUID();

    // Hash with BetterAuth's own hasher so sign-in verification works
    const hashedPassword = await ctx.password.hash(u.password);

    // Insert directly — bypasses the ensureEmailVerified before-hook
    await prisma.authUser.create({
      data: {
        id,
        name: u.name,
        email: u.email,
        emailVerified: true,
        role: u.role,
        createdAt: now,
        updatedAt: now,
      },
    });

    await prisma.authAccount.create({
      data: {
        id: `${id}-credential`,
        userId: id,
        accountId: u.email,
        providerId: "credential",
        password: hashedPassword,
        createdAt: now,
        updatedAt: now,
      },
    });

    console.log(`  Created BetterAuth user: ${u.email}`);
  }

  console.log("BetterAuth users seeded successfully");
}

async function seedRegistrationFormStructure(): Promise<void> {
  const sections: SectionConfig[] = [
    {
      name: "Pendaftaran",
      subsections: [
        {
          name: "pendaftaran",
          fields: [
            {
              fieldName: "fullName",
              displayLabel: "Nama Panjang",
              isRequired: true,
            },
            {
              fieldName: "nik",
              displayLabel: "Nomor Kartu Identitas",
              isRequired: true,
            },
            {
              fieldName: "birthPlace",
              displayLabel: "Tempat Lahir",
              isRequired: true,
            },
            {
              fieldName: "dateOfBirth",
              displayLabel: "Tanggal Lahir",
              isRequired: true,
            },
            {
              fieldName: "gender",
              displayLabel: "Jenis Kelamin",
              isRequired: true,
            },
            { fieldName: "address", displayLabel: "Alamat", isRequired: true },
            {
              fieldName: "province",
              displayLabel: "Provinsi",
              isRequired: true,
            },
            {
              fieldName: "postalCode",
              displayLabel: "Kode Pos",
              isRequired: false,
            },
            {
              fieldName: "phoneNumber",
              displayLabel: "Nomor HP",
              isRequired: true,
            },
            {
              fieldName: "fatherName",
              displayLabel: "Nama Ayah",
              isRequired: false,
            },
            {
              fieldName: "motherName",
              displayLabel: "Nama Ibu",
              isRequired: true,
            },
          ],
        },
      ],
      fields: [],
    },
    {
      name: "Pemilihan Program",
      subsections: [
        {
          name: "pemilihan-program",
          fields: [
            {
              fieldName: "programChoice1Faculty",
              displayLabel: "Fakultas 1",
              isRequired: true,
            },
            {
              fieldName: "programChoice1Major",
              displayLabel: "Program Studi 1",
              isRequired: true,
            },
            {
              fieldName: "programChoice2Faculty",
              displayLabel: "Fakultas 2",
              isRequired: false,
            },
            {
              fieldName: "programChoice2Major",
              displayLabel: "Program Studi 2",
              isRequired: false,
            },
          ],
        },
      ],
      fields: [],
    },
    {
      name: "Dokumen",
      subsections: [
        {
          name: "dokumen",
          fields: [
            {
              fieldName: "ktpFileId",
              displayLabel: "File KTP",
              isRequired: true,
            },
            {
              fieldName: "photoFileId",
              displayLabel: "File KK (Kartu Keluarga)",
              isRequired: true,
            },
            {
              fieldName: "diplomaFileId",
              displayLabel: "File Ijazah",
              isRequired: true,
            },
          ],
        },
      ],
      fields: [],
    },
    {
      name: "Pendidikan Sebelumnya",
      subsections: [],
      fields: [
        {
          fieldName: "highSchoolName",
          displayLabel: "Nama SMA/SMK/MA",
          isRequired: true,
        },
        {
          fieldName: "highSchoolCity",
          displayLabel: "Kota SMA/SMK/MA",
          isRequired: true,
        },
        {
          fieldName: "highSchoolProvince",
          displayLabel: "Provinsi SMA/SMK/MA",
          isRequired: true,
        },
        {
          fieldName: "graduationYear",
          displayLabel: "Tahun Lulus",
          isRequired: true,
        },
        {
          fieldName: "schoolMajor",
          displayLabel: "Jurusan SMA/SMK/MA",
          isRequired: true,
        },
        {
          fieldName: "schoolYearStart",
          displayLabel: "Tahun Masuk",
          isRequired: false,
        },
        {
          fieldName: "schoolYearEnd",
          displayLabel: "Tahun Keluar",
          isRequired: false,
        },
        {
          fieldName: "gpa",
          displayLabel: "Rata-rata Nilai",
          isRequired: false,
        },
      ],
    },
    {
      name: "Informasi Tambahan",
      subsections: [],
      fields: [
        { fieldName: "religion", displayLabel: "Agama", isRequired: false },
        {
          fieldName: "citizenship",
          displayLabel: "Kewarganegaraan",
          isRequired: false,
        },
        {
          fieldName: "maritalStatus",
          displayLabel: "Status Pernikahan",
          isRequired: false,
        },
        {
          fieldName: "emergencyContactName",
          displayLabel: "Nama Kontak Darurat",
          isRequired: false,
        },
        {
          fieldName: "emergencyContactPhone",
          displayLabel: "Nomor Kontak Darurat",
          isRequired: false,
        },
        {
          fieldName: "utbkNumber",
          displayLabel: "Nomor UTBK",
          isRequired: false,
        },
        { fieldName: "nisn", displayLabel: "Nomor NISN", isRequired: false },
        {
          fieldName: "isDisabled",
          displayLabel: "Berkebutuhan Khusus",
          isRequired: false,
        },
        {
          fieldName: "disabilityDetail",
          displayLabel: "Detail Kebutuhan Khusus",
          isRequired: false,
        },
      ],
    },
    { name: "Penguncian Data", subsections: [], fields: [] },
    { name: "Pembayaran", subsections: [], fields: [] },
    { name: "Ujian", subsections: [], fields: [] },
    { name: "Pengumuman", subsections: [], fields: [] },
  ];

  for (const sectionData of sections) {
    const section = await prisma.registrationSection.upsert({
      where: { name: sectionData.name },
      update: {},
      create: { name: sectionData.name, isVisible: true },
    });

    for (const fieldData of sectionData.fields) {
      await prisma.registrationFieldConfig.upsert({
        where: {
          sectionId_fieldName: {
            sectionId: section.id,
            fieldName: fieldData.fieldName,
          },
        },
        update: {},
        create: {
          sectionId: section.id,
          fieldName: fieldData.fieldName,
          displayLabel: fieldData.displayLabel,
          isVisible: true,
          isRequired: fieldData.isRequired || false,
        },
      });
    }

    for (const subsectionData of sectionData.subsections) {
      const subsection = await prisma.registrationSubsection.upsert({
        where: {
          sectionId_name: {
            sectionId: section.id,
            name: subsectionData.name,
          },
        },
        update: {},
        create: {
          sectionId: section.id,
          name: subsectionData.name,
          isVisible: true,
        },
      });

      for (const fieldData of subsectionData.fields) {
        await prisma.registrationFieldConfig.upsert({
          where: {
            subsectionId_fieldName: {
              subsectionId: subsection.id,
              fieldName: fieldData.fieldName,
            },
          },
          update: {},
          create: {
            sectionId: section.id,
            subsectionId: subsection.id,
            fieldName: fieldData.fieldName,
            displayLabel: fieldData.displayLabel,
            isVisible: true,
            isRequired: fieldData.isRequired || false,
          },
        });
      }
    }
  }

  console.log("Registration form structure seeded successfully");
}

async function seedAdmissionPaths(): Promise<void> {
  const today = new Date();
  const endDate = new Date(today);
  endDate.setDate(endDate.getDate() + 60);

  const paths = [
    { name: "REGULER", status: "ACTIVE", description: "Jalur reguler utama" },
    {
      name: "PRESTASI",
      status: "ACTIVE",
      description: "Jalur prestasi non tes",
    },
    { name: "MANDIRI", status: "INACTIVE", description: "Jalur mandiri" },
  ];

  for (const path of paths) {
    // Skip if this admission path already exists
    const existing = await prisma.admissionPath.findFirst({
      where: { name: path.name },
    });
    if (existing) {
      console.log(`  Admission path already exists: ${path.name}`);
      continue;
    }

    // Each admission path needs its own unique RegistrationFieldConfig
    // (schema enforces a 1:1 unique relation)
    const config = await prisma.registrationFieldConfig.findFirst({
      where: {
        // Find a config not yet linked to any admission path
        admissionPath: null,
      },
      select: { id: true },
    });

    if (!config) {
      console.warn(
        `  No free RegistrationFieldConfig for path ${path.name} — skipping`,
      );
      continue;
    }

    await prisma.admissionPath.create({
      data: {
        name: path.name,
        status: path.status,
        description: path.description,
        startDate: today,
        endDate,
        registrationFieldsConfigId: config.id,
      },
    });

    console.log(`  Created admission path: ${path.name}`);
  }

  console.log("Admission paths seeded successfully");
}

async function seedFacultiesAndMajors(): Promise<void> {
  const data = [
    {
      name: "Fakultas Teknik",
      departments: [
        {
          name: "Departemen Teknik Elektro dan Informatika",
          majors: ["Teknik Informatika", "Sistem Informasi", "Teknik Elektro"],
        },
        {
          name: "Departemen Teknik Sipil",
          majors: ["Teknik Sipil"],
        },
      ],
    },
    {
      name: "Fakultas Ekonomi & Bisnis",
      departments: [
        {
          name: "Departemen Manajemen",
          majors: ["Manajemen"],
        },
        {
          name: "Departemen Akuntansi",
          majors: ["Akuntansi"],
        },
        {
          name: "Departemen Ilmu Ekonomi",
          majors: ["Ekonomi Pembangunan"],
        },
      ],
    },
    {
      name: "Sekolah Vokasi",
      departments: [
        {
          name: "Departemen TIK",
          majors: ["Rekayasa Perangkat Lunak", "Keamanan Siber"],
        },
        {
          name: "Departemen Bahasa dan Seni",
          majors: ["Bahasa Inggris Terapan", "Pariwisata"],
        },
      ],
    },
    {
      name: "Fakultas Ilmu Komputer",
      departments: [
        {
          name: "Departemen Ilmu Komputer",
          majors: ["Ilmu Komputer", "Kecerdasan Buatan"],
        },
      ],
    },
  ];

  for (const facultyData of data) {
    let faculty = await prisma.faculty.findFirst({
      where: { name: facultyData.name },
    });
    if (!faculty) {
      faculty = await prisma.faculty.create({
        data: { name: facultyData.name },
      });
      console.log(`  Created faculty: ${facultyData.name}`);
    } else {
      console.log(`  Faculty already exists: ${facultyData.name}`);
    }

    for (const deptData of facultyData.departments) {
      let department = await prisma.department.findFirst({
        where: { name: deptData.name, facultyId: faculty.id },
      });
      if (!department) {
        department = await prisma.department.create({
          data: { name: deptData.name, facultyId: faculty.id },
        });
        console.log(`    Created department: ${deptData.name}`);
      } else {
        console.log(`    Department already exists: ${deptData.name}`);
      }

      for (const majorName of deptData.majors) {
        const existingMajor = await prisma.major.findFirst({
          where: { name: majorName, departmentId: department.id },
        });
        if (!existingMajor) {
          await prisma.major.create({
            data: { name: majorName, departmentId: department.id },
          });
          console.log(`      Created major: ${majorName}`);
        } else {
          console.log(`      Major already exists: ${majorName}`);
        }
      }
    }
  }

  console.log("Faculties, departments, and majors seeded successfully");
}

async function seedAcademicData(adminUser: any, studentUser: any, lecturerUser: any, majorName: string, className: string): Promise<void> {
  const major = await prisma.major.findFirst({
    where: { name: majorName },
    include: { department: { include: { faculty: true } } }
  });

  if (!major) {
    console.warn(`  Major ${majorName} not found`);
    return;
  }

  // Create or update Student
  let student = await prisma.student.findFirst({
    where: { createdBy: studentUser.id }
  });

  // Generate proper NIM: 2026 + zero-padded userId
  const nim = `2026${String(studentUser.id).padStart(4, "0")}`;

  if (!student) {
    student = await prisma.student.create({
      data: {
        studentDate: Math.floor(Date.now() / 1000),
        studentDataId: nim,
        createdBy: studentUser.id,
        updatedBy: adminUser.id,
        recordStatus: "active",
        majorId: major.id,
      }
    });
    console.log(`  Created student data (NIM: ${nim})`);
  } else {
    student = await prisma.student.update({
      where: { id: student.id },
      data: { majorId: major.id, studentDataId: nim }
    });
    console.log(`  Updated student data (NIM: ${nim})`);
  }

  // Create or update Lecturer — details differ per major
  const lecturerDetails = majorName === "Teknik Informatika"
    ? {
      fullName: "Dr. Budi Santoso, M.T.",
      nip: "198001012005011001",
      nik: "3201010101800001",
      phoneNumber: "081234567890",
      course: "Pemrograman Web",
      academics: "S3 Ilmu Komputer",
    }
    : {
      fullName: "Dr. Sari Dewi, M.Kom.",
      nip: "197505152003122002",
      nik: "3274015505750001",
      phoneNumber: "081298765432",
      course: "Sistem Informasi Manajemen",
      academics: "S3 Sistem Informasi",
    };

  let lecturer = await prisma.lecturer.findFirst({
    where: { userId: lecturerUser.id }
  });

  if (!lecturer) {
    lecturer = await prisma.lecturer.create({
      data: {
        nip: lecturerDetails.nip,
        nik: lecturerDetails.nik,
        fullName: lecturerDetails.fullName,
        phoneNumber: lecturerDetails.phoneNumber,
        faculty: major.department.faculty.name,
        userId: lecturerUser.id,
        status: "ACTIVE",
        createdBy: adminUser.id,
        updatedBy: adminUser.id,
        recordStatus: "active",
        course: lecturerDetails.course,
        academics: lecturerDetails.academics,
        majorId: major.id,
      }
    });
    console.log(`  Created lecturer data: ${lecturerDetails.fullName}`);
  } else {
    lecturer = await prisma.lecturer.update({
      where: { id: lecturer.id },
      data: {
        majorId: major.id,
        fullName: lecturerDetails.fullName,
        nip: lecturerDetails.nip,
        nik: lecturerDetails.nik,
      }
    });
    console.log(`  Updated lecturer data: ${lecturerDetails.fullName}`);
  }

  // Create Class
  let studentClass = await prisma.class.findFirst({
    where: { name: className }
  });

  if (!studentClass) {
    studentClass = await prisma.class.create({
      data: {
        name: className,
        semester: 1,
        createdBy: adminUser.id,
        updatedBy: adminUser.id,
        recordStatus: "active",
      }
    });
    console.log("  Created class data");
  }

  // Assign Student to Class
  const classStudent = await prisma.classStudent.findFirst({
    where: { classId: studentClass.id, studentId: student.id }
  });

  if (!classStudent) {
    await prisma.classStudent.create({
      data: {
        classId: studentClass.id,
        studentId: student.id,
      }
    });
    console.log("  Assigned student to class");
  }

  // Assign Lecturer to Class
  const classLecturer = await prisma.classLecturer.findFirst({
    where: { classId: studentClass.id, lecturerId: lecturer.id }
  });

  if (!classLecturer) {
    await prisma.classLecturer.create({
      data: {
        classId: studentClass.id,
        lecturerId: lecturer.id,
      }
    });
    console.log("  Assigned lecturer to class");
  }

  // ── ONE course ──────────────────────────────────────────────────
  // Single course tied to the real course material that lives on disk at
  // uploads/courses/Materials. The material is a PowerPoint on OOP Inheritance,
  // so the course is the OOP course to keep everything consistent.
  const courseData: CourseTemplate = {
    title: "Pemrograman Berorientasi Objek",
    description:
      "Konsep OOP: enkapsulasi, inheritance, polymorphism, serta desain kelas dan pola sederhana menggunakan bahasa Java.",
    credits: 3,
  };

  let course = await prisma.course.findFirst({
    where: { title: courseData.title, classId: studentClass.id },
  });

  if (!course) {
    course = await prisma.course.create({
      data: {
        title: courseData.title,
        description: courseData.description,
        credits: courseData.credits,
        classId: studentClass.id,
        majorId: major.id,
        createdBy: lecturerUser.id,
        updatedBy: lecturerUser.id,
        recordStatus: "active",
      },
    });
    console.log(`  Created course: ${courseData.title}`);
  } else {
    course = await prisma.course.update({
      where: { id: course.id },
      data: {
        description: courseData.description,
        credits: courseData.credits,
        createdBy: lecturerUser.id,
        updatedBy: lecturerUser.id,
      },
    });
    console.log(`  Updated course: ${courseData.title}`);
  }

  // ── ONE material ────────────────────────────────────────────────
  // Points at a real .pptx file already present under uploads/courses/Materials
  // so the AI summarizer can actually parse and summarize the document.
  const materialTitle = "Materi 4: Inheritance (Pewarisan)";
  const materialFileUrl = "/uploads/courses/Materials/4.Inheritance.pptx";
  let material = await prisma.courseMaterial.findFirst({
    where: { courseId: course.id },
  });

  if (!material) {
    material = await prisma.courseMaterial.create({
      data: {
        title: materialTitle,
        description:
          "Slide perkuliahan mengenai konsep pewarisan (inheritance) pada Pemrograman Berorientasi Objek, termasuk superclass/subclass, override method, dan contoh implementasi dalam Java.",
        courseId: course.id,
        fileUrl: materialFileUrl,
        createdBy: lecturerUser.id,
        updatedBy: lecturerUser.id,
        recordStatus: "active",
      },
    });
    console.log(`    Created material: ${materialTitle} (${materialFileUrl})`);
  } else {
    material = await prisma.courseMaterial.update({
      where: { id: material.id },
      data: {
        title: materialTitle,
        fileUrl: materialFileUrl,
        // Clear any stale cached summary so it regenerates from this file.
        aiSummary: null,
        aiSummarySourceUrl: null,
        aiSummaryGeneratedAt: null,
        updatedBy: lecturerUser.id,
      },
    });
    console.log(`    Updated material: ${materialTitle} (${materialFileUrl})`);
  }

  // ── ONE assignment ──────────────────────────────────────────────
  // Points at a real .pdf brief under uploads/courses/Assignment.
  const assignmentTitle = "Tugas Besar: Inheritance & Polymorphism";
  const assignmentFileUrl =
    "/uploads/courses/Assignment/Tugas-OOP-Inheritance.pdf";
  let assignment = await prisma.assignment.findFirst({
    where: { courseId: course.id },
  });

  if (!assignment) {
    const dueDate = new Date();
    dueDate.setDate(dueDate.getDate() + 14); // due in two weeks
    assignment = await prisma.assignment.create({
      data: {
        title: assignmentTitle,
        description:
          "Rancang dan implementasikan program Java yang menerapkan inheritance dan polymorphism (studi kasus manajemen kendaraan). Kumpulkan source code beserta laporan sesuai brief pada berkas tugas.",
        courseId: course.id,
        fileUrl: assignmentFileUrl,
        dueDate: dueDate,
        maxScore: 100,
        createdBy: lecturerUser.id,
        updatedBy: lecturerUser.id,
        recordStatus: "active",
      },
    });
    console.log(`    Created assignment: ${assignmentTitle} (${assignmentFileUrl})`);
  } else {
    assignment = await prisma.assignment.update({
      where: { id: assignment.id },
      data: {
        title: assignmentTitle,
        fileUrl: assignmentFileUrl,
        updatedBy: lecturerUser.id,
      },
    });
    console.log(`    Updated assignment: ${assignmentTitle} (${assignmentFileUrl})`);
  }

  // Enroll student in all class courses via class_students + KRS
  const academicTerm = await prisma.academicTerm.findFirst({
    where: { isActive: true }
  });

  if (academicTerm && student) {
    await enrollStudentInClassCourses(student.id, studentClass.id, academicTerm.id);
    console.log(`  Enrolled student in ${className} courses (class + KRS)`);
  }
}

/**
 * Enroll additional student users into an existing class so they appear
 * in the "Peserta Kuliah" list on the course detail page.
 * Creates a Student record and a ClassStudent entry for each user.
 */
async function seedAdditionalStudentsToClass(
  adminUser: any,
  additionalStudentUsers: any[],
  className: string,
): Promise<void> {
  const studentClass = await prisma.class.findFirst({
    where: { name: className },
  });

  if (!studentClass) {
    console.warn(`  Class '${className}' not found — skipping additional students`);
    return;
  }

  const major = await prisma.major.findFirst({
    where: { name: "Teknik Informatika" },
  });

  const academicTerm = await prisma.academicTerm.findFirst({
    where: { isActive: true },
  });

  if (!academicTerm) {
    console.warn("  No active academic term — skipping additional student enrollments");
    return;
  }

  for (const studentUser of additionalStudentUsers) {
    const nim = `2026${String(studentUser.id).padStart(4, "0")}`;

    // Upsert Student record
    let student = await prisma.student.findFirst({
      where: { createdBy: studentUser.id },
    });

    if (!student) {
      student = await prisma.student.create({
        data: {
          studentDate: Math.floor(Date.now() / 1000),
          studentDataId: nim,
          createdBy: studentUser.id,
          updatedBy: adminUser.id,
          recordStatus: "active",
          majorId: major?.id ?? null,
        },
      });
      console.log(`  Created additional student: ${studentUser.email} (NIM: ${nim})`);
    } else {
      student = await prisma.student.update({
        where: { id: student.id },
        data: { studentDataId: nim, majorId: major?.id ?? null },
      });
      console.log(`  Updated additional student: ${studentUser.email} (NIM: ${nim})`);
    }

    await enrollStudentInClassCourses(student.id, studentClass.id, academicTerm.id);
    console.log(`  Enrolled ${studentUser.email} in class ${className} (class + KRS)`);
  }

  console.log(`Additional students enrolled into '${className}' successfully`);
}

async function seedRegistrationsAndPayments(adminUser: any, users: any[]) {
  console.log("Seeding registrations and payments...");
  for (let i = 0; i < users.length; i++) {
    const user = users[i];

    // Seed Registration
    const registration = await prisma.registration.upsert({
      where: { userId: user.id },
      update: {},
      create: {
        userId: user.id,
        status: i % 2 === 0 ? "VERIFIED" : "SUBMITTED",
        isLocked: true,
        isPersonalDataLocked: true,
        isValidated: i % 2 === 0,
      }
    });

    // Seed RegistrationData — use the realistic name tied to this account.
    const fullName = nameFor(user.email);
    const motherNames = [
      "Sri Wahyuni",
      "Endang Suryani",
      "Ratna Kusumawati",
      "Yuliana Sari",
      "Nurul Hidayah",
    ];
    await prisma.registrationData.upsert({
      where: { userId: user.id },
      update: {
        fullName,
      },
      create: {
        userId: user.id,
        registrationId: registration.id,
        fullName,
        nik: `320101010180000${i}`,
        birthPlace: "Jakarta",
        dateOfBirth: new Date("2005-01-01"),
        gender: i % 2 === 0 ? "Laki-laki" : "Perempuan",
        motherName: motherNames[i % motherNames.length],
        address: `Jl. Merdeka No. ${i + 12}, Jakarta`,
        province: "DKI Jakarta",
        phoneNumber: `08123456789${i}`,
        createdBy: user.id,
        updatedBy: adminUser.id,
        recordStatus: "active",
      }
    });

    // Seed Bill
    const bill = await prisma.bill.findFirst({
      where: { userId: user.id, name: "Biaya Pendaftaran Mahasiswa Baru" }
    });

    let currentBill = bill;
    if (!currentBill) {
      currentBill = await prisma.bill.create({
        data: {
          name: "Biaya Pendaftaran Mahasiswa Baru",
          userId: user.id,
          status: i % 2 === 0 ? "PAID" : "UNPAID",
          createdBy: adminUser.id,
          updatedBy: adminUser.id,
          recordStatus: "active",
        }
      });
    }

    // Seed Payment if PAID
    if (currentBill.status === "PAID") {
      const payment = await prisma.payment.findFirst({
        where: { billId: currentBill.id }
      });
      if (!payment) {
        await prisma.payment.create({
          data: {
            billId: currentBill.id,
            paymentProofFilePath: "/uploads/dummy-receipt.pdf",
            paymentDate: new Date(),
            createdBy: user.id,
            updatedBy: adminUser.id,
            recordStatus: "active",
          }
        });
      }
    }
  }
  console.log("Registrations and payments seeded successfully");
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });

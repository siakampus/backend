import { PrismaClient } from '../generated/prisma/index.js';
import bcrypt from 'bcrypt';
import crypto from 'crypto';
import { auth } from '../src/lib/auth.js';

const prisma = new PrismaClient();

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
  console.log('Starting database seed...');

  try {
    const adminPassword = await bcrypt.hash('admin123', 10);
    await prisma.user.upsert({
      where: { email: 'admin@sia.com' },
      update: {},
      create: {
        email: 'admin@sia.com',
        password: adminPassword,
        role: 'admin',
        recordStatus: 'active',
      },
    });

    const managerPassword = await bcrypt.hash('manager123', 10);
    await prisma.user.upsert({
      where: { email: 'manager@sia.com' },
      update: {},
      create: {
        email: 'manager@sia.com',
        password: managerPassword,
        role: 'manager',
        recordStatus: 'active',
      },
    });

    const studentPassword = await bcrypt.hash('student123', 10);
    await prisma.user.upsert({
      where: { email: 'student@sia.com' },
      update: {},
      create: {
        email: 'student@sia.com',
        password: studentPassword,
        role: 'student',
        recordStatus: 'active',
      },
    });

    const lecturerPassword = await bcrypt.hash('lecturer123', 10);
    await prisma.user.upsert({
      where: { email: 'lecturer@sia.com' },
      update: {},
      create: {
        email: 'lecturer@sia.com',
        password: lecturerPassword,
        role: 'lecturer',
        recordStatus: 'active',
      },
    });

    const guestPassword = await bcrypt.hash('guest123', 10);
    await prisma.user.upsert({
      where: { email: 'guest@sia.com' },
      update: {},
      create: {
        email: 'guest@sia.com',
        password: guestPassword,
        role: 'guest',
        recordStatus: 'active',
      },
    });

    await seedRegistrationFormStructure();
    await seedAdmissionPaths();
    await seedBetterAuthUsers();

    console.log('Seed data created successfully!');
    console.log('Sample accounts:');
    console.log('   Admin: admin@sia.com / admin123');
    console.log('   Manager: manager@sia.com / manager123');
    console.log('   Student: student@sia.com / student123');
    console.log('   Lecturer: lecturer@sia.com / lecturer123');
    console.log('   Guest: guest@sia.com / guest123');
  } catch (error) {
    console.error('Error seeding database:', error);
    throw error;
  }
}

async function seedBetterAuthUsers(): Promise<void> {
  const users = [
    { email: 'admin@sia.com', password: 'admin123', role: 'admin', name: 'Admin' },
    { email: 'manager@sia.com', password: 'manager123', role: 'manager', name: 'Manager' },
    { email: 'student@sia.com', password: 'student123', role: 'student', name: 'Student' },
    { email: 'lecturer@sia.com', password: 'lecturer123', role: 'lecturer', name: 'Lecturer' },
    { email: 'guest@sia.com', password: 'guest123', role: 'guest', name: 'Guest' },
  ];

  // Get BetterAuth's real password hasher (scrypt-based) from context
  const ctx = await auth.$context;

  for (const u of users) {
    const existing = await prisma.authUser.findUnique({ where: { email: u.email } });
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
        providerId: 'credential',
        password: hashedPassword,
        createdAt: now,
        updatedAt: now,
      },
    });

    console.log(`  Created BetterAuth user: ${u.email}`);
  }

  console.log('BetterAuth users seeded successfully');
}

async function seedRegistrationFormStructure(): Promise<void> {
  const sections: SectionConfig[] = [
    {
      name: 'Pendaftaran',
      subsections: [
        {
          name: 'pendaftaran',
          fields: [
            { fieldName: 'fullName', displayLabel: 'Nama Panjang', isRequired: true },
            { fieldName: 'nik', displayLabel: 'Nomor Kartu Identitas', isRequired: true },
            { fieldName: 'birthPlace', displayLabel: 'Tempat Lahir', isRequired: true },
            { fieldName: 'dateOfBirth', displayLabel: 'Tanggal Lahir', isRequired: true },
            { fieldName: 'gender', displayLabel: 'Jenis Kelamin', isRequired: true },
            { fieldName: 'address', displayLabel: 'Alamat', isRequired: true },
            { fieldName: 'province', displayLabel: 'Provinsi', isRequired: true },
            { fieldName: 'postalCode', displayLabel: 'Kode Pos', isRequired: false },
            { fieldName: 'phoneNumber', displayLabel: 'Nomor HP', isRequired: true },
            { fieldName: 'fatherName', displayLabel: 'Nama Ayah', isRequired: false },
            { fieldName: 'motherName', displayLabel: 'Nama Ibu', isRequired: true },
          ],
        },
      ],
      fields: [],
    },
    {
      name: 'Pemilihan Program',
      subsections: [
        {
          name: 'pemilihan-program',
          fields: [
            { fieldName: 'programChoice1Faculty', displayLabel: 'Fakultas 1', isRequired: true },
            { fieldName: 'programChoice1Major', displayLabel: 'Program Studi 1', isRequired: true },
            { fieldName: 'programChoice2Faculty', displayLabel: 'Fakultas 2', isRequired: false },
            { fieldName: 'programChoice2Major', displayLabel: 'Program Studi 2', isRequired: false },
          ],
        },
      ],
      fields: [],
    },
    {
      name: 'Dokumen',
      subsections: [
        {
          name: 'dokumen',
          fields: [
            { fieldName: 'ktpFileId', displayLabel: 'File KTP', isRequired: true },
            { fieldName: 'photoFileId', displayLabel: 'File KK (Kartu Keluarga)', isRequired: true },
            { fieldName: 'diplomaFileId', displayLabel: 'File Ijazah', isRequired: true },
          ],
        },
      ],
      fields: [],
    },
    {
      name: 'Pendidikan Sebelumnya',
      subsections: [],
      fields: [
        { fieldName: 'highSchoolName', displayLabel: 'Nama SMA/SMK/MA', isRequired: true },
        { fieldName: 'highSchoolCity', displayLabel: 'Kota SMA/SMK/MA', isRequired: true },
        { fieldName: 'highSchoolProvince', displayLabel: 'Provinsi SMA/SMK/MA', isRequired: true },
        { fieldName: 'graduationYear', displayLabel: 'Tahun Lulus', isRequired: true },
        { fieldName: 'schoolMajor', displayLabel: 'Jurusan SMA/SMK/MA', isRequired: true },
        { fieldName: 'schoolYearStart', displayLabel: 'Tahun Masuk', isRequired: false },
        { fieldName: 'schoolYearEnd', displayLabel: 'Tahun Keluar', isRequired: false },
        { fieldName: 'gpa', displayLabel: 'Rata-rata Nilai', isRequired: false },
      ],
    },
    {
      name: 'Informasi Tambahan',
      subsections: [],
      fields: [
        { fieldName: 'religion', displayLabel: 'Agama', isRequired: false },
        { fieldName: 'citizenship', displayLabel: 'Kewarganegaraan', isRequired: false },
        { fieldName: 'maritalStatus', displayLabel: 'Status Pernikahan', isRequired: false },
        { fieldName: 'emergencyContactName', displayLabel: 'Nama Kontak Darurat', isRequired: false },
        { fieldName: 'emergencyContactPhone', displayLabel: 'Nomor Kontak Darurat', isRequired: false },
        { fieldName: 'utbkNumber', displayLabel: 'Nomor UTBK', isRequired: false },
        { fieldName: 'nisn', displayLabel: 'Nomor NISN', isRequired: false },
        { fieldName: 'isDisabled', displayLabel: 'Berkebutuhan Khusus', isRequired: false },
        { fieldName: 'disabilityDetail', displayLabel: 'Detail Kebutuhan Khusus', isRequired: false },
      ],
    },
    { name: 'Penguncian Data', subsections: [], fields: [] },
    { name: 'Pembayaran', subsections: [], fields: [] },
    { name: 'Ujian', subsections: [], fields: [] },
    { name: 'Pengumuman', subsections: [], fields: [] },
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

  console.log('Registration form structure seeded successfully');
}

async function seedAdmissionPaths(): Promise<void> {
  const today = new Date();
  const endDate = new Date(today);
  endDate.setDate(endDate.getDate() + 60);

  const paths = [
    { name: 'REGULER', status: 'ACTIVE', description: 'Jalur reguler utama' },
    { name: 'PRESTASI', status: 'ACTIVE', description: 'Jalur prestasi non tes' },
    { name: 'MANDIRI', status: 'INACTIVE', description: 'Jalur mandiri' },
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
      console.warn(`  No free RegistrationFieldConfig for path ${path.name} — skipping`);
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

  console.log('Admission paths seeded successfully');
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
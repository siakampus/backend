import { PrismaClient } from '../generated/prisma/index.js';
import bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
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

    // Create sample guest user
    const guestPassword = await bcrypt.hash('guest123', 10);
    const guest = await prisma.user.upsert({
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

async function seedRegistrationFormStructure() {
  const sections = [
    {
      name: 'Pendaftaran',
      subsections: [
        {
          name: 'Data Pribadi',
          fields: [
            {
              fieldName: 'fullName',
              displayLabel: 'Nama Panjang',
              isRequired: true,
            },
            {
              fieldName: 'nik',
              displayLabel: 'Nomor Kartu Identitas',
              isRequired: true,
            },
            {
              fieldName: 'birthPlace',
              displayLabel: 'Tempat Lahir',
              isRequired: true,
            },
            {
              fieldName: 'dateOfBirth',
              displayLabel: 'Tanggal Lahir',
              isRequired: true,
            },
            {
              fieldName: 'gender',
              displayLabel: 'Jenis Kelamin',
              isRequired: true,
            },
          ],
        },
        {
          name: 'Alamat',
          fields: [
            { fieldName: 'address', displayLabel: 'Alamat', isRequired: true },
            { fieldName: 'city', displayLabel: 'Kota', isRequired: true },
            {
              fieldName: 'province',
              displayLabel: 'Provinsi',
              isRequired: true,
            },
            {
              fieldName: 'postalCode',
              displayLabel: 'Kode Pos',
              isRequired: false,
            },
          ],
        },
        {
          name: 'Kontak',
          fields: [
            {
              fieldName: 'phoneNumber',
              displayLabel: 'Nomor HP',
              isRequired: true,
            },
            { fieldName: 'email', displayLabel: 'Email', isRequired: true },
          ],
        },
        {
          name: 'Keluarga',
          fields: [
            {
              fieldName: 'motherName',
              displayLabel: 'Nama Ibu',
              isRequired: true,
            },
            {
              fieldName: 'fatherName',
              displayLabel: 'Nama Ayah',
              isRequired: false,
            },
          ],
        },
      ],
      fields: [],
    },
    {
      name: 'Program/Jurusan',
      subsections: [
        {
          name: 'Pilihan Jurusan',
          fields: [
            {
              fieldName: 'programChoice1Faculty',
              displayLabel: 'Pilihan Jurusan 1 - Fakultas',
              isRequired: true,
            },
            {
              fieldName: 'programChoice1Major',
              displayLabel: 'Pilihan Jurusan 1 - Program Studi',
              isRequired: true,
            },
            {
              fieldName: 'programChoice2Faculty',
              displayLabel: 'Pilihan Jurusan 2 - Fakultas',
              isRequired: false,
            },
            {
              fieldName: 'programChoice2Major',
              displayLabel: 'Pilihan Jurusan 2 - Program Studi',
              isRequired: false,
            },
          ],
        },
        {
          name: 'Status Akademik Saat Ini',
          fields: [
            {
              fieldName: 'faculty',
              displayLabel: 'Fakultas Saat Ini',
              isRequired: false,
            },
            {
              fieldName: 'program',
              displayLabel: 'Program Studi Saat Ini',
              isRequired: false,
            },
            {
              fieldName: 'academicYear',
              displayLabel: 'Tahun Akademik',
              isRequired: false,
            },
            {
              fieldName: 'semester',
              displayLabel: 'Semester',
              isRequired: false,
            },
          ],
        },
      ],
      fields: [],
    },
    {
      name: 'Dokumen',
      subsections: [
        {
          name: 'Dokumen Wajib',
          fields: [
            {
              fieldName: 'ktpFileId',
              displayLabel: 'File KTP',
              isRequired: true,
            },
            {
              fieldName: 'photoFileId',
              displayLabel: 'File KK (Kartu Keluarga)',
              isRequired: true,
            },
            {
              fieldName: 'diplomaFileId',
              displayLabel: 'File Ijazah',
              isRequired: true,
            },
          ],
        },
        {
          name: 'Dokumen Pendukung',
          fields: [
            {
              fieldName: 'transcriptFileId',
              displayLabel: 'File Transkrip Nilai',
              isRequired: false,
            },
            {
              fieldName: 'certificateFileId',
              displayLabel: 'File Sertifikat Lainnya',
              isRequired: false,
            },
          ],
        },
      ],
      fields: [],
    },
    {
      name: 'Pendidikan Sebelumnya',
      subsections: [],
      fields: [
        {
          fieldName: 'highSchoolName',
          displayLabel: 'Nama SMA/SMK/MA',
          isRequired: true,
        },
        {
          fieldName: 'highSchoolCity',
          displayLabel: 'Kota SMA/SMK/MA',
          isRequired: true,
        },
        {
          fieldName: 'highSchoolProvince',
          displayLabel: 'Provinsi SMA/SMK/MA',
          isRequired: true,
        },
        {
          fieldName: 'graduationYear',
          displayLabel: 'Tahun Lulus',
          isRequired: true,
        },
        {
          fieldName: 'schoolMajor',
          displayLabel: 'Jurusan SMA/SMK/MA',
          isRequired: true,
        },
        {
          fieldName: 'schoolYearStart',
          displayLabel: 'Tahun Masuk',
          isRequired: false,
        },
        {
          fieldName: 'schoolYearEnd',
          displayLabel: 'Tahun Keluar',
          isRequired: false,
        },
        {
          fieldName: 'gpa',
          displayLabel: 'Rata-rata Nilai',
          isRequired: false,
        },
      ],
    },
    {
      name: 'Informasi Tambahan',
      subsections: [],
      fields: [
        { fieldName: 'religion', displayLabel: 'Agama', isRequired: false },
        {
          fieldName: 'citizenship',
          displayLabel: 'Kewarganegaraan',
          isRequired: false,
        },
        {
          fieldName: 'maritalStatus',
          displayLabel: 'Status Pernikahan',
          isRequired: false,
        },
        {
          fieldName: 'emergencyContactName',
          displayLabel: 'Nama Kontak Darurat',
          isRequired: false,
        },
        {
          fieldName: 'emergencyContactPhone',
          displayLabel: 'Nomor Kontak Darurat',
          isRequired: false,
        },
        {
          fieldName: 'utbkNumber',
          displayLabel: 'Nomor UTBK',
          isRequired: false,
        },
        { fieldName: 'nisn', displayLabel: 'Nomor NISN', isRequired: false },
        {
          fieldName: 'isDisabled',
          displayLabel: 'Berkebutuhan Khusus',
          isRequired: false,
        },
        {
          fieldName: 'disabilityDetail',
          displayLabel: 'Detail Kebutuhan Khusus',
          isRequired: false,
        },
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

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });

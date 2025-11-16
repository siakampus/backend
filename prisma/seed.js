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
    { name: 'Pendaftaran', subsections: [], fields: [] },
    {
      name: 'Pengisian Data',
      subsections: [
        {
          name: 'Identitas',
          fields: [
            { fieldName: 'nik', displayLabel: 'Nomor Kartu Identitas Berfoto' },
          ],
        },
        {
          name: 'Personal',
          fields: [
            { fieldName: 'address', displayLabel: 'Alamat Tempat Tinggal Asal' },
            { fieldName: 'province', displayLabel: 'Provinsi Tempat Tinggal Asal' },
            { fieldName: 'city', displayLabel: 'Kabupaten Tempat Tinggal Asal' },
            { fieldName: 'postalCode', displayLabel: 'Kode Pos' },
          ],
        },
        {
          name: 'Pendidikan SMA/SMK/MA',
          fields: [
            { fieldName: 'schoolProvince', displayLabel: 'Provinsi SMA/SMK/MA' },
            { fieldName: 'schoolCity', displayLabel: 'Kabupaten SMA/SMK/MA' },
            { fieldName: 'schoolName', displayLabel: 'Nama SMA/SMK/MA' },
            { fieldName: 'schoolNameOther', displayLabel: 'Nama SMA/SMK/MA Lain (jika ada)' },
            { fieldName: 'schoolMajor', displayLabel: 'Jurusan SMA/SMK/MA' },
            { fieldName: 'schoolDuration', displayLabel: 'Masa Belajar Sekolah Menengah' },
            { fieldName: 'classType', displayLabel: 'Jenis Kelas' },
            { fieldName: 'schoolYearStart', displayLabel: 'Tahun Masuk SMA/SMK/MA' },
            { fieldName: 'schoolYearEnd', displayLabel: 'Tahun Lulus SMA/SMK/MA' },
          ],
        },
        {
          name: 'Informasi Tambahan',
          fields: [
            { fieldName: 'utbkNumber', displayLabel: 'Nomor Peserta UTBK-SBMPTN 2022' },
            { fieldName: 'nisn', displayLabel: 'Nomor Induk Siswa Nasional (NISN)' },
            { fieldName: 'npsn', displayLabel: 'Nomor Pokok Sekolah Nasional (NPSN)' },
          ],
        },
        {
          name: 'Identifikasi Kebutuhan Khusus',
          fields: [
            { fieldName: 'isDisabled', displayLabel: 'Apakah Saudara Berkebutuhan Khusus' },
            { fieldName: 'disabilityDetail', displayLabel: 'Sebutkan Disabilitasnya' },
          ],
        },
      ],
      fields: [],
    },
    {
      name: 'Pemilihan Program Studi',
      subsections: [],
      fields: [
        { fieldName: 'programChoice1Faculty', displayLabel: 'Pilihan 1 Fakultas' },
        { fieldName: 'programChoice1Major', displayLabel: 'Pilihan 1 Program Studi' },
        { fieldName: 'programChoice2Faculty', displayLabel: 'Pilihan 2 Fakultas' },
        { fieldName: 'programChoice2Major', displayLabel: 'Pilihan 2 Program Studi' },
      ],
    },
    {
      name: 'Upload Dokumen',
      subsections: [],
      fields: [
        { fieldName: 'ktpFileId', displayLabel: 'KTP/Kartu Keluarga' },
        { fieldName: 'diplomaFileId', displayLabel: 'Ijazah/SKL' },
      ],
    },
    { name: 'Penguncian Data', subsections: [], fields: [] },
    { name: 'Buat Tagihan', subsections: [], fields: [] },
    { name: 'Pembayaran Pendaftaran', subsections: [], fields: [] },
    { name: 'Penetapan Sesi CBT', subsections: [], fields: [] },
    { name: 'Cetak Bukti Peserta', subsections: [], fields: [] },
    { name: 'Cetak Kartu Ujian', subsections: [], fields: [] },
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

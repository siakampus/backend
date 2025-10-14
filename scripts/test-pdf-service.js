import { generateParticipantPdf } from '../src/services/pdfService.js';

(async () => {
  try {
    const overrideData = {
      fullName: 'Andi Wijaya',
      birthPlace: 'Jakarta',
      dateOfBirth: '2000-05-21',
      gender: 'Laki-laki',
      nik: '3172010101010001',
      programChoice1Faculty: 'Teknik',
      programChoice1Major: 'Teknik Informatika',
      programChoice2Faculty: 'Sains',
      programChoice2Major: 'Matematika',
    };

    const publicPath = await generateParticipantPdf(null, overrideData);
    console.log('Generated PDF public path:', publicPath);
    console.log('Download URL (local):', `http://localhost:3000/${publicPath}`);
    process.exit(0);
  } catch (err) {
    console.error('Error testing pdf service:', err);
    process.exit(1);
  }
})();


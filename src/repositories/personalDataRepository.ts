import prisma from '../utils/prisma.js';

interface PersonalData {
  id: number;
  nik: string | null;
  fullName: string;
  lastDiplomaName: string | null;
  birthPlace: string | null;
  dateOfBirth: Date | null;
  gender: string | null;
  motherName: string | null;
  nationality: string | null;
  registrationId: number | null;
  createdAt: Date;
  updatedAt: Date;
}

class PersonalDataRepository {
  async findPersonalDataById(
    personalDataId: number,
  ): Promise<PersonalData | null> {
    return await prisma.registrationData.findUnique({
      where: { id: personalDataId },
      select: {
        id: true,
        nik: true,
        fullName: true,
        lastDiplomaName: true,
        birthPlace: true,
        dateOfBirth: true,
        gender: true,
        motherName: true,
        nationality: true,
        registrationId: true,
        createdAt: true,
        updatedAt: true,
      },
    }) as unknown as PersonalData | null;
  }
}

export default new PersonalDataRepository();

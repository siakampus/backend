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

interface PersonalDataDTO {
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

class PersonalDataMapper {
  toDetailDTO(personalData: PersonalData | null): PersonalDataDTO | null {
    if (!personalData) {
      return null;
    }

    return {
      id: personalData.id,
      nik: personalData.nik,
      fullName: personalData.fullName,
      lastDiplomaName: personalData.lastDiplomaName,
      birthPlace: personalData.birthPlace,
      dateOfBirth: personalData.dateOfBirth,
      gender: personalData.gender,
      motherName: personalData.motherName,
      nationality: personalData.nationality,
      registrationId: personalData.registrationId,
      createdAt: personalData.createdAt,
      updatedAt: personalData.updatedAt,
    };
  }
}

export default new PersonalDataMapper();

interface RegistrationData {
  fullName: string;
  nik: string;
  dateOfBirth: Date;
  gender: string;
  programChoice1Faculty: string;
  programChoice1Major: string;
  feedback: string | null;
  createdAt: Date;
  programChoice2Faculty?: string | null;
  programChoice2Major?: string | null;
  birthPlace?: string | null;
  motherName?: string | null;
  nationality?: string | null;
  academicTitle?: string | null;
  lastDiplomaName?: string | null;
  phoneNumber?: string | null;
  whatsappNumber?: string | null;
  telegramNumber?: string | null;
  telegramUsername?: string | null;
  lineNumber?: string | null;
  lineId?: string | null;
  checkDisclaimer?: boolean | null;
  addressOrigin?: string | null;
  countryOrigin?: string | null;
  provinceOrigin?: string | null;
  cityOrigin?: string | null;
  postalCodeOrigin?: string | null;
  schoolProvince?: string | null;
  schoolCity?: string | null;
  schoolName?: string | null;
  schoolNameOther?: string | null;
  schoolMajor?: string | null;
  schoolDuration?: string | null;
  classType?: string | null;
  schoolYearStart?: string | null;
  schoolYearEnd?: string | null;
  utbkNumber?: string | null;
  nisn?: string | null;
  npsn?: string | null;
  isDisabled?: boolean | null;
  disabilityDetail?: string | null;
  filesSchemaId?: string | null;
}

interface Registration {
  id: number;
  userId: number;
  registrationData: RegistrationData;
  status: string;
  isLocked: boolean;
  isValidated: boolean;
}

interface PaginationData {
  skip: number;
  take: number;
  total: number;
}

interface ListDTO {
  id: number;
  userId: number;
  fullName: string;
  nik: string;
  dateOfBirth: Date;
  gender: string;
  programChoice1Faculty: string;
  programChoice1Major: string;
  feedback: string | null;
  createdAt: Date;
  status: string;
  isLocked: boolean;
  isPersonalDataLocked: boolean;
  isValidated: boolean;
}

interface ListResponse {
  data: ListDTO[];
  pagination: {
    skip: number;
    take: number;
    total: number;
    hasMore: boolean;
  };
}

interface DetailDTO {
  id: number;
  fullName: string;
  nik: string;
  birthPlace: string | null;
  dateOfBirth: Date;
  gender: string;
  motherName: string | null;
  nationality: string | null;
  academicTitle: string | null;
  lastDiplomaName: string | null;
  phoneNumber: string | null;
  whatsappNumber: string | null;
  telegramNumber: string | null;
  telegramUsername: string | null;
  lineNumber: string | null;
  lineId: string | null;
  checkDisclaimer: boolean | null;
  addressOrigin: string | null;
  countryOrigin: string | null;
  provinceOrigin: string | null;
  cityOrigin: string | null;
  postalCodeOrigin: string | null;
  schoolProvince: string | null;
  schoolCity: string | null;
  schoolName: string | null;
  schoolNameOther: string | null;
  schoolMajor: string | null;
  schoolDuration: string | null;
  classType: string | null;
  schoolYearStart: string | null;
  schoolYearEnd: string | null;
  utbkNumber: string | null;
  nisn: string | null;
  npsn: string | null;
  isDisabled: boolean | null;
  disabilityDetail: string | null;
  programChoice1Faculty: string;
  programChoice1Major: string;
  programChoice2Faculty: string | null;
  programChoice2Major: string | null;
  filesSchemaId: string | null;
  feedback: string | null;
  createdAt: Date;
  status: string;
  isLocked: boolean;
  isPersonalDataLocked: boolean;
}

interface FeedbackDTO {
  id: number;
  feedback: string | null;
  feedbackBy: string | null;
}

class RegistrationMapper {
  toListDTO(registration: Registration): ListDTO {
    const latestData = registration.registrationData;

    return {
      id: registration.id,
      userId: registration.userId,
      fullName: latestData.fullName,
      nik: latestData.nik,
      dateOfBirth: latestData.dateOfBirth,
      gender: latestData.gender,
      programChoice1Faculty: latestData.programChoice1Faculty,
      programChoice1Major: latestData.programChoice1Major,
      feedback: latestData.feedback,
      createdAt: latestData.createdAt,
      status: registration.status,
      isLocked: registration.isLocked,
      isPersonalDataLocked: registration.isLocked,
      isValidated: registration.isValidated,
    };
  }

  toListResponse(
    registrations: Registration[],
    pagination: PaginationData,
  ): ListResponse {
    return {
      data: registrations.map((reg) => this.toListDTO(reg)),
      pagination: {
        skip: pagination.skip,
        take: pagination.take,
        total: pagination.total,
        hasMore: pagination.skip + pagination.take < pagination.total,
      },
    };
  }

  toDetailDTO(registration: Registration): DetailDTO | null {
    const latestData = registration.registrationData;

    if (!latestData) {
      return null;
    }

    return {
      id: registration.id,
      fullName: latestData.fullName,
      nik: latestData.nik,
      birthPlace: latestData.birthPlace ?? null,
      dateOfBirth: latestData.dateOfBirth,
      gender: latestData.gender,
      motherName: latestData.motherName ?? null,
      nationality: latestData.nationality ?? null,
      academicTitle: latestData.academicTitle ?? null,
      lastDiplomaName: latestData.lastDiplomaName ?? null,
      phoneNumber: latestData.phoneNumber ?? null,
      whatsappNumber: latestData.whatsappNumber ?? null,
      telegramNumber: latestData.telegramNumber ?? null,
      telegramUsername: latestData.telegramUsername ?? null,
      lineNumber: latestData.lineNumber ?? null,
      lineId: latestData.lineId ?? null,
      checkDisclaimer: latestData.checkDisclaimer ?? null,
      addressOrigin: latestData.addressOrigin ?? null,
      countryOrigin: latestData.countryOrigin ?? null,
      provinceOrigin: latestData.provinceOrigin ?? null,
      cityOrigin: latestData.cityOrigin ?? null,
      postalCodeOrigin: latestData.postalCodeOrigin ?? null,
      schoolProvince: latestData.schoolProvince ?? null,
      schoolCity: latestData.schoolCity ?? null,
      schoolName: latestData.schoolName ?? null,
      schoolNameOther: latestData.schoolNameOther ?? null,
      schoolMajor: latestData.schoolMajor ?? null,
      schoolDuration: latestData.schoolDuration ?? null,
      classType: latestData.classType ?? null,
      schoolYearStart: latestData.schoolYearStart ?? null,
      schoolYearEnd: latestData.schoolYearEnd ?? null,
      utbkNumber: latestData.utbkNumber ?? null,
      nisn: latestData.nisn ?? null,
      npsn: latestData.npsn ?? null,
      isDisabled: latestData.isDisabled ?? null,
      disabilityDetail: latestData.disabilityDetail ?? null,
      programChoice1Faculty: latestData.programChoice1Faculty,
      programChoice1Major: latestData.programChoice1Major,
      programChoice2Faculty: latestData.programChoice2Faculty ?? null,
      programChoice2Major: latestData.programChoice2Major ?? null,
      filesSchemaId: latestData.filesSchemaId ?? null,
      feedback: latestData.feedback,
      createdAt: latestData.createdAt,
      status: registration.status,
      isLocked: registration.isLocked,
      isPersonalDataLocked: registration.isLocked,
    };
  }

  toFeedbackDTO(feedbackData: any): FeedbackDTO {
    return {
      id: feedbackData.id,
      feedback: feedbackData.feedback,
      feedbackBy: feedbackData.feedbackBy,
    };
  }
}

export default new RegistrationMapper();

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
    registrationData: RegistrationData;
    status: string;
    isLocked: boolean;
}
interface PaginationData {
    skip: number;
    take: number;
    total: number;
}
interface ListDTO {
    id: number;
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
declare class RegistrationMapper {
    toListDTO(registration: Registration): ListDTO;
    toListResponse(registrations: Registration[], pagination: PaginationData): ListResponse;
    toDetailDTO(registration: Registration): DetailDTO | null;
    toFeedbackDTO(feedbackData: any): FeedbackDTO;
}
declare const _default: RegistrationMapper;
export default _default;
//# sourceMappingURL=registrationMapper.d.ts.map
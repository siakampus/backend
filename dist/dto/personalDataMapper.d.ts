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
declare class PersonalDataMapper {
    toDetailDTO(personalData: PersonalData | null): PersonalDataDTO | null;
}
declare const _default: PersonalDataMapper;
export default _default;
//# sourceMappingURL=personalDataMapper.d.ts.map
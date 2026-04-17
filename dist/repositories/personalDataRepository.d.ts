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
declare class PersonalDataRepository {
    findPersonalDataById(personalDataId: number): Promise<PersonalData | null>;
}
declare const _default: PersonalDataRepository;
export default _default;
//# sourceMappingURL=personalDataRepository.d.ts.map
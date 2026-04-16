class PersonalDataMapper {
    toDetailDTO(personalData) {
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
            addressOrigin: personalData.addressOrigin,
            countryOrigin: personalData.countryOrigin,
            registrationId: personalData.registrationId,
            createdAt: personalData.createdAt,
            updatedAt: personalData.updatedAt,
        };
    }
}
export default new PersonalDataMapper();

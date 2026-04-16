import prisma from '../utils/prisma.js';
class PersonalDataRepository {
    async findPersonalDataById(personalDataId) {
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
                addressOrigin: true,
                countryOrigin: true,
                registrationId: true,
                createdAt: true,
                updatedAt: true,
            },
        });
    }
}
export default new PersonalDataRepository();

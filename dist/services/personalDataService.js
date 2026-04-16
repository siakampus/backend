import prisma from '../utils/prisma.js';
import { connectToMongoDB, File } from '../utils/mongodb.js';
export class PersonalDataService {
    constructor(prismaClient = prisma) {
        this.prisma = prismaClient;
    }
    async fetchUserRegistrationData(userId) {
        try {
            const registrationData = await this.prisma.registrationData.findUnique({
                where: { userId },
                include: {
                    user: true,
                },
            });
            if (!registrationData) {
                return null;
            }
            return {
                registrationData: registrationData,
                user: registrationData.user,
            };
        }
        catch (error) {
            console.error('Error fetching user registration data:', error);
            return null;
        }
    }
    async fetchPersonalData(userId) {
        const result = await this.fetchUserRegistrationData(userId);
        if (!result) {
            return null;
        }
        const { registrationData } = result;
        return {
            nik: registrationData.nik,
            fullName: registrationData.fullName,
            lastDiplomaName: registrationData.lastDiplomaName,
            birthPlace: registrationData.birthPlace,
            dateOfBirth: registrationData.dateOfBirth,
            gender: registrationData.gender,
            motherName: registrationData.motherName,
            nationality: registrationData.nationality,
            addressOrigin: registrationData.addressOrigin,
            countryOrigin: registrationData.countryOrigin,
        };
    }
    async fetchContactData(userId) {
        const result = await this.fetchUserRegistrationData(userId);
        if (!result) {
            return null;
        }
        const { registrationData, user } = result;
        return {
            email: user.email,
            phoneNumber: registrationData.phoneNumber,
            whatsappNumber: registrationData.whatsappNumber,
            telegramNumber: registrationData.telegramNumber,
            telegramUsername: registrationData.telegramUsername,
            lineNumber: registrationData.lineNumber,
            lineId: registrationData.lineId,
        };
    }
    async fetchDocumentData(userId) {
        const result = await this.fetchUserRegistrationData(userId);
        if (!result) {
            return null;
        }
        const { registrationData } = result;
        if (!registrationData.filesSchemaId) {
            return {
                kk_file_path: null,
                ktp_file_path: null,
            };
        }
        await connectToMongoDB();
        const fileDoc = await File.findById(registrationData.filesSchemaId);
        if (!fileDoc) {
            return {
                kk_file_path: null,
                ktp_file_path: null,
            };
        }
        return {
            kk_file_path: fileDoc.kk_file_path || null,
            ktp_file_path: fileDoc.ktp_file_path || null,
        };
    }
    async updatePersonalData(userId, data) {
        const result = await this.fetchUserRegistrationData(userId);
        if (!result) {
            throw new Error('User registration data not found');
        }
        const { registrationData } = result;
        // Check if personal data is locked from Registration table
        const registration = await this.prisma.registration.findUnique({
            where: { userId },
            select: { isLocked: true },
        });
        if (registration && registration.isLocked) {
            throw new Error('Personal data is locked and cannot be edited');
        }
        const updateData = {};
        if (data.nik !== undefined)
            updateData.nik = data.nik;
        if (data.fullName !== undefined)
            updateData.fullName = data.fullName;
        if (data.lastDiplomaName !== undefined)
            updateData.lastDiplomaName = data.lastDiplomaName;
        if (data.birthPlace !== undefined)
            updateData.birthPlace = data.birthPlace;
        if (data.dateOfBirth !== undefined)
            updateData.dateOfBirth = data.dateOfBirth
                ? new Date(data.dateOfBirth)
                : null;
        if (data.gender !== undefined)
            updateData.gender = data.gender;
        if (data.motherName !== undefined)
            updateData.motherName = data.motherName;
        if (data.nationality !== undefined)
            updateData.nationality = data.nationality;
        if (data.addressOrigin !== undefined)
            updateData.addressOrigin = data.addressOrigin;
        if (data.countryOrigin !== undefined)
            updateData.countryOrigin = data.countryOrigin;
        updateData.updatedBy = userId;
        const updated = await this.prisma.registrationData.update({
            where: { id: registrationData.id },
            data: updateData,
        });
        return {
            nik: updated.nik,
            fullName: updated.fullName,
            lastDiplomaName: updated.lastDiplomaName,
            birthPlace: updated.birthPlace,
            dateOfBirth: updated.dateOfBirth,
            gender: updated.gender,
            motherName: updated.motherName,
            nationality: updated.nationality,
            addressOrigin: updated.addressOrigin,
            countryOrigin: updated.countryOrigin,
        };
    }
    async updateContactData(userId, data) {
        const result = await this.fetchUserRegistrationData(userId);
        if (!result) {
            throw new Error('User registration data not found');
        }
        const { registrationData } = result;
        // Check if personal data is locked from Registration table
        const registration = await this.prisma.registration.findUnique({
            where: { userId },
            select: { isLocked: true },
        });
        if (registration && registration.isLocked) {
            throw new Error('Personal data is locked and cannot be edited');
        }
        const updateData = {};
        if (data.phoneNumber !== undefined)
            updateData.phoneNumber = data.phoneNumber;
        if (data.whatsappNumber !== undefined)
            updateData.whatsappNumber = data.whatsappNumber;
        if (data.telegramNumber !== undefined)
            updateData.telegramNumber = data.telegramNumber;
        if (data.telegramUsername !== undefined)
            updateData.telegramUsername = data.telegramUsername;
        if (data.lineNumber !== undefined)
            updateData.lineNumber = data.lineNumber;
        if (data.lineId !== undefined)
            updateData.lineId = data.lineId;
        updateData.updatedBy = userId;
        const updated = await this.prisma.registrationData.update({
            where: { id: registrationData.id },
            data: updateData,
        });
        let userEmail = result.user.email;
        if (data.email !== undefined && data.email !== userEmail) {
            const updatedUser = await this.prisma.user.update({
                where: { id: userId },
                data: { email: data.email },
            });
            userEmail = updatedUser.email;
        }
        return {
            email: userEmail,
            phoneNumber: updated.phoneNumber,
            whatsappNumber: updated.whatsappNumber,
            telegramNumber: updated.telegramNumber,
            telegramUsername: updated.telegramUsername,
            lineNumber: updated.lineNumber,
            lineId: updated.lineId,
        };
    }
    async updateDocumentData(userId, data) {
        const result = await this.fetchUserRegistrationData(userId);
        if (!result) {
            throw new Error('User registration data not found');
        }
        const { registrationData } = result;
        // Check if personal data is locked from Registration table
        const registration = await this.prisma.registration.findUnique({
            where: { userId },
            select: { isLocked: true },
        });
        if (registration && registration.isLocked) {
            throw new Error('Personal data is locked and cannot be edited');
        }
        await connectToMongoDB();
        let fileDoc;
        if (registrationData.filesSchemaId) {
            fileDoc = await File.findById(registrationData.filesSchemaId);
        }
        if (!fileDoc) {
            fileDoc = new File({
                kk_file_path: data.kk_file_path || null,
                ktp_file_path: data.ktp_file_path || null,
            });
            await fileDoc.save();
            await this.prisma.registrationData.update({
                where: { id: registrationData.id },
                data: { filesSchemaId: fileDoc._id.toString() },
            });
        }
        else {
            if (data.kk_file_path !== undefined)
                fileDoc.kk_file_path = data.kk_file_path;
            if (data.ktp_file_path !== undefined)
                fileDoc.ktp_file_path = data.ktp_file_path;
            await fileDoc.save();
        }
        return {
            kk_file_path: fileDoc.kk_file_path || null,
            ktp_file_path: fileDoc.ktp_file_path || null,
        };
    }
    async lockPersonalData(userId) {
        // Get registration data first
        const registrationData = await this.prisma.registrationData.findUnique({
            where: { userId },
        });
        if (!registrationData) {
            throw new Error('Registration data not found');
        }
        // Check registration table for lock status
        const registration = await this.prisma.registration.findUnique({
            where: { userId },
        });
        if (!registration) {
            throw new Error('Registration not found');
        }
        if (registration.isLocked) {
            throw new Error('Registration data is already locked');
        }
        // Update registration table with lock status and link to registration data
        await this.prisma.registration.update({
            where: { userId },
            data: {
                isLocked: true,
            },
        });
        return {
            success: true,
            message: 'Personal data locked successfully',
            isLocked: true,
        };
    }
    async getPersonalDataLockStatus(userId) {
        const registration = await prisma.registration.findUnique({
            where: { userId },
            select: {
                isLocked: true,
            },
        });
        if (!registration) {
            return null;
        }
        return registration.isLocked || false;
    }
}
export default new PersonalDataService(prisma);

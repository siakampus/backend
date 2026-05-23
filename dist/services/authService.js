import bcrypt from 'bcrypt';
import prismaShared from '../utils/prisma.js';
import { UnauthorizedError } from '../utils/validation.js';
const SALT_ROUNDS = Number.parseInt(process.env.BCRYPT_SALT_ROUNDS || '10', 10);
export class AuthService {
    constructor(prisma = prismaShared) {
        this.prisma = prisma;
    }
    async isEmailRegistered(email) {
        const existingUser = await this.prisma.user.findUnique({
            where: { email },
        });
        return !!existingUser;
    }
    async requestEmailVerification(email) {
        const verificationCode = Math.random()
            .toString(36)
            .substring(2, 8)
            .toUpperCase();
        const codeExpiresAt = new Date(Date.now() + 15 * 60 * 1000);
        await this.prisma.pendingRegistration.upsert({
            where: { email },
            update: { verificationCode, codeExpiresAt, isVerified: false },
            create: { email, verificationCode, codeExpiresAt, isVerified: false },
        });
        return { verificationCode };
    }
    async verifyEmailToken(email, token) {
        const pendingRegistration = await this.prisma.pendingRegistration.findUnique({
            where: { email },
        });
        if (!pendingRegistration) {
            throw new UnauthorizedError('Email not found or verification not requested');
        }
        if (pendingRegistration.verificationCode !== token) {
            throw new UnauthorizedError('Invalid verification code');
        }
        if (pendingRegistration.codeExpiresAt < new Date()) {
            throw new UnauthorizedError('Verification code has expired');
        }
        return await this.prisma.pendingRegistration.update({
            where: { email },
            data: { isVerified: true },
        });
    }
    async ensureEmailVerified(email) {
        const pendingRegistration = await this.prisma.pendingRegistration.findUnique({
            where: { email },
        });
        if (!pendingRegistration) {
            throw new UnauthorizedError('Email not found or verification not requested');
        }
        if (!pendingRegistration.isVerified) {
            if (pendingRegistration.codeExpiresAt < new Date()) {
                throw new UnauthorizedError('Verification code has expired');
            }
            throw new UnauthorizedError('Email has not been verified yet');
        }
    }
    async hashPassword(password) {
        return await bcrypt.hash(password, SALT_ROUNDS);
    }
    async comparePassword(password, hashedPassword) {
        return await bcrypt.compare(password, hashedPassword);
    }
    async createUser(userData) {
        const { email, hashedPassword, nationality, nik, fullName, academicTitle, lastDiplomaName, placeOfBirth, dateOfBirth, gender, motherName, phoneNumber, whatsappNumber, telegramNumber, telegramUsername, lineNumber, lineId, checkDisclaimer, } = userData;
        return await this.prisma.$transaction(async (tx) => {
            const user = await tx.user.create({
                data: {
                    email,
                    password: hashedPassword,
                    role: 'guest',
                    recordStatus: 'active',
                },
            });
            const registration = await tx.registration.create({
                data: {
                    userId: user.id,
                    status: 'pending',
                    isLocked: false,
                },
            });
            const registrationData = await tx.registrationData.create({
                data: {
                    userId: user.id, // required direct relation to User
                    registrationId: registration.id,
                    fullName: fullName || 'N/A',
                    nik: nik ?? null,
                    birthPlace: placeOfBirth ?? null,
                    dateOfBirth: dateOfBirth ? new Date(dateOfBirth) : null,
                    gender: gender ?? null,
                    motherName: motherName ?? null,
                    nationality: nationality ?? null,
                    academicTitle: academicTitle ?? null,
                    lastDiplomaName: lastDiplomaName ?? null,
                    phoneNumber: phoneNumber ?? null,
                    whatsappNumber: whatsappNumber ?? null,
                    telegramNumber: telegramNumber ?? null,
                    telegramUsername: telegramUsername ?? null,
                    lineNumber: lineNumber ?? null,
                    lineId: lineId ?? null,
                    checkDisclaimer: checkDisclaimer ?? null,
                    createdBy: user.id,
                    updatedBy: user.id,
                    recordStatus: 'active',
                },
            });
            const pendingReg = await tx.pendingRegistration.findUnique({
                where: { email },
            });
            if (pendingReg) {
                await tx.pendingRegistration.delete({
                    where: { email },
                });
            }
            return {
                user: {
                    id: user.id,
                    email: user.email,
                    role: user.role,
                },
                registration: {
                    id: registration.id,
                    status: registration.status,
                },
                registrationData: {
                    id: registrationData.id,
                    fullName: registrationData.fullName,
                },
            };
        });
    }
    async authenticateUser(email, password) {
        const user = await this.prisma.user.findUnique({
            where: { email },
        });
        if (!user) {
            throw new UnauthorizedError('Invalid email or password');
        }
        const isValidPassword = await this.comparePassword(password, user.password);
        if (!isValidPassword) {
            throw new UnauthorizedError('Invalid email or password');
        }
        if (user.recordStatus !== 'active') {
            throw new UnauthorizedError('Account is not active');
        }
        const { password: _password, ...userWithoutPassword } = user;
        return userWithoutPassword;
    }
}
export default new AuthService(prismaShared);

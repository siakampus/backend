import bcrypt from 'bcrypt';
import { PrismaClient } from '../../generated/prisma/index.js';
import { UnauthorizedError } from '../utils/validation.js';

const prisma = new PrismaClient();
const SALT_ROUNDS = Number.parseInt(process.env.BCRYPT_SALT_ROUNDS || '10', 10);

export class GuestService {
  async isEmailRegistered(email) {
    const existingUser = await prisma.user.findUnique({
      where: { email },
    });
    return !!existingUser;
  }

  async verifyEmailToken(email, token) {
    const pendingRegistration = await prisma.pendingRegistration.findUnique({
      where: { email },
    });

    if (!pendingRegistration) {
      throw new UnauthorizedError('Email not found or verification not requested');
    }

    if (!pendingRegistration.isVerified) {
      throw new UnauthorizedError('Email has not been verified yet');
    }

    if (pendingRegistration.verificationCode !== token) {
      throw new UnauthorizedError('Invalid verification code');
    }

    if (pendingRegistration.codeExpiresAt < new Date()) {
      throw new UnauthorizedError('Verification code has expired');
    }

    return pendingRegistration;
  }

  async hashPassword(password) {
    return await bcrypt.hash(password, SALT_ROUNDS);
  }

  async createGuestUser(guestData) {
    const {
      email,
      hashedPassword,
      nationality,
      nik,
      fullName,
      academicTitle,
      lastDiplomaName,
      placeOfBirth,
      dateOfBirth,
      gender,
      motherName,
      phoneNumber,
      whatsappNumber,
      telegramNumber,
      telegramUsername,
      lineNumber,
      lineId,
      checkDisclaimer,
    } = guestData;

    return await prisma.$transaction(async (tx) => {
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
          registrationId: registration.id,
          fullName,
          nik: nik ?? null,
          birthPlace: placeOfBirth || null,
          dateOfBirth: dateOfBirth ? new Date(dateOfBirth) : null,
          gender: gender || null,
          motherName: motherName || null,
          nationality: nationality || null,
          academicTitle: academicTitle || null,
          lastDiplomaName: lastDiplomaName || null,
          phoneNumber: phoneNumber || null,
          whatsappNumber: whatsappNumber || null,
          telegramNumber: telegramNumber || null,
          telegramUsername: telegramUsername || null,
          lineNumber: lineNumber || null,
          lineId: lineId || null,
          checkDisclaimer: checkDisclaimer || null,
          createdBy: user.id,
          updatedBy: user.id,
          recordStatus: 'active',
        },
      });

      // Delete pending registration after successful user creation
      await tx.pendingRegistration.delete({
        where: { email },
      });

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
}

export default new GuestService();

import prisma from '../utils/prisma.js';
import fs from 'fs';

// ---------------------------------------------------------------------------
// Phone number validation (Indonesian format)
// ---------------------------------------------------------------------------
const PHONE_REGEX = /^(\+62|62|0)[0-9]{9,13}$/;

function isValidPhoneNumber(phone: string): boolean {
  return PHONE_REGEX.test(phone.replace(/\s|-/g, ''));
}

// ---------------------------------------------------------------------------
// Service
// ---------------------------------------------------------------------------
export class UserProfileService {
  /**
   * Get basic profile data for the currently authenticated user.
   */
  async getProfile(userId: number) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        role: true,
        profilePicture: true,
        recordStatus: true,
        createdAt: true,
        updatedAt: true,
        registrationData: {
          select: {
            phoneNumber: true,
            fullName: true,
          },
        },
      },
    });

    if (!user) {
      const err: any = new Error('User not found');
      err.statusCode = 404;
      throw err;
    }

    return {
      id: user.id,
      email: user.email,
      role: user.role,
      profilePicture: user.profilePicture,
      phoneNumber: user.registrationData?.phoneNumber ?? null,
      fullName: user.registrationData?.fullName ?? null,
      recordStatus: user.recordStatus,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
    };
  }

  /**
   * Update the user's phone number.
   * Stores in RegistrationData.phoneNumber — creates the Registration +
   * RegistrationData rows if they don't exist yet (for guests).
   */
  async updatePhoneNumber(userId: number, phoneNumber: string) {
    if (!isValidPhoneNumber(phoneNumber)) {
      const err: any = new Error(
        'Invalid phone number format. Use Indonesian format, e.g. +628xxxxxxxxxx',
      );
      err.statusCode = 400;
      throw err;
    }

    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) {
      const err: any = new Error('User not found');
      err.statusCode = 404;
      throw err;
    }

    // Upsert: ensure Registration + RegistrationData exist
    const registration = await prisma.registration.upsert({
      where: { userId },
      create: {
        userId,
        status: 'draft',
        isLocked: false,
        isPersonalDataLocked: false,
        isValidated: false,
      },
      update: {},
    });

    const registrationData = await prisma.registrationData.upsert({
      where: { userId },
      create: {
        userId,
        registrationId: registration.id,
        fullName: user.email, // placeholder until they fill it in
        phoneNumber,
        updatedBy: userId,
      },
      update: {
        phoneNumber,
        updatedBy: userId,
      },
    });

    return {
      phoneNumber: registrationData.phoneNumber,
    };
  }

  /**
   * Save a profile picture file path to the User record.
   * Returns the updated profile picture path.
   */
  async updateProfilePicture(userId: number, filePath: string) {
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) {
      const err: any = new Error('User not found');
      err.statusCode = 404;
      throw err;
    }

    // Delete the old physical file if it exists
    if (user.profilePicture) {
      try {
        if (fs.existsSync(user.profilePicture)) {
          fs.unlinkSync(user.profilePicture);
        }
      } catch {
        // non-critical — old file may have been manually removed
      }
    }

    const updated = await prisma.user.update({
      where: { id: userId },
      data: { profilePicture: filePath },
      select: { profilePicture: true },
    });

    return { profilePicture: updated.profilePicture };
  }

  /**
   * Get the profile picture path for a user.
   */
  async getProfilePicture(userId: number) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { profilePicture: true },
    });

    if (!user) {
      const err: any = new Error('User not found');
      err.statusCode = 404;
      throw err;
    }

    return { profilePicture: user.profilePicture };
  }

  /**
   * Delete the profile picture — removes physical file and nulls the DB field.
   */
  async deleteProfilePicture(userId: number) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { profilePicture: true },
    });

    if (!user) {
      const err: any = new Error('User not found');
      err.statusCode = 404;
      throw err;
    }

    if (user.profilePicture) {
      try {
        if (fs.existsSync(user.profilePicture)) {
          fs.unlinkSync(user.profilePicture);
        }
      } catch {
        // non-critical
      }
    }

    await prisma.user.update({
      where: { id: userId },
      data: { profilePicture: null },
    });

    return { message: 'Profile picture deleted' };
  }
}

export default new UserProfileService();

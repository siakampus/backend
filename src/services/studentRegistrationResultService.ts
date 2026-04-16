import prisma from '../utils/prisma.js';
import { RegistrationStatus } from '../enums/RegistrationResultStatus.js';

interface RegistrationResult {
  result: string;
  feedback: string | null;
  feedbackBy: string | null;
  isLocked: boolean;
  isPersonalDataLocked: boolean;
}

class StudentRegistrationResultService {
  async getRegistrationResult(
    userId: number,
  ): Promise<RegistrationResult | null> {
    const registration = await prisma.registration.findUnique({
      where: { userId },
      include: {
        registrationData: {
          select: {
            feedback: true,
            feedbackBy: true,
            feedbackUser: {
              select: {
                email: true,
              },
            },
          },
        },
      },
    });

    if (!registration) {
      return null;
    }

    const response: RegistrationResult = {
      result: registration.status,
      feedback: null,
      feedbackBy: null,
      isLocked: registration.isLocked,
      isPersonalDataLocked: registration.isLocked,
    };

    if (
      registration.status === RegistrationStatus.FAILED &&
      registration.registrationData
    ) {
      const latestData = registration.registrationData[0];
      if (latestData) {
        response.feedback = latestData.feedback;
        response.feedbackBy =
          latestData.feedbackUser?.email || null;
      }
    }

    return response;
  }
}

export default new StudentRegistrationResultService();

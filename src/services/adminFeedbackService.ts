import registrationRepository from '../repositories/registrationRepository.js';
import { AppError } from '../middleware/errorHandler.js';
import { RegistrationStatus } from '../enums/RegistrationResultStatus.js';

interface FeedbackResult {
  id: number;
  feedback: string;
  feedbackBy: string;
}

class AdminFeedbackService {
  async provideFeedback(
    registrationId: number,
    feedback: string,
    userEmail: string,
  ): Promise<FeedbackResult> {
    if (!userEmail) {
      throw new AppError('User email is required', 401);
    }

    const feedbackByName = this.extractNameFromEmail(userEmail);

    const registration =
      await registrationRepository.findRegistrationById(registrationId);

    if (!registration) {
      throw new AppError('Registration not found', 404);
    }

    const latestData =
      await registrationRepository.findLatestRegistrationDataById(
        registrationId,
      );

    if (!latestData) {
      throw new AppError('Registration data not found', 404);
    }

    const updatedData =
      await registrationRepository.updateRegistrationDataFeedback(
        latestData.id,
        feedback,
        registration.userId,
      );

    await registrationRepository.updateRegistrationStatus(
      registrationId,
      RegistrationStatus.FAILED,
    );

    return {
      id: registration.id,
      feedback: updatedData.feedback,
      feedbackBy: feedbackByName,
    };
  }

  private extractNameFromEmail(email: string): string {
    const atIndex = email.indexOf('@');
    if (atIndex === -1) {
      return email;
    }
    return email.substring(0, atIndex);
  }
}

export default new AdminFeedbackService();

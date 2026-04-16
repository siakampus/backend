import registrationRepository from '../repositories/registrationRepository.js';
import { AppError } from '../middleware/errorHandler.js';
import { RegistrationStatus } from '../enums/RegistrationResultStatus.js';

interface CurrentUser {
  role: string;
}

class AdminRegistrationResultService {
  async updateRegistrationResult(
    registrationId: number,
    isAccepted: boolean,
    currentUser: CurrentUser,
  ): Promise<any> {
    if (currentUser.role !== 'admin') {
      throw new AppError(
        'Only admin users can update registration results',
        403,
      );
    }

    const registration =
      await registrationRepository.findRegistrationForResult(registrationId);

    if (!registration) {
      throw new AppError('Registration not found', 404);
    }

    if (!registration.isLocked) {
      throw new AppError(
        'Registration must be locked before setting result',
        400,
      );
    }

    const status = isAccepted
      ? RegistrationStatus.PASSED
      : RegistrationStatus.FAILED;

    const updatedRegistration =
      await registrationRepository.updateRegistrationStatus(
        registrationId,
        status,
      );

    return updatedRegistration;
  }
}

export default new AdminRegistrationResultService();

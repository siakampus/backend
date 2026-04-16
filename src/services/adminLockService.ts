import registrationRepository from '../repositories/registrationRepository.js';
import { AppError } from '../middleware/errorHandler.js';

interface CurrentUser {
  role: string;
  id?: number;
}

interface LockResult {
  success: boolean;
  message: string;
  lockedCount: number;
  requestedIds: number[];
}

class AdminLockService {
  async lockRegistrations(
    ids: number[],
    currentUser: CurrentUser,
  ): Promise<LockResult> {
    if (currentUser.role !== 'admin') {
      throw new AppError('Only admin users can lock registrations', 403);
    }

    if (!Array.isArray(ids) || ids.length === 0) {
      throw new AppError('Registration IDs are required', 400);
    }

    const registrations =
      await registrationRepository.findRegistrationsByIds(ids);

    if (registrations.length === 0) {
      throw new AppError('No registrations found', 404);
    }

    const count = await registrationRepository.lockRegistrations(ids);

    return {
      success: true,
      message: `${count} registration(s) locked successfully`,
      lockedCount: count,
      requestedIds: ids,
    };
  }
}

export default new AdminLockService();

import registrationRepository from '../repositories/registrationRepository.js';
import { AppError } from '../middleware/errorHandler.js';
class AdminLockService {
    async lockRegistrations(ids, currentUser) {
        if (currentUser.role !== 'admin') {
            throw new AppError('Only admin users can lock registrations', 403);
        }
        if (!Array.isArray(ids) || ids.length === 0) {
            throw new AppError('Registration IDs are required', 400);
        }
        const registrations = await registrationRepository.findRegistrationsByIds(ids);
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

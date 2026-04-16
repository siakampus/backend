import registrationRepository from '../repositories/registrationRepository.js';
class AdminUnlockService {
    async unlockRegistration(userId) {
        const registration = await registrationRepository.findRegistrationByUserId(userId);
        if (!registration) {
            const error = new Error('Registration not found');
            error.statusCode = 404;
            throw error;
        }
        const updated = await registrationRepository.unlockRegistration(userId);
        return {
            message: 'Unlock successful',
            isLocked: updated.isLocked,
            isPersonalDataLocked: updated.isPersonalDataLocked,
        };
    }
    async unlockPersonalData(userId) {
        const registration = await registrationRepository.findRegistrationByUserId(userId);
        if (!registration) {
            const error = new Error('Registration not found');
            error.statusCode = 404;
            throw error;
        }
        const updated = await registrationRepository.unlockPersonalData(userId);
        return {
            message: 'Unlock successful',
            isLocked: updated.isLocked,
            isPersonalDataLocked: updated.isPersonalDataLocked,
        };
    }
}
export default new AdminUnlockService();

import registrationRepository from '../repositories/registrationRepository.js';

class ValidationService {
  async validateRegistrations(ids) {
    const idsArray = Array.isArray(ids) ? ids : [ids];

    if (idsArray.length === 0) {
      const error = new Error('No registration IDs provided');
      error.statusCode = 400;
      throw error;
    }

    const registrations = await registrationRepository.findRegistrationsByIds(idsArray);

    if (registrations.length === 0) {
      const error = new Error('No registrations found');
      error.statusCode = 404;
      throw error;
    }

    const foundIds = new Set(registrations.map((r) => r.id));
    const notFoundIds = idsArray.filter((id) => !foundIds.has(id));

    const lockedRegistrations = registrations.filter((r) => r.isLocked);
    const notLockedIds = registrations.filter((r) => !r.isLocked).map((r) => r.id);
    const alreadyValidatedIds = registrations.filter((r) => r.isValidated).map((r) => r.id);

    const eligibleForValidation = lockedRegistrations.filter((r) => !r.isValidated);

    if (eligibleForValidation.length === 0) {
      return {
        success: false,
        message: 'No registrations eligible for validation',
        validated: [],
        failed: idsArray.map((id) => {
          if (notFoundIds.includes(id)) {
            return { id, reason: 'Registration not found' };
          }
          if (notLockedIds.includes(id)) {
            return { id, reason: 'Registration is not locked' };
          }
          if (alreadyValidatedIds.includes(id)) {
            return { id, reason: 'Registration already validated' };
          }
          return { id, reason: 'Unknown error' };
        }),
      };
    }

    const idsToValidate = eligibleForValidation.map((r) => r.id);

    await registrationRepository.updateMultipleValidationStatus(idsToValidate, true);

    const validated = idsToValidate.map((id) => ({
      id,
      status: 'validated',
    }));

    const failed = idsArray
      .filter((id) => !idsToValidate.includes(id))
      .map((id) => {
        if (notFoundIds.includes(id)) {
          return { id, reason: 'Registration not found' };
        }
        if (notLockedIds.includes(id)) {
          return { id, reason: 'Registration is not locked' };
        }
        if (alreadyValidatedIds.includes(id)) {
          return { id, reason: 'Registration already validated' };
        }
        return { id, reason: 'Unknown error' };
      });

    return {
      success: true,
      message: `Successfully validated ${validated.length} registration(s)`,
      validated,
      failed: failed.length > 0 ? failed : undefined,
    };
  }
}

export default new ValidationService();

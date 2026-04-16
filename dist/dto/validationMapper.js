class ValidationMapper {
    toValidationResultDTO(validated, failed) {
        const result = {
            success: validated.length > 0,
            message: validated.length > 0
                ? `Successfully validated ${validated.length} registration(s)`
                : 'No registrations were validated',
            validated: validated.map((item) => ({
                id: item.id,
                status: 'validated',
            })),
        };
        if (failed && failed.length > 0) {
            result.failed = failed.map((item) => ({
                id: item.id,
                reason: item.reason,
            }));
        }
        return result;
    }
    toValidationErrorDTO(message, ids, reason) {
        return {
            success: false,
            message,
            validated: [],
            failed: ids.map((id) => ({
                id,
                reason,
            })),
        };
    }
}
export default new ValidationMapper();

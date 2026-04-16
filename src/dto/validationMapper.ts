interface ValidatedItem {
  id: number | string;
  status?: string;
  reason?: string;
}

interface ValidationResult {
  success: boolean;
  message: string;
  validated: Array<{ id: number | string; status: string }>;
  failed?: Array<{ id: number | string; reason: string }>;
}

class ValidationMapper {
  toValidationResultDTO(
    validated: Array<{ id: number | string }>,
    failed?: Array<{ id: number | string; reason: string }>,
  ): ValidationResult {
    const result: ValidationResult = {
      success: validated.length > 0,
      message:
        validated.length > 0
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

  toValidationErrorDTO(
    message: string,
    ids: Array<number | string>,
    reason: string,
  ): ValidationResult {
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

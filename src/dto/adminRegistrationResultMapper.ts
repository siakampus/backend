interface AdminRegistrationResult {
  id: number;
  status: string;
}

class AdminRegistrationResultMapper {
  toResultDTO(registration: AdminRegistrationResult): AdminRegistrationResult {
    return {
      id: registration.id,
      status: registration.status,
    };
  }
}

export default new AdminRegistrationResultMapper();

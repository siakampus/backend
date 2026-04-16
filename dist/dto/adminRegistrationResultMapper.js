class AdminRegistrationResultMapper {
    toResultDTO(registration) {
        return {
            id: registration.id,
            status: registration.status,
        };
    }
}
export default new AdminRegistrationResultMapper();

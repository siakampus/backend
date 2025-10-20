import registrationRepository from '../repositories/registrationRepository.js';
import registrationMapper from '../dto/registrationMapper.js';

class RegistrationService {
  async getStudentRegistrations({ skip, take, filters }) {
    const [registrations, total] = await Promise.all([
      registrationRepository.findRegistrations({ skip, take, filters }),
      registrationRepository.countRegistrations({ filters }),
    ]);

    return registrationMapper.toListResponse(registrations, {
      skip,
      take,
      total,
    });
  }
}

export default new RegistrationService();


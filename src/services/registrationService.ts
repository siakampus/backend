import registrationRepository from '../repositories/registrationRepository.js';
import registrationMapper from '../dto/registrationMapper.js';

interface FindRegistrationsOptions {
  skip: number;
  take: number;
  filters: any;
}

class RegistrationService {
  async getStudentRegistrations({
    skip,
    take,
    filters,
  }: FindRegistrationsOptions): Promise<any> {
    const [registrations, total] = await Promise.all([
      registrationRepository.findRegistrations({ skip, take, filters }),
      registrationRepository.countRegistrations({ filters }),
    ]);

    const mappedRegistrations = registrations.map((reg) => ({
      ...reg,
      registrationData: reg.registrationData?.[0],
    }));

    return registrationMapper.toListResponse(mappedRegistrations as any, {
      skip,
      take,
      total,
    });
  }

  async getStudentRegistrationById(registrationId: number): Promise<any> {
    const registration =
      await registrationRepository.findRegistrationById(registrationId);

    if (!registration) {
      const error = new Error('Registration not found');
      (error as any).statusCode = 404;
      throw error;
    }

    if (!registration.registrationData) {
      const error = new Error('Registration data not found');
      (error as any).statusCode = 404;
      throw error;
    }

    return registrationMapper.toDetailDTO(registration);
  }
}

export default new RegistrationService();

import { describe, it, expect, beforeEach, jest } from '@jest/globals';

const mockRegistrationRepository = {
  findRegistrationById: jest.fn(),
};

const mockRegistrationMapper = {
  toDetailDTO: jest.fn(),
};

await jest.unstable_mockModule('../src/repositories/registrationRepository.js', () => ({
  default: mockRegistrationRepository,
}));

await jest.unstable_mockModule('../src/dto/registrationMapper.js', () => ({
  default: mockRegistrationMapper,
}));

const { default: registrationService } = await import('../src/services/registrationService.js');

describe('RegistrationService - getStudentRegistrationById', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should return registration details when found', async () => {
    const mockRegistration = {
      id: 1,
      userId: 10,
      status: 'pending',
      isLocked: false,
      isPersonalDataLocked: false,
      data: [
        {
          id: 100,
          fullName: 'John Doe',
          nik: '1234567890123456',
          dateOfBirth: new Date('2000-01-15'),
          gender: 'male',
          programChoice1Faculty: 'Engineering',
          programChoice1Major: 'Computer Science',
          createdAt: new Date('2025-10-15'),
        },
      ],
    };

    const mockDTO = {
      id: 1,
      fullName: 'John Doe',
      nik: '1234567890123456',
      dateOfBirth: new Date('2000-01-15'),
      gender: 'male',
      programChoice1Faculty: 'Engineering',
      programChoice1Major: 'Computer Science',
      status: 'pending',
      isLocked: false,
      isPersonalDataLocked: false,
    };

    mockRegistrationRepository.findRegistrationById.mockResolvedValue(mockRegistration);
    mockRegistrationMapper.toDetailDTO.mockReturnValue(mockDTO);

    const result = await registrationService.getStudentRegistrationById(1);

    expect(mockRegistrationRepository.findRegistrationById).toHaveBeenCalledWith(1);
    expect(mockRegistrationMapper.toDetailDTO).toHaveBeenCalledWith(mockRegistration);
    expect(result).toEqual(mockDTO);
  });

  it('should throw 404 error when registration not found', async () => {
    mockRegistrationRepository.findRegistrationById.mockResolvedValue(null);

    await expect(registrationService.getStudentRegistrationById(999)).rejects.toThrow(
      'Registration not found'
    );

    const error = await registrationService
      .getStudentRegistrationById(999)
      .catch((e) => e);

    expect(error.statusCode).toBe(404);
  });

  it('should throw 404 error when registration has no data', async () => {
    const mockRegistration = {
      id: 1,
      userId: 10,
      status: 'pending',
      isLocked: false,
      isPersonalDataLocked: false,
      data: [],
    };

    mockRegistrationRepository.findRegistrationById.mockResolvedValue(mockRegistration);

    await expect(registrationService.getStudentRegistrationById(1)).rejects.toThrow(
      'Registration data not found'
    );

    const error = await registrationService
      .getStudentRegistrationById(1)
      .catch((e) => e);

    expect(error.statusCode).toBe(404);
  });

  it('should call repository with correct registration ID', async () => {
    const mockRegistration = {
      id: 42,
      userId: 20,
      status: 'approved',
      isLocked: true,
      isPersonalDataLocked: true,
      data: [
        {
          id: 200,
          fullName: 'Jane Smith',
          nik: '9876543210987654',
          dateOfBirth: new Date('1999-05-20'),
          gender: 'female',
          programChoice1Faculty: 'Medicine',
          programChoice1Major: 'General Medicine',
          createdAt: new Date('2025-10-10'),
        },
      ],
    };

    mockRegistrationRepository.findRegistrationById.mockResolvedValue(mockRegistration);
    mockRegistrationMapper.toDetailDTO.mockReturnValue({});

    await registrationService.getStudentRegistrationById(42);

    expect(mockRegistrationRepository.findRegistrationById).toHaveBeenCalledWith(42);
    expect(mockRegistrationRepository.findRegistrationById).toHaveBeenCalledTimes(1);
  });
});


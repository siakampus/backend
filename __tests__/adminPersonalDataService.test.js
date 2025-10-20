import { describe, it, expect, beforeEach, jest } from '@jest/globals';

const mockPersonalDataRepository = {
  findPersonalDataById: jest.fn(),
};

const mockPersonalDataMapper = {
  toDetailDTO: jest.fn(),
};

await jest.unstable_mockModule('../src/repositories/personalDataRepository.js', () => ({
  default: mockPersonalDataRepository,
}));

await jest.unstable_mockModule('../src/dto/personalDataMapper.js', () => ({
  default: mockPersonalDataMapper,
}));

const { default: adminPersonalDataService } = await import('../src/services/adminPersonalDataService.js');

describe('AdminPersonalDataService - getPersonalDataById', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should return personal data details when found', async () => {
    const mockPersonalData = {
      id: 1,
      nik: '1234567890123456',
      fullName: 'John Doe',
      lastDiplomaName: 'High School Diploma',
      birthPlace: 'Jakarta',
      dateOfBirth: new Date('2000-01-15'),
      gender: 'male',
      motherName: 'Jane Doe',
      nationality: 'Indonesian',
      addressOrigin: 'Jl. Example No. 123, Jakarta',
      countryOrigin: 'Indonesia',
      registrationId: 5,
      createdAt: new Date('2025-10-15'),
      updatedAt: new Date('2025-10-18'),
    };

    const mockDTO = {
      id: 1,
      nik: '1234567890123456',
      fullName: 'John Doe',
      lastDiplomaName: 'High School Diploma',
      birthPlace: 'Jakarta',
      dateOfBirth: new Date('2000-01-15'),
      gender: 'male',
      motherName: 'Jane Doe',
      nationality: 'Indonesian',
      addressOrigin: 'Jl. Example No. 123, Jakarta',
      countryOrigin: 'Indonesia',
      registrationId: 5,
      createdAt: new Date('2025-10-15'),
      updatedAt: new Date('2025-10-18'),
    };

    mockPersonalDataRepository.findPersonalDataById.mockResolvedValue(mockPersonalData);
    mockPersonalDataMapper.toDetailDTO.mockReturnValue(mockDTO);

    const result = await adminPersonalDataService.getPersonalDataById(1);

    expect(mockPersonalDataRepository.findPersonalDataById).toHaveBeenCalledWith(1);
    expect(mockPersonalDataMapper.toDetailDTO).toHaveBeenCalledWith(mockPersonalData);
    expect(result).toEqual(mockDTO);
  });

  it('should throw 404 error when personal data not found', async () => {
    mockPersonalDataRepository.findPersonalDataById.mockResolvedValue(null);

    await expect(adminPersonalDataService.getPersonalDataById(999)).rejects.toThrow(
      'Personal data not found'
    );

    const error = await adminPersonalDataService
      .getPersonalDataById(999)
      .catch((e) => e);

    expect(error.statusCode).toBe(404);
  });

  it('should call repository with correct ID parameter', async () => {
    const testId = 42;
    mockPersonalDataRepository.findPersonalDataById.mockResolvedValue(null);

    await adminPersonalDataService.getPersonalDataById(testId).catch(() => {});

    expect(mockPersonalDataRepository.findPersonalDataById).toHaveBeenCalledWith(testId);
  });

  it('should map the repository result through DTO mapper', async () => {
    const mockPersonalData = {
      id: 2,
      nik: '9876543210987654',
      fullName: 'Jane Smith',
      lastDiplomaName: 'Bachelor Degree',
      birthPlace: 'Bandung',
      dateOfBirth: new Date('1999-05-20'),
      gender: 'female',
      motherName: 'Mary Smith',
      nationality: 'Indonesian',
      addressOrigin: 'Jl. Test No. 456, Bandung',
      countryOrigin: 'Indonesia',
      registrationId: 10,
      createdAt: new Date('2025-10-10'),
      updatedAt: new Date('2025-10-12'),
    };

    const mockDTO = {
      id: 2,
      nik: '9876543210987654',
      fullName: 'Jane Smith',
      lastDiplomaName: 'Bachelor Degree',
      birthPlace: 'Bandung',
      dateOfBirth: new Date('1999-05-20'),
      gender: 'female',
      motherName: 'Mary Smith',
      nationality: 'Indonesian',
      addressOrigin: 'Jl. Test No. 456, Bandung',
      countryOrigin: 'Indonesia',
      registrationId: 10,
      createdAt: new Date('2025-10-10'),
      updatedAt: new Date('2025-10-12'),
    };

    mockPersonalDataRepository.findPersonalDataById.mockResolvedValue(mockPersonalData);
    mockPersonalDataMapper.toDetailDTO.mockReturnValue(mockDTO);

    const result = await adminPersonalDataService.getPersonalDataById(2);

    expect(mockPersonalDataMapper.toDetailDTO).toHaveBeenCalledWith(mockPersonalData);
    expect(result).toEqual(mockDTO);
  });
});


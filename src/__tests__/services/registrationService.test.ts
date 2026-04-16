// ============================================================
// Tests: services/registrationService.ts  (mocked dependencies)
// ============================================================
import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('../../repositories/registrationRepository.js', () => ({
  default: {
    findRegistrations: vi.fn(),
    countRegistrations: vi.fn(),
    findRegistrationById: vi.fn(),
  },
}));

vi.mock('../../dto/registrationMapper.js', () => ({
  default: {
    toListResponse: vi.fn(),
    toDetailDTO: vi.fn(),
  },
}));

import registrationService from '../../services/registrationService.js';
import registrationRepository from '../../repositories/registrationRepository.js';
import registrationMapper from '../../dto/registrationMapper.js';

const mockRepo = registrationRepository as any;
const mockMapper = registrationMapper as any;

describe('RegistrationService.getStudentRegistrations', () => {
  beforeEach(() => { vi.clearAllMocks(); });

  it('should return list response from mapper', async () => {
    const mockRegs = [{ id: 1, registrationData: [{ fullName: 'Alice' }] }];
    mockRepo.findRegistrations.mockResolvedValue(mockRegs);
    mockRepo.countRegistrations.mockResolvedValue(1);
    mockMapper.toListResponse.mockReturnValue({ data: [], pagination: {} });

    const result = await registrationService.getStudentRegistrations({
      skip: 0,
      take: 10,
      filters: {},
    });

    expect(mockMapper.toListResponse).toHaveBeenCalled();
    expect(result).toMatchObject({ data: [], pagination: {} });
  });

  it('should pass first registrationData item to mapper (not the array)', async () => {
    const mockRegs = [
      { id: 1, registrationData: [{ fullName: 'Alice' }, { fullName: 'Old data' }] },
    ];
    mockRepo.findRegistrations.mockResolvedValue(mockRegs);
    mockRepo.countRegistrations.mockResolvedValue(1);
    mockMapper.toListResponse.mockReturnValue({ data: [], pagination: {} });

    await registrationService.getStudentRegistrations({ skip: 0, take: 10, filters: {} });

    // The mapper should receive registrationData as a single object (first element)
    const calledWith = mockMapper.toListResponse.mock.calls[0][0];
    expect(calledWith[0].registrationData).toEqual({ fullName: 'Alice' });
  });
});

describe('RegistrationService.getStudentRegistrationById', () => {
  beforeEach(() => { vi.clearAllMocks(); });

  it('should throw 404 when registration not found', async () => {
    mockRepo.findRegistrationById.mockResolvedValue(null);
    await expect(
      registrationService.getStudentRegistrationById(99),
    ).rejects.toMatchObject({ statusCode: 404 });
  });

  it('should throw 404 when registrationData is missing', async () => {
    mockRepo.findRegistrationById.mockResolvedValue({ id: 1, registrationData: null });
    await expect(
      registrationService.getStudentRegistrationById(1),
    ).rejects.toMatchObject({ statusCode: 404 });
  });

  it('should return detail DTO from mapper', async () => {
    mockRepo.findRegistrationById.mockResolvedValue({
      id: 1,
      registrationData: { fullName: 'Alice' },
    });
    mockMapper.toDetailDTO.mockReturnValue({ id: 1, fullName: 'Alice' });

    const result = await registrationService.getStudentRegistrationById(1);

    expect(result).toMatchObject({ id: 1, fullName: 'Alice' });
    expect(mockMapper.toDetailDTO).toHaveBeenCalled();
  });
});

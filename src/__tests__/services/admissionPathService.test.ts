// ============================================================
// Tests: services/admissionPathService.ts  (mocked repositories)
// ============================================================
import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('../../repositories/admissionPathRepository.js', () => ({
  default: {
    findActiveAdmissionPaths: vi.fn(),
    findAdmissionPathById: vi.fn(),
    findUserAdmissionHistory: vi.fn(),
    createUserAdmissionHistory: vi.fn(),
    findAllAdmissionPaths: vi.fn(),
  },
}));

vi.mock('../../repositories/registrationRepository.js', () => ({
  default: {
    findRegistrationByUserId: vi.fn(),
  },
}));

vi.mock('../../utils/prisma.js', () => ({
  default: {
    registration: {
      create: vi.fn(),
    },
  },
}));

import admissionPathService from '../../services/admissionPathService.js';
import admissionPathRepository from '../../repositories/admissionPathRepository.js';
import registrationRepository from '../../repositories/registrationRepository.js';
import prisma from '../../utils/prisma.js';

const mockPathRepo = admissionPathRepository as any;
const mockRegRepo = registrationRepository as any;
const mockPrisma = prisma as any;

const mockActivePath = {
  id: 1,
  name: 'Jalur Reguler',
  description: 'Regular path',
  status: 'ACTIVE',
  startDate: new Date('2025-01-01'),
  endDate: new Date('2029-12-31'),
};

describe('AdmissionPathService.getActiveAdmissionPaths', () => {
  beforeEach(() => { vi.clearAllMocks(); });

  it('should return active paths', async () => {
    mockPathRepo.findActiveAdmissionPaths.mockResolvedValue([mockActivePath]);
    const result = await admissionPathService.getActiveAdmissionPaths();
    expect(result).toHaveLength(1);
    expect(result[0].name).toBe('Jalur Reguler');
  });
});

describe('AdmissionPathService.selectAdmissionPath', () => {
  beforeEach(() => { vi.clearAllMocks(); });

  it('should throw 404 when admission path not found', async () => {
    mockPathRepo.findAdmissionPathById.mockResolvedValue(null);
    await expect(
      admissionPathService.selectAdmissionPath(1, 99),
    ).rejects.toMatchObject({ statusCode: 404 });
  });

  it('should throw 400 when admission path is not active', async () => {
    mockPathRepo.findAdmissionPathById.mockResolvedValue({ ...mockActivePath, status: 'INACTIVE' });
    await expect(
      admissionPathService.selectAdmissionPath(1, 1),
    ).rejects.toMatchObject({ statusCode: 400 });
  });

  it('should throw 400 when user already has admission history', async () => {
    mockPathRepo.findAdmissionPathById.mockResolvedValue(mockActivePath);
    mockPathRepo.findUserAdmissionHistory.mockResolvedValue({ id: 1, userId: 1 });
    await expect(
      admissionPathService.selectAdmissionPath(1, 1),
    ).rejects.toMatchObject({ statusCode: 400 });
  });

  it('should select admission path and return result', async () => {
    mockPathRepo.findAdmissionPathById.mockResolvedValue(mockActivePath);
    mockPathRepo.findUserAdmissionHistory.mockResolvedValue(null);
    mockRegRepo.findRegistrationByUserId.mockResolvedValue({ id: 10, userId: 1 });
    mockPathRepo.createUserAdmissionHistory.mockResolvedValue({
      admissionPath: { id: 1, name: 'Jalur Reguler' },
      registrationId: 10,
    });

    const result = await admissionPathService.selectAdmissionPath(1, 1);

    expect(result.message).toBe('Admission path selected');
    expect(result.admissionPathId).toBe(1);
    expect(result.registrationId).toBe(10);
  });

  it('should create registration when none exists', async () => {
    mockPathRepo.findAdmissionPathById.mockResolvedValue(mockActivePath);
    mockPathRepo.findUserAdmissionHistory.mockResolvedValue(null);
    mockRegRepo.findRegistrationByUserId.mockResolvedValue(null);
    mockPrisma.registration.create.mockResolvedValue({ id: 99, userId: 1 });
    mockPathRepo.createUserAdmissionHistory.mockResolvedValue({
      admissionPath: { id: 1, name: 'Jalur Reguler' },
      registrationId: 99,
    });

    const result = await admissionPathService.selectAdmissionPath(1, 1);
    expect(result.registrationId).toBe(99);
    expect(mockPrisma.registration.create).toHaveBeenCalled();
  });
});

describe('AdmissionPathService.getSelectedAdmissionPath', () => {
  beforeEach(() => { vi.clearAllMocks(); });

  it('should throw 404 when no history exists', async () => {
    mockPathRepo.findUserAdmissionHistory.mockResolvedValue(null);
    await expect(
      admissionPathService.getSelectedAdmissionPath(1),
    ).rejects.toMatchObject({ statusCode: 404 });
  });

  it('should return path details when history exists', async () => {
    mockPathRepo.findUserAdmissionHistory.mockResolvedValue({
      admissionPath: { id: 1, name: 'Jalur Reguler', description: 'Regular' },
    });
    const result = await admissionPathService.getSelectedAdmissionPath(1);
    expect(result.admissionPathId).toBe(1);
    expect(result.name).toBe('Jalur Reguler');
  });
});

describe('AdmissionPathService.getAllAdmissionPaths', () => {
  beforeEach(() => { vi.clearAllMocks(); });

  it('should return paginated paths', async () => {
    mockPathRepo.findAllAdmissionPaths.mockResolvedValue({
      paths: [mockActivePath],
      total: 1,
    });
    const result = await admissionPathService.getAllAdmissionPaths(0, 10);
    expect(result.data).toHaveLength(1);
    expect(result.pagination).toMatchObject({ skip: 0, take: 10, total: 1 });
  });
});

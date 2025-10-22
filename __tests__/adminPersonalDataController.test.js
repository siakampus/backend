import { describe, it, expect, beforeEach, jest } from '@jest/globals';

const mockAdminPersonalDataService = {
  getPersonalDataById: jest.fn(),
};

const mockAsyncHandler = (fn) => async (req, res, next) => {
  try {
    await fn(req, res, next);
  } catch (error) {
    next(error);
  }
};

await jest.unstable_mockModule('../src/services/adminPersonalDataService.js', () => ({
  default: mockAdminPersonalDataService,
}));

await jest.unstable_mockModule('../src/middleware/errorHandler.js', () => ({
  asyncHandler: mockAsyncHandler,
}));

await jest.unstable_mockModule('../src/middleware/auth.js', () => ({
  authenticateJWT: jest.fn(),
}));

await jest.unstable_mockModule('../src/middleware/roleAuth.js', () => ({
  requireAdmin: jest.fn(),
}));

await jest.unstable_mockModule('../src/services/registrationService.js', () => ({
  default: jest.fn(),
}));

await jest.unstable_mockModule('../src/services/validationService.js', () => ({
  default: jest.fn(),
}));

await jest.unstable_mockModule('../src/services/adminFeedbackService.js', () => ({
  default: jest.fn(),
}));

await jest.unstable_mockModule('../src/dto/registrationMapper.js', () => ({
  default: jest.fn(),
}));

await jest.unstable_mockModule('../src/middleware/validation.js', () => ({
  validatePagination: jest.fn(),
  validateRegistrationFilters: jest.fn(),
}));

await jest.unstable_mockModule('../src/controller/adminRegistrationResultController.js', () => {
  const mockRouter = jest.fn();
  mockRouter.use = jest.fn();
  mockRouter.get = jest.fn();
  mockRouter.post = jest.fn();
  mockRouter.patch = jest.fn();
  return { default: mockRouter };
});

await jest.unstable_mockModule('../src/controller/adminLockController.js', () => {
  const mockRouter = jest.fn();
  mockRouter.use = jest.fn();
  mockRouter.get = jest.fn();
  mockRouter.post = jest.fn();
  mockRouter.patch = jest.fn();
  return { default: mockRouter };
});

const { getPersonalDataById } = await import('../src/controller/adminController.js');

describe('AdminController - getPersonalDataById', () => {
  let req, res, next;

  beforeEach(() => {
    jest.clearAllMocks();
    req = {
      params: {},
    };
    res = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn(),
    };
    next = jest.fn();
  });

  it('should return 200 with personal data details when found', async () => {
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

    req.params.id = '1';
    mockAdminPersonalDataService.getPersonalDataById.mockResolvedValue(mockPersonalData);

    await getPersonalDataById(req, res, next);

    expect(mockAdminPersonalDataService.getPersonalDataById).toHaveBeenCalledWith(1);
    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json).toHaveBeenCalledWith(mockPersonalData);
    expect(next).not.toHaveBeenCalled();
  });

  it('should pass error to next when personal data not found', async () => {
    const error = new Error('Personal data not found');
    error.statusCode = 404;

    req.params.id = '999';
    mockAdminPersonalDataService.getPersonalDataById.mockRejectedValue(error);

    await getPersonalDataById(req, res, next);

    expect(mockAdminPersonalDataService.getPersonalDataById).toHaveBeenCalledWith(999);
    expect(next).toHaveBeenCalledWith(error);
    expect(res.status).not.toHaveBeenCalled();
    expect(res.json).not.toHaveBeenCalled();
  });

  it('should pass 400 error to next when ID is invalid (NaN)', async () => {
    req.params.id = 'invalid';

    await getPersonalDataById(req, res, next);

    expect(next).toHaveBeenCalled();
    const error = next.mock.calls[0][0];
    expect(error.message).toBe('Invalid personal data ID');
    expect(error.statusCode).toBe(400);
    expect(mockAdminPersonalDataService.getPersonalDataById).not.toHaveBeenCalled();
  });

  it('should pass 400 error to next when ID is negative', async () => {
    req.params.id = '-5';

    await getPersonalDataById(req, res, next);

    expect(next).toHaveBeenCalled();
    const error = next.mock.calls[0][0];
    expect(error.message).toBe('Invalid personal data ID');
    expect(error.statusCode).toBe(400);
    expect(mockAdminPersonalDataService.getPersonalDataById).not.toHaveBeenCalled();
  });

  it('should pass 400 error to next when ID is zero', async () => {
    req.params.id = '0';

    await getPersonalDataById(req, res, next);

    expect(next).toHaveBeenCalled();
    const error = next.mock.calls[0][0];
    expect(error.message).toBe('Invalid personal data ID');
    expect(error.statusCode).toBe(400);
    expect(mockAdminPersonalDataService.getPersonalDataById).not.toHaveBeenCalled();
  });

  it('should convert string ID to integer when calling service', async () => {
    const mockPersonalData = {
      id: 42,
      nik: '1234567890123456',
      fullName: 'Test User',
      lastDiplomaName: 'Diploma',
      birthPlace: 'Test City',
      dateOfBirth: new Date('2000-01-01'),
      gender: 'male',
      motherName: 'Test Mother',
      nationality: 'Indonesian',
      addressOrigin: 'Test Address',
      countryOrigin: 'Indonesia',
      registrationId: 10,
      createdAt: new Date('2025-10-15'),
      updatedAt: new Date('2025-10-18'),
    };

    req.params.id = '42';
    mockAdminPersonalDataService.getPersonalDataById.mockResolvedValue(mockPersonalData);

    await getPersonalDataById(req, res, next);

    expect(mockAdminPersonalDataService.getPersonalDataById).toHaveBeenCalledWith(42);
    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json).toHaveBeenCalledWith(mockPersonalData);
  });
});


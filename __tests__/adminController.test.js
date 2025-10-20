import { describe, it, expect, beforeEach, jest } from '@jest/globals';

const mockRegistrationService = {
  getStudentRegistrationById: jest.fn(),
};

const mockValidationService = {
  validateRegistrations: jest.fn(),
};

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

class MockAppError extends Error {
  constructor(message, statusCode) {
    super(message);
    this.statusCode = statusCode;
    this.isOperational = true;
  }
}

await jest.unstable_mockModule('../src/services/registrationService.js', () => ({
  default: mockRegistrationService,
}));

await jest.unstable_mockModule('../src/services/validationService.js', () => ({
  default: mockValidationService,
}));

await jest.unstable_mockModule('../src/services/adminPersonalDataService.js', () => ({
  default: mockAdminPersonalDataService,
}));

await jest.unstable_mockModule('../src/middleware/errorHandler.js', () => ({
  asyncHandler: mockAsyncHandler,
  AppError: MockAppError,
}));

await jest.unstable_mockModule('../src/middleware/auth.js', () => ({
  authenticateJWT: jest.fn(),
}));

await jest.unstable_mockModule('../src/middleware/roleAuth.js', () => ({
  requireAdmin: jest.fn(),
}));

await jest.unstable_mockModule('../src/middleware/validation.js', () => ({
  validatePagination: jest.fn(),
  validateRegistrationFilters: jest.fn(),
}));

const { getStudentRegistrationById } = await import('../src/controller/adminController.js');

describe('AdminController - getStudentRegistrationById', () => {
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

  it('should return 200 with registration details when found', async () => {
    const mockRegistrationData = {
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

    req.params.id = '1';
    mockRegistrationService.getStudentRegistrationById.mockResolvedValue(mockRegistrationData);

    await getStudentRegistrationById(req, res, next);

    expect(mockRegistrationService.getStudentRegistrationById).toHaveBeenCalledWith(1);
    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json).toHaveBeenCalledWith(mockRegistrationData);
    expect(next).not.toHaveBeenCalled();
  });

  it('should pass error to next when registration not found', async () => {
    const error = new Error('Registration not found');
    error.statusCode = 404;

    req.params.id = '999';
    mockRegistrationService.getStudentRegistrationById.mockRejectedValue(error);

    await getStudentRegistrationById(req, res, next);

    expect(mockRegistrationService.getStudentRegistrationById).toHaveBeenCalledWith(999);
    expect(next).toHaveBeenCalledWith(error);
    expect(res.status).not.toHaveBeenCalled();
    expect(res.json).not.toHaveBeenCalled();
  });

  it('should pass 400 error to next when ID is invalid (NaN)', async () => {
    req.params.id = 'invalid';

    await getStudentRegistrationById(req, res, next);

    expect(next).toHaveBeenCalled();
    const error = next.mock.calls[0][0];
    expect(error.message).toBe('Invalid registration ID');
    expect(error.statusCode).toBe(400);
    expect(mockRegistrationService.getStudentRegistrationById).not.toHaveBeenCalled();
  });

  it('should pass 400 error to next when ID is zero', async () => {
    req.params.id = '0';

    await getStudentRegistrationById(req, res, next);

    expect(next).toHaveBeenCalled();
    const error = next.mock.calls[0][0];
    expect(error.message).toBe('Invalid registration ID');
    expect(error.statusCode).toBe(400);
    expect(mockRegistrationService.getStudentRegistrationById).not.toHaveBeenCalled();
  });

  it('should pass 400 error to next when ID is negative', async () => {
    req.params.id = '-5';

    await getStudentRegistrationById(req, res, next);

    expect(next).toHaveBeenCalled();
    const error = next.mock.calls[0][0];
    expect(error.message).toBe('Invalid registration ID');
    expect(error.statusCode).toBe(400);
    expect(mockRegistrationService.getStudentRegistrationById).not.toHaveBeenCalled();
  });

  it('should handle valid ID and call service correctly', async () => {
    const mockData = {
      id: 42,
      fullName: 'Test User',
      status: 'approved',
    };

    req.params.id = '42';
    mockRegistrationService.getStudentRegistrationById.mockResolvedValue(mockData);

    await getStudentRegistrationById(req, res, next);

    expect(mockRegistrationService.getStudentRegistrationById).toHaveBeenCalledWith(42);
    expect(mockRegistrationService.getStudentRegistrationById).toHaveBeenCalledTimes(1);
    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json).toHaveBeenCalledWith(mockData);
  });

  it('should pass service errors to next middleware', async () => {
    const serviceError = new Error('Database connection failed');
    serviceError.statusCode = 500;

    req.params.id = '1';
    mockRegistrationService.getStudentRegistrationById.mockRejectedValue(serviceError);

    await getStudentRegistrationById(req, res, next);

    expect(next).toHaveBeenCalledWith(serviceError);
    expect(res.status).not.toHaveBeenCalled();
    expect(res.json).not.toHaveBeenCalled();
  });
});

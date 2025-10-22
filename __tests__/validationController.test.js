import { describe, it, expect, beforeEach, jest } from '@jest/globals';

const mockValidationService = {
  validateRegistrations: jest.fn(),
};

const mockAsyncHandler = (fn) => async (req, res, next) => {
  try {
    await fn(req, res, next);
  } catch (error) {
    next(error);
  }
};

await jest.unstable_mockModule('../src/services/validationService.js', () => ({
  default: mockValidationService,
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

await jest.unstable_mockModule('../src/services/adminPersonalDataService.js', () => ({
  default: jest.fn(),
}));

await jest.unstable_mockModule('../src/middleware/validation.js', () => ({
  validatePagination: jest.fn(),
  validateRegistrationFilters: jest.fn(),
}));

await jest.unstable_mockModule('../src/services/adminFeedbackService.js', () => ({
  default: jest.fn(),
}));

await jest.unstable_mockModule('../src/dto/registrationMapper.js', () => ({
  default: jest.fn(),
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

const { validateRegistrations } = await import('../src/controller/adminController.js');

describe('AdminController - validateRegistrations', () => {
  let req, res, next;

  beforeEach(() => {
    jest.clearAllMocks();
    req = {
      body: {},
    };
    res = {
      json: jest.fn().mockReturnThis(),
      status: jest.fn().mockReturnThis(),
    };
    next = jest.fn();
  });

  it('should validate a single registration successfully', async () => {
    req.body.ids = 1;

    const mockResult = {
      success: true,
      message: 'Successfully validated 1 registration(s)',
      validated: [{ id: 1, status: 'validated' }],
    };

    mockValidationService.validateRegistrations.mockResolvedValue(mockResult);

    await validateRegistrations(req, res, next);

    expect(mockValidationService.validateRegistrations).toHaveBeenCalledWith(1);
    expect(res.json).toHaveBeenCalledWith(mockResult);
  });

  it('should validate multiple registrations successfully', async () => {
    req.body.ids = [1, 2, 3];

    const mockResult = {
      success: true,
      message: 'Successfully validated 3 registration(s)',
      validated: [
        { id: 1, status: 'validated' },
        { id: 2, status: 'validated' },
        { id: 3, status: 'validated' },
      ],
    };

    mockValidationService.validateRegistrations.mockResolvedValue(mockResult);

    await validateRegistrations(req, res, next);

    expect(mockValidationService.validateRegistrations).toHaveBeenCalledWith([1, 2, 3]);
    expect(res.json).toHaveBeenCalledWith(mockResult);
  });

  it('should return partial success with failed validations', async () => {
    req.body.ids = [1, 2, 3];

    const mockResult = {
      success: true,
      message: 'Successfully validated 2 registration(s)',
      validated: [
        { id: 1, status: 'validated' },
        { id: 2, status: 'validated' },
      ],
      failed: [{ id: 3, reason: 'Registration is not locked' }],
    };

    mockValidationService.validateRegistrations.mockResolvedValue(mockResult);

    await validateRegistrations(req, res, next);

    expect(mockValidationService.validateRegistrations).toHaveBeenCalledWith([1, 2, 3]);
    expect(res.json).toHaveBeenCalledWith(mockResult);
  });

  it('should return 400 when ids field is missing', async () => {
    req.body = {};

    await validateRegistrations(req, res, next);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith({
      error: 'Missing required field: ids',
    });
    expect(mockValidationService.validateRegistrations).not.toHaveBeenCalled();
  });

  it('should handle service errors properly', async () => {
    req.body.ids = [999];

    const error = new Error('No registrations found');
    error.statusCode = 404;

    mockValidationService.validateRegistrations.mockRejectedValue(error);

    const next = jest.fn();

    await validateRegistrations(req, res, next);

    expect(next).toHaveBeenCalledWith(error);
  });

  it('should handle validation failure when no registrations are eligible', async () => {
    req.body.ids = [1, 2];

    const mockResult = {
      success: false,
      message: 'No registrations eligible for validation',
      validated: [],
      failed: [
        { id: 1, reason: 'Registration is not locked' },
        { id: 2, reason: 'Registration already validated' },
      ],
    };

    mockValidationService.validateRegistrations.mockResolvedValue(mockResult);

    await validateRegistrations(req, res, next);

    expect(res.json).toHaveBeenCalledWith(mockResult);
  });
});

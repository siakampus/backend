import { describe, it, expect, beforeEach, jest } from '@jest/globals';

const mockAdminFeedbackService = {
  provideFeedback: jest.fn(),
};

const mockRegistrationMapper = {
  toFeedbackDTO: jest.fn(),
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

await jest.unstable_mockModule('../src/services/adminFeedbackService.js', () => ({
  default: mockAdminFeedbackService,
}));

await jest.unstable_mockModule('../src/dto/registrationMapper.js', () => ({
  default: mockRegistrationMapper,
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

const { provideFeedback } = await import('../src/controller/adminController.js');

describe('AdminController - provideFeedback', () => {
  let req;
  let res;
  let next;

  beforeEach(() => {
    jest.clearAllMocks();

    req = {
      params: { id: '1' },
      body: { feedback: 'Please provide additional documents' },
      user: { email: 'admin@example.com' },
    };

    res = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn(),
    };

    next = jest.fn();
  });

  it('should successfully provide feedback', async () => {
    const mockServiceResult = {
      id: 1,
      feedback: 'Please provide additional documents',
      feedbackBy: 'admin',
    };

    const mockDtoResult = {
      id: 1,
      feedback: 'Please provide additional documents',
      feedbackBy: 'admin',
    };

    mockAdminFeedbackService.provideFeedback.mockResolvedValue(mockServiceResult);
    mockRegistrationMapper.toFeedbackDTO.mockReturnValue(mockDtoResult);

    await provideFeedback(req, res, next);

    expect(mockAdminFeedbackService.provideFeedback).toHaveBeenCalledWith(
      1,
      'Please provide additional documents',
      'admin@example.com'
    );
    expect(mockRegistrationMapper.toFeedbackDTO).toHaveBeenCalledWith(mockServiceResult);
    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json).toHaveBeenCalledWith(mockDtoResult);
  });

  it('should handle invalid registration ID', async () => {
    req.params.id = 'invalid';

    await provideFeedback(req, res, next);

    expect(next).toHaveBeenCalled();
    const error = next.mock.calls[0][0];
    expect(error.message).toBe('Invalid registration ID');
    expect(error.statusCode).toBe(400);
  });

  it('should handle negative registration ID', async () => {
    req.params.id = '-1';

    await provideFeedback(req, res, next);

    expect(next).toHaveBeenCalled();
    const error = next.mock.calls[0][0];
    expect(error.message).toBe('Invalid registration ID');
    expect(error.statusCode).toBe(400);
  });

  it('should handle zero registration ID', async () => {
    req.params.id = '0';

    await provideFeedback(req, res, next);

    expect(next).toHaveBeenCalled();
    const error = next.mock.calls[0][0];
    expect(error.message).toBe('Invalid registration ID');
    expect(error.statusCode).toBe(400);
  });

  it('should handle missing feedback', async () => {
    req.body.feedback = '';

    await provideFeedback(req, res, next);

    expect(next).toHaveBeenCalled();
    const error = next.mock.calls[0][0];
    expect(error.message).toBe('Feedback is required');
    expect(error.statusCode).toBe(400);
  });

  it('should handle undefined feedback', async () => {
    req.body.feedback = undefined;

    await provideFeedback(req, res, next);

    expect(next).toHaveBeenCalled();
    const error = next.mock.calls[0][0];
    expect(error.message).toBe('Feedback is required');
    expect(error.statusCode).toBe(400);
  });

  it('should handle whitespace-only feedback', async () => {
    req.body.feedback = '   ';

    await provideFeedback(req, res, next);

    expect(next).toHaveBeenCalled();
    const error = next.mock.calls[0][0];
    expect(error.message).toBe('Feedback is required');
    expect(error.statusCode).toBe(400);
  });

  it('should handle non-string feedback', async () => {
    req.body.feedback = 123;

    await provideFeedback(req, res, next);

    expect(next).toHaveBeenCalled();
    const error = next.mock.calls[0][0];
    expect(error.message).toBe('Feedback is required');
    expect(error.statusCode).toBe(400);
  });

  it('should handle service errors', async () => {
    const serviceError = new MockAppError('Registration not found', 404);
    mockAdminFeedbackService.provideFeedback.mockRejectedValue(serviceError);

    await provideFeedback(req, res, next);

    expect(next).toHaveBeenCalledWith(serviceError);
  });

  it('should handle valid feedback with special characters', async () => {
    req.body.feedback = 'Please check "documents" & submit again.';

    const mockServiceResult = {
      id: 1,
      feedback: 'Please check "documents" & submit again.',
      feedbackBy: 'admin',
    };

    const mockDtoResult = {
      id: 1,
      feedback: 'Please check "documents" & submit again.',
      feedbackBy: 'admin',
    };

    mockAdminFeedbackService.provideFeedback.mockResolvedValue(mockServiceResult);
    mockRegistrationMapper.toFeedbackDTO.mockReturnValue(mockDtoResult);

    await provideFeedback(req, res, next);

    expect(mockAdminFeedbackService.provideFeedback).toHaveBeenCalledWith(
      1,
      'Please check "documents" & submit again.',
      'admin@example.com'
    );
    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json).toHaveBeenCalledWith(mockDtoResult);
  });

  it('should pass user email from authenticated request', async () => {
    req.user.email = 'superadmin@company.com';
    req.body.feedback = 'Test feedback';

    const mockServiceResult = {
      id: 1,
      feedback: 'Test feedback',
      feedbackBy: 'superadmin',
    };

    mockAdminFeedbackService.provideFeedback.mockResolvedValue(mockServiceResult);
    mockRegistrationMapper.toFeedbackDTO.mockReturnValue(mockServiceResult);

    await provideFeedback(req, res, next);

    expect(mockAdminFeedbackService.provideFeedback).toHaveBeenCalledWith(
      1,
      'Test feedback',
      'superadmin@company.com'
    );
  });
});


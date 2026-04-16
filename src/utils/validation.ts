import validator from 'validator';

export class ValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ValidationError';
    (this as any).statusCode = 400;
  }
}

export class UnauthorizedError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'UnauthorizedError';
    (this as any).statusCode = 401;
  }
}

export class ConflictError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ConflictError';
    (this as any).statusCode = 409;
  }
}

export const validateEmail = (email: string): boolean => {
  return validator.isEmail(email);
};

export const validatePassword = (password: string): boolean => {
  if (!password || password === '') return false;
  return password.length >= 8;
};

export const validateRequiredField = (value: any, fieldName: string): void => {
  if (!value || (typeof value === 'string' && value.trim() === '')) {
    throw new ValidationError(`${fieldName} is required`);
  }
  if (typeof value === 'number' && Number.isNaN(value)) {
    throw new ValidationError(`${fieldName} is required`);
  }
};

export const validatePasswordMatch = (
  password: string,
  confirmPassword: string,
): void => {
  if (password !== confirmPassword) {
    throw new ValidationError(
      'Password and confirmation password do not match',
    );
  }
};

export const validateToken = (token: string): void => {
  if (!token || typeof token !== 'string') {
    throw new ValidationError('Token must be a valid string');
  }
  if (token.trim() === '') {
    throw new ValidationError('Token cannot be empty');
  }
};

export const validateGuestRegistrationInput = (data: any): void => {
  const { email, token, password, confirmPassword, fullName } = data;

  validateRequiredField(email, 'Email');
  validateRequiredField(password, 'Password');
  validateRequiredField(confirmPassword, 'Confirmation password');
  validateRequiredField(fullName, 'Full name');
  validateToken(token);

  if (!validateEmail(email)) {
    throw new ValidationError('Invalid email format');
  }

  if (!validatePassword(password)) {
    throw new ValidationError('Password must be at least 8 characters long');
  }

  validatePasswordMatch(password, confirmPassword);
};

export const validateRegistrationInput = (data: any): void => {
  const { email, token, password, confirmPassword, fullName } = data;

  validateRequiredField(email, 'Email');
  validateRequiredField(password, 'Password');
  validateRequiredField(confirmPassword, 'Confirmation password');
  validateRequiredField(fullName, 'Full name');
  validateToken(token);

  if (!validateEmail(email)) {
    throw new ValidationError('Invalid email format');
  }

  if (!validatePassword(password)) {
    throw new ValidationError('Password must be at least 8 characters long');
  }

  validatePasswordMatch(password, confirmPassword);
};

import { jest } from '@jest/globals';

// Mock the entire bcrypt module.
// This will be used for all tests.
jest.mock('bcrypt', () => ({
  compare: jest.fn((plain, hash) => {
    // A simple mock implementation that can be spied on
    return Promise.resolve(plain && hash);
  }),
  hash: jest.fn((plain) => {
    // A simple mock implementation
    return Promise.resolve(`hashed_${plain}`);
  }),
}));


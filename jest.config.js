export default {
  testEnvironment: 'node',
  verbose: true,
  maxWorkers: 1,
  resetModules: true,
  collectCoverageFrom: [
    'src/**/*.js',
    '!src/index.js',
    '!**/node_modules/**',
  ],
  testMatch: ['**/__tests__/**/*.test.js'],
  transform: {},
  moduleFileExtensions: ['js', 'json'],
  testTimeout: 30000,
  setupFilesAfterEnv: ['<rootDir>/__tests__/setup.js'],
  moduleNameMapper: {
    '^../src/utils/prisma.js$': '<rootDir>/__tests__/prisma.js',
  },
};

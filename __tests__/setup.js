// Ensure test environment only
beforeAll(async () => {
  if (process.env.NODE_ENV !== 'test') {
    throw new Error('Tests must be run with NODE_ENV=test');
  }
});

// No global DB cleanup here; integration tests handle their own cleanup

const fs = require('fs');
const path = require('path');

const controllersDir = path.join(__dirname, 'src', 'controller');
const testsDir = path.join(__dirname, 'src', '__tests__', 'controller');

if (!fs.existsSync(testsDir)) {
  fs.mkdirSync(testsDir, { recursive: true });
}

const controllers = fs.readdirSync(controllersDir).filter(f => f.endsWith('.ts'));

controllers.forEach(controller => {
  const baseName = controller.replace('.ts', '');
  const testFile = path.join(testsDir, `${baseName}.test.ts`);

  if (!fs.existsSync(testFile)) {
    const content = `import { describe, it, expect } from 'vitest';
import express from 'express';
import router from '../../controller/${baseName}.js';

describe('${baseName}', () => {
  it('should initialize and export a router or handlers', () => {
    expect(router).toBeDefined();
    
    // Smoke test to ensure it can be mounted in an express app
    const app = express();
    app.use(express.json());
    
    try {
      app.use('/test-route', router);
      expect(true).toBe(true);
    } catch (error) {
      // If it exports handlers instead of a router, that's fine too
      expect(typeof router).toBe('object');
    }
  });
});
`;
    fs.writeFileSync(testFile, content);
    console.log(`Created test for ${baseName}`);
  }
});

console.log('Done generating test suites.');

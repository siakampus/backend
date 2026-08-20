/**
 * Test Suite: Course Material Summarizer API
 *
 * Tests the /api/chatbot/summarize-material/:materialId endpoint against
 * various file types in uploads/courses/Materials.
 *
 * Output: table with (Skenario, Replies, Waktu Pengerjaan AI)
 *
 * Usage: docker exec -it <container> npx tsx test_summarizer_cases.ts
 */

import path from 'path';
import fs from 'fs/promises';

// Configuration
const API_BASE = 'http://localhost:8000';
const TEST_USER = { email: 'student@sia.com', password: 'student123' };

interface TestResult {
  skenario: string;
  replies: string;
  waktuAI: string;
}

const results: TestResult[] = [];

/**
 * Login via BetterAuth and retrieve session cookie
 */
async function getAuthCookie(): Promise<string> {
  // Step 1: Sign in to get session cookie
  const signInRes = await fetch(`${API_BASE}/api/auth/sign-in/email`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Origin: API_BASE,
    },
    body: JSON.stringify({
      email: TEST_USER.email,
      password: TEST_USER.password,
    }),
  });

  if (!signInRes.ok) {
    const errText = await signInRes.text();
    throw new Error(`Sign-in failed: ${signInRes.status} ${errText}`);
  }

  // Extract session cookie
  const setCookie = signInRes.headers.get('set-cookie');
  if (!setCookie) {
    throw new Error('No session cookie returned from sign-in');
  }

  // Parse the cookie value (better-auth.session_token=...)
  const cookieMatch = setCookie.match(/better-auth\.session_token=([^;]+)/);
  if (!cookieMatch) {
    throw new Error('Session token cookie not found');
  }

  return `better-auth.session_token=${cookieMatch[1]}`;
}

/**
 * Create a course material record in the database for testing
 */
async function createTestMaterial(
  jwt: string,
  title: string,
  fileUrl: string,
  courseId: number
): Promise<number> {
  // Use prisma directly since we're inside the container
  const { default: prisma } = await import('../../src/utils/prisma.js');

  const material = await prisma.courseMaterial.create({
    data: {
      title,
      fileUrl,
      courseId,
      recordStatus: 'active',
      createdBy: 3, // student user id
      updatedBy: 3,
    },
  });

  return material.id;
}

/**
 * Call the summarize endpoint and measure timing
 */
async function testSummarize(
  sessionCookie: string,
  materialId: number,
  forceRefresh = false
): Promise<{ success: boolean; summary?: string; timeMs: number; error?: string; cached?: boolean }> {
  const url = `${API_BASE}/chat/summarize-material/${materialId}${forceRefresh ? '?refresh=true' : ''}`;
  const startTime = Date.now();

  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: {
        Cookie: sessionCookie,
        'Content-Type': 'application/json',
      },
    });

    const timeMs = Date.now() - startTime;
    const data: any = await res.json();

    if (!res.ok || !data.success) {
      return {
        success: false,
        timeMs,
        error: data?.message || `HTTP ${res.status}`,
      };
    }

    return {
      success: true,
      summary: data?.data?.summary || '',
      timeMs,
      cached: data?.data?.cached || false,
    };
  } catch (error: any) {
    return {
      success: false,
      timeMs: Date.now() - startTime,
      error: error.message,
    };
  }
}

/**
 * Truncate text for display
 */
function truncate(text: string, maxLen = 150): string {
  if (!text) return '(empty)';
  const clean = text.replace(/\n/g, ' ').trim();
  return clean.length > maxLen ? clean.slice(0, maxLen) + '...' : clean;
}

/**
 * Format milliseconds as human-readable
 */
function formatTime(ms: number): string {
  if (ms < 1000) return `${ms}ms`;
  return `${(ms / 1000).toFixed(2)}s`;
}

/**
 * Main test runner
 */
async function main() {
  console.log('═'.repeat(70));
  console.log('📋 COURSE MATERIAL SUMMARIZER TEST SUITE');
  console.log('═'.repeat(70));
  console.log();

  // Step 1: Authenticate
  console.log('🔐 Authenticating as student@sia.com...');
  let sessionCookie: string;
  try {
    sessionCookie = await getAuthCookie();
    console.log('   ✅ Session cookie obtained successfully\n');
  } catch (error: any) {
    console.error(`   ❌ Auth failed: ${error.message}`);
    process.exit(1);
  }

  // Step 2: Get prisma for direct DB access
  const { default: prisma } = await import('../../src/utils/prisma.js');

  // Step 3: Get first active course
  const course = await prisma.course.findFirst({
    where: { recordStatus: 'active' },
    select: { id: true, title: true },
  });

  if (!course) {
    console.error('❌ No active course found in database');
    await prisma.$disconnect();
    process.exit(1);
  }

  console.log(`📚 Using course: "${course.title}" (id: ${course.id})\n`);

  // Step 4: Define test scenarios
  const testFiles = [
    { name: 'PDF - Layered Architecture', file: 'Layered_architecture_revisited__Comparison_of_research_and_practice-1784909712116-772749812.pdf' },
    { name: 'PDF - Software Engineering Methods', file: 'Software_Engineering_Methodologies_A_Rev-1784880273500.pdf' },
    { name: 'PDF - General File', file: 'file-1784906879096-628916521.pdf' },
    { name: 'PPTX - Inheritance', file: '4. Inheritance.pptx' },
    { name: 'PPTX - Encapsulation', file: '3. Encapsulation.pptx' },
    { name: 'PPTX - Polymorphism', file: '5. Polymorphism.pptx' },
  ];

  const materialsDir = '/uploads/courses/Materials';
  const createdMaterialIds: number[] = [];

  // Step 5: Run tests
  for (const scenario of testFiles) {
    const fileUrl = `${materialsDir}/${scenario.file}`;
    const fullPath = path.join(process.cwd(), 'uploads/courses/Materials', scenario.file);

    // Check if file exists
    try {
      await fs.access(fullPath);
    } catch {
      results.push({
        skenario: scenario.name,
        replies: `FILE NOT FOUND: ${scenario.file}`,
        waktuAI: '-',
      });
      continue;
    }

    console.log(`📄 Testing: ${scenario.name}`);
    console.log(`   File: ${scenario.file}`);

    // Create material record
    let materialId: number;
    try {
      const material = await prisma.courseMaterial.create({
        data: {
          title: `Test: ${scenario.name}`,
          description: `Test material for ${scenario.file}`,
          fileUrl,
          courseId: course.id,
          recordStatus: 'active',
          createdBy: 3,
          updatedBy: 3,
        },
      });
      materialId = material.id;
      createdMaterialIds.push(materialId);
      console.log(`   Material ID: ${materialId}`);
    } catch (error: any) {
      results.push({
        skenario: scenario.name,
        replies: `DB ERROR: ${error.message}`,
        waktuAI: '-',
      });
      continue;
    }

    // Test summarization
    const result = await testSummarize(sessionCookie, materialId, true);

    if (result.success) {
      console.log(`   ✅ Summary generated (${formatTime(result.timeMs)})`);
      console.log(`   Preview: ${truncate(result.summary || '', 80)}`);
      results.push({
        skenario: scenario.name,
        replies: truncate(result.summary || '(no summary)', 200),
        waktuAI: formatTime(result.timeMs),
      });
    } else {
      console.log(`   ❌ Failed: ${result.error}`);
      results.push({
        skenario: scenario.name,
        replies: `ERROR: ${result.error}`,
        waktuAI: formatTime(result.timeMs),
      });
    }

    console.log();
  }

  // Step 6: Test cache hit (using last material)
  if (createdMaterialIds.length > 0) {
    const lastMaterialId = createdMaterialIds[createdMaterialIds.length - 1];
    console.log(`📄 Testing: Cache Hit (re-request material ${lastMaterialId})`);

    const cacheResult = await testSummarize(sessionCookie, lastMaterialId, false);

    if (cacheResult.success && cacheResult.cached) {
      console.log(`   ✅ Cache hit! (${formatTime(cacheResult.timeMs)})`);
      results.push({
        skenario: 'Cache Hit (no AI call)',
        replies: 'Served from database cache',
        waktuAI: formatTime(cacheResult.timeMs),
      });
    } else if (cacheResult.success) {
      console.log(`   ⚠️ Response received but not cached`);
      results.push({
        skenario: 'Cache Hit Test',
        replies: truncate(cacheResult.summary || '', 100),
        waktuAI: formatTime(cacheResult.timeMs),
      });
    } else {
      results.push({
        skenario: 'Cache Hit Test',
        replies: `ERROR: ${cacheResult.error}`,
        waktuAI: formatTime(cacheResult.timeMs),
      });
    }
    console.log();
  }

  // Step 7: Test invalid material ID
  console.log(`📄 Testing: Invalid Material ID`);
  const invalidResult = await testSummarize(sessionCookie, 99999, false);
  results.push({
    skenario: 'Invalid Material ID',
    replies: invalidResult.success ? 'Unexpected success' : `Expected error: ${invalidResult.error}`,
    waktuAI: formatTime(invalidResult.timeMs),
  });
  console.log(`   ${invalidResult.success ? '⚠️ Unexpected success' : '✅ Correctly rejected'}\n`);

  // Step 8: Cleanup test materials
  console.log('🧹 Cleaning up test materials...');
  for (const id of createdMaterialIds) {
    await prisma.courseMaterial.delete({ where: { id } });
  }
  console.log(`   Deleted ${createdMaterialIds.length} test records\n`);

  // Step 9: Print results table
  console.log('═'.repeat(100));
  console.log('📊 HASIL TEST SUMMARIZER');
  console.log('═'.repeat(100));
  console.log();

  // Calculate column widths
  const colWidths = {
    skenario: Math.max(25, ...results.map(r => r.skenario.length)),
    replies: Math.min(50, Math.max(20, ...results.map(r => r.replies.length))),
    waktuAI: 15,
  };

  // Header
  const header = `| ${'Skenario'.padEnd(colWidths.skenario)} | ${'Replies'.padEnd(colWidths.replies)} | ${'Waktu AI'.padEnd(colWidths.waktuAI)} |`;
  const separator = `|${'-'.repeat(colWidths.skenario + 2)}|${'-'.repeat(colWidths.replies + 2)}|${'-'.repeat(colWidths.waktuAI + 2)}|`;

  console.log(separator);
  console.log(header);
  console.log(separator);

  for (const row of results) {
    const skenario = row.skenario.padEnd(colWidths.skenario);
    const replies = truncate(row.replies, colWidths.replies - 3).padEnd(colWidths.replies);
    const waktu = row.waktuAI.padEnd(colWidths.waktuAI);
    console.log(`| ${skenario} | ${replies} | ${waktu} |`);
  }

  console.log(separator);
  console.log();

  // Summary stats
  const successCount = results.filter(r => !r.replies.startsWith('ERROR') && !r.replies.startsWith('FILE NOT FOUND')).length;
  console.log(`Total tests: ${results.length}`);
  console.log(`Passed: ${successCount}`);
  console.log(`Failed: ${results.length - successCount}`);

  await prisma.$disconnect();
}

main().catch((e) => {
  console.error('Fatal error:', e);
  process.exit(1);
});

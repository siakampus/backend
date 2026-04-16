/**
 * Utility script to create Student table records for existing users with student role
 * This is useful for migrating existing data where users have student role but no Student table record
 */
import { PrismaClient } from '../../generated/prisma/index.js';
const prisma = new PrismaClient();
async function migrateStudentRecords() {
    try {
        console.log('Starting migration of student records...');
        // Find all users with student role who don't have a Student record
        const studentsWithoutRecord = await prisma.user.findMany({
            where: {
                role: 'student',
                recordStatus: 'active',
            },
            select: {
                id: true,
                email: true,
                createdAt: true,
            },
        });
        console.log(`Found ${studentsWithoutRecord.length} users with student role`);
        let createdCount = 0;
        let skippedCount = 0;
        for (const user of studentsWithoutRecord) {
            try {
                // Check if Student record already exists for this user
                const existingStudent = await prisma.student.findFirst({
                    where: {
                        OR: [{ createdBy: user.id }, { studentDataId: user.id.toString() }],
                    },
                });
                if (existingStudent) {
                    console.log(`Skipping user ${user.id} (${user.email}) - Student record already exists`);
                    skippedCount++;
                    continue;
                }
                // Create Student record
                const studentRecord = await prisma.student.create({
                    data: {
                        studentDate: Math.floor(user.createdAt.getTime() / 1000), // Use user creation date as student date
                        studentDataId: user.id.toString(),
                        createdBy: user.id,
                        updatedBy: user.id,
                        recordStatus: 'active',
                    },
                });
                console.log(`✓ Created Student record for user ${user.id} (${user.email})`);
                createdCount++;
            }
            catch (error) {
                console.error(`✗ Error creating Student record for user ${user.id} (${user.email}):`, error.message);
            }
        }
        console.log('\n=== Migration Summary ===');
        console.log(`Total student users found: ${studentsWithoutRecord.length}`);
        console.log(`Student records created: ${createdCount}`);
        console.log(`Student records skipped: ${skippedCount}`);
        console.log('Migration completed successfully!');
    }
    catch (error) {
        console.error('Migration failed:', error);
        throw error;
    }
    finally {
        await prisma.$disconnect();
    }
}
// Function to verify migration results
async function verifyMigration() {
    try {
        console.log('\n=== Verification ===');
        // Count users with student role
        const studentUsers = await prisma.user.count({
            where: {
                role: 'student',
                recordStatus: 'active',
            },
        });
        // Count Student table records
        const studentRecords = await prisma.student.count({
            where: {
                recordStatus: 'active',
            },
        });
        console.log(`Active student users: ${studentUsers}`);
        console.log(`Active Student records: ${studentRecords}`);
        if (studentUsers === studentRecords) {
            console.log('✓ Verification passed: All student users have corresponding Student records');
        }
        else {
            console.log(`⚠ Verification warning: Mismatch between student users (${studentUsers}) and Student records (${studentRecords})`);
        }
        // Find users with student role but no Student record
        const usersWithoutStudentRecord = await prisma.user.findMany({
            where: {
                role: 'student',
                recordStatus: 'active',
            },
            select: {
                id: true,
                email: true,
            },
        });
        const missingRecords = [];
        for (const user of usersWithoutStudentRecord) {
            const studentRecord = await prisma.student.findFirst({
                where: {
                    OR: [{ createdBy: user.id }, { studentDataId: user.id.toString() }],
                },
            });
            if (!studentRecord) {
                missingRecords.push(user);
            }
        }
        if (missingRecords.length > 0) {
            console.log(`⚠ Found ${missingRecords.length} student users without Student records:`);
            missingRecords.forEach((user) => {
                console.log(`  - User ${user.id}: ${user.email}`);
            });
        }
        else {
            console.log('✓ All student users have corresponding Student records');
        }
    }
    catch (error) {
        console.error('Verification failed:', error);
        throw error;
    }
    finally {
        await prisma.$disconnect();
    }
}
// Export functions for use in other scripts
export { migrateStudentRecords, verifyMigration };
// Run migration if this script is executed directly
if (import.meta.url === `file://${process.argv[1]}`) {
    console.log('Running Student Records Migration...\n');
    migrateStudentRecords()
        .then(() => {
        return verifyMigration();
    })
        .then(() => {
        console.log('\nMigration and verification completed successfully!');
        process.exit(0);
    })
        .catch((error) => {
        console.error('\nMigration failed:', error);
        process.exit(1);
    });
}

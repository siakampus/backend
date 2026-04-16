/**
 * Utility script to create Student table records for existing users with student role
 * This is useful for migrating existing data where users have student role but no Student table record
 */
declare function migrateStudentRecords(): Promise<void>;
declare function verifyMigration(): Promise<void>;
export { migrateStudentRecords, verifyMigration };
//# sourceMappingURL=migrateStudentRecords.d.ts.map
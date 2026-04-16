import prisma from './prisma.js';

const REGISTRATION_DATA_FIELDS = new Set([
  'fullName',
  'nik',
  'birthPlace',
  'dateOfBirth',
  'gender',
  'motherName',
  'fatherName',
  'guardianName',
  'religion',
  'citizenship',
  'maritalStatus',
  'nationality',
  'academicTitle',
  'lastDiplomaName',
  'phoneNumber',
  'email',
  'address',
  'city',
  'province',
  'postalCode',
  'country',
  'emergencyContactName',
  'emergencyContactPhone',
  'whatsappNumber',
  'telegramNumber',
  'telegramUsername',
  'lineNumber',
  'lineId',
  'highSchoolName',
  'highSchoolCity',
  'highSchoolProvince',
  'graduationYear',
  'major',
  'gpa',
  'schoolProvince',
  'schoolCity',
  'schoolName',
  'schoolNameOther',
  'schoolMajor',
  'schoolDuration',
  'classType',
  'schoolYearStart',
  'schoolYearEnd',
  'studentId',
  'faculty',
  'program',
  'semester',
  'academicYear',
  'tuitionFee',
  'scholarshipType',
  'scholarshipAmount',
  'photoFileId',
  'ktpFileId',
  'diplomaFileId',
  'transcriptFileId',
  'certificateFileId',
  'filesSchemaId',
  'utbkNumber',
  'nisn',
  'npsn',
  'isDisabled',
  'disabilityDetail',
  'programChoice1Faculty',
  'programChoice1Major',
  'programChoice2Faculty',
  'programChoice2Major',
  'checkDisclaimer',
  'feedback',
  'feedbackBy',
]);

function validateDynamicFields(
  payload: any,
  allowedFields: Set<string> = REGISTRATION_DATA_FIELDS,
): boolean {
  const invalidFields = Object.keys(payload).filter(
    (key) => !allowedFields.has(key),
  );
  if (invalidFields.length > 0) {
    throw new Error(`Invalid fields: ${invalidFields.join(', ')}`);
  }
  return true;
}

class RegistrationFieldValidator {
  async getValidFieldsForSection(sectionId: number): Promise<Set<string>> {
    const fields = await prisma.registrationFieldConfig.findMany({
      where: { sectionId, isVisible: true },
      select: { fieldName: true },
    });
    return new Set(fields.map((f: any) => f.fieldName));
  }

  async getValidFieldsForSubsection(
    subsectionId: number,
  ): Promise<Set<string>> {
    const fields = await prisma.registrationFieldConfig.findMany({
      where: { subsectionId, isVisible: true },
      select: { fieldName: true },
    });
    return new Set(fields.map((f: any) => f.fieldName));
  }

  validateFieldExists(fieldName: string): void {
    if (!REGISTRATION_DATA_FIELDS.has(fieldName)) {
      throw new Error(`Unknown field: ${fieldName}`);
    }
  }

  async validateFieldsForSection(
    sectionId: number,
    fields: any,
  ): Promise<void> {
    const validFields = await this.getValidFieldsForSection(sectionId);
    const invalidFields = Object.keys(fields).filter(
      (f) => !validFields.has(f),
    );

    if (invalidFields.length > 0) {
      throw new Error(
        `Invalid fields for this section: ${invalidFields.join(', ')}`,
      );
    }

    Object.keys(fields).forEach((f) => this.validateFieldExists(f));
  }

  async validateFieldsForSubsection(
    subsectionId: number,
    fields: any,
  ): Promise<void> {
    const validFields = await this.getValidFieldsForSubsection(subsectionId);
    const invalidFields = Object.keys(fields).filter(
      (f) => !validFields.has(f),
    );

    if (invalidFields.length > 0) {
      throw new Error(
        `Invalid fields for this subsection: ${invalidFields.join(', ')}`,
      );
    }

    Object.keys(fields).forEach((f) => this.validateFieldExists(f));
  }

  async validateRequiredFields(
    sectionId: number,
    subsectionId: number | null,
    payload: any,
  ): Promise<boolean> {
    const where: any = subsectionId
      ? { subsectionId, isRequired: true, isVisible: true }
      : { sectionId, subsectionId: null, isRequired: true, isVisible: true };

    const requiredFields = await prisma.registrationFieldConfig.findMany({
      where,
      select: { fieldName: true, displayLabel: true },
    });

    const missingFields = requiredFields.filter(
      (field: any) =>
        !payload[field.fieldName] &&
        payload[field.fieldName] !== false &&
        payload[field.fieldName] !== 0,
    );

    if (missingFields.length > 0) {
      const fieldLabels = missingFields
        .map((f: any) => f.displayLabel)
        .join(', ');
      throw new Error(`Required fields missing: ${fieldLabels}`);
    }

    return true;
  }
}

const validator = new RegistrationFieldValidator();

export default validator;
export { validateDynamicFields, REGISTRATION_DATA_FIELDS };

import { PrismaClient } from '../../generated/prisma/index.js';
const prisma = new PrismaClient();
export class RegistrationSectionService {
    /**
     * Get all registration sections with their fields and subsections
     */
    async getAllSections() {
        try {
            const sections = await prisma.registrationSection.findMany({
                where: { isVisible: true },
                include: {
                    fields: {
                        where: { isVisible: true },
                        orderBy: { id: 'asc' },
                    },
                    subsections: {
                        where: { isVisible: true },
                        include: {
                            fields: {
                                where: { isVisible: true },
                                orderBy: { id: 'asc' },
                            },
                        },
                        orderBy: { id: 'asc' },
                    },
                },
                orderBy: { id: 'asc' },
            });
            return sections;
        }
        catch (error) {
            console.error('Error fetching registration sections:', error);
            throw new Error('Failed to fetch registration sections');
        }
    }
    /**
     * Get a specific section by ID
     */
    async getSectionById(sectionId) {
        try {
            const section = await prisma.registrationSection.findUnique({
                where: {
                    id: sectionId,
                    isVisible: true,
                },
                include: {
                    fields: {
                        where: { isVisible: true },
                        orderBy: { id: 'asc' },
                    },
                    subsections: {
                        where: { isVisible: true },
                        include: {
                            fields: {
                                where: { isVisible: true },
                                orderBy: { id: 'asc' },
                            },
                        },
                        orderBy: { id: 'asc' },
                    },
                },
            });
            if (!section) {
                throw new Error('Registration section not found');
            }
            return section;
        }
        catch (error) {
            console.error('Error fetching registration section:', error);
            throw new Error('Failed to fetch registration section');
        }
    }
    /**
     * Get a specific subsection by section ID and subsection ID
     */
    async getSubsectionById(sectionId, subsectionId) {
        try {
            const subsection = await prisma.registrationSubsection.findFirst({
                where: {
                    id: subsectionId,
                    sectionId: sectionId,
                    isVisible: true,
                },
                include: {
                    fields: {
                        where: { isVisible: true },
                        orderBy: { id: 'asc' },
                    },
                    section: {
                        select: {
                            id: true,
                            name: true,
                        },
                    },
                },
            });
            if (!subsection) {
                throw new Error('Registration subsection not found');
            }
            return subsection;
        }
        catch (error) {
            console.error('Error fetching registration subsection:', error);
            throw new Error('Failed to fetch registration subsection');
        }
    }
    /**
     * Get section by name
     */
    async getSectionByName(sectionName) {
        try {
            const section = await prisma.registrationSection.findFirst({
                where: {
                    name: sectionName,
                    isVisible: true,
                },
                include: {
                    fields: {
                        where: { isVisible: true },
                        orderBy: { id: 'asc' },
                    },
                    subsections: {
                        where: { isVisible: true },
                        include: {
                            fields: {
                                where: { isVisible: true },
                                orderBy: { id: 'asc' },
                            },
                        },
                        orderBy: { id: 'asc' },
                    },
                },
            });
            return section;
        }
        catch (error) {
            console.error('Error fetching section by name:', error);
            throw error;
        }
    }
    /**
     * Get subsection by section ID and subsection name
     */
    async getSubsectionByName(sectionId, subsectionName) {
        try {
            const subsection = await prisma.registrationSubsection.findFirst({
                where: {
                    sectionId: sectionId,
                    name: subsectionName,
                    isVisible: true,
                },
                include: {
                    fields: {
                        where: { isVisible: true },
                        orderBy: { id: 'asc' },
                    },
                    section: {
                        select: {
                            id: true,
                            name: true,
                        },
                    },
                },
            });
            if (!subsection) {
                throw new Error(`Registration subsection '${subsectionName}' not found in section ${sectionId}`);
            }
            return subsection;
        }
        catch (error) {
            console.error('Error fetching registration subsection by name:', error);
            throw error;
        }
    }
    /**
     * Validate section data based on field requirements
     */
    async validateSectionData(sectionId, fieldsData) {
        const section = await this.getSectionById(sectionId);
        const errors = [];
        const warnings = [];
        // Get all required fields from section and subsections
        const requiredFields = [];
        // Fields directly in section
        section.fields.forEach((field) => {
            if (field.isRequired) {
                requiredFields.push({
                    fieldName: field.fieldName,
                    displayLabel: field.displayLabel,
                    location: 'section',
                });
            }
        });
        // Fields in subsections
        section.subsections.forEach((subsection) => {
            subsection.fields.forEach((field) => {
                if (field.isRequired) {
                    requiredFields.push({
                        fieldName: field.fieldName,
                        displayLabel: field.displayLabel,
                        location: `subsection: ${subsection.name}`,
                    });
                }
            });
        });
        // Check for missing required fields
        requiredFields.forEach((field) => {
            const value = fieldsData[field.fieldName];
            if (!value || (typeof value === 'string' && value.trim() === '')) {
                errors.push({
                    field: field.fieldName,
                    message: `${field.displayLabel} is required`,
                    location: field.location,
                });
            }
        });
        // Field-specific validations
        if (fieldsData.email && !this.isValidEmail(fieldsData.email)) {
            errors.push({
                field: 'email',
                message: 'Invalid email format',
            });
        }
        if (fieldsData.phoneNumber &&
            !this.isValidPhoneNumber(fieldsData.phoneNumber)) {
            warnings.push({
                field: 'phoneNumber',
                message: 'Phone number format may be invalid',
            });
        }
        if (fieldsData.nik && !this.isValidNIK(fieldsData.nik)) {
            errors.push({
                field: 'nik',
                message: 'NIK must be 16 digits',
            });
        }
        return {
            isValid: errors.length === 0,
            errors,
            warnings,
        };
    }
    /**
     * Save registration data for a specific subsection
     */
    async saveSubsectionData(userId, sectionId, subsectionId, fieldsData) {
        try {
            // Get subsection configuration
            const subsection = await this.getSubsectionById(sectionId, subsectionId);
            // Validate fields against subsection configuration
            const validation = this.validateSubsectionData(subsection, fieldsData);
            if (!validation.isValid) {
                throw new Error(`Validation failed: ${validation.errors.join(', ')}`);
            }
            // Get or create registration data record
            let registrationData = await prisma.registrationData.findFirst({
                where: { userId: userId },
            });
            if (!registrationData) {
                const createData = {
                    userId: userId,
                    fullName: fieldsData.fullName || 'N/A',
                };
                // Only add fields that have values (not null, undefined, or empty string)
                if (fieldsData.email && fieldsData.email.trim())
                    createData.email = fieldsData.email;
                if (fieldsData.phoneNumber && fieldsData.phoneNumber.trim())
                    createData.phoneNumber = fieldsData.phoneNumber;
                if (fieldsData.address && fieldsData.address.trim())
                    createData.address = fieldsData.address;
                if (fieldsData.city && fieldsData.city.trim())
                    createData.city = fieldsData.city;
                if (fieldsData.province && fieldsData.province.trim())
                    createData.province = fieldsData.province;
                if (fieldsData.postalCode && fieldsData.postalCode.trim())
                    createData.postalCode = fieldsData.postalCode;
                if (fieldsData.nik && fieldsData.nik.trim())
                    createData.nik = fieldsData.nik;
                if (fieldsData.birthPlace && fieldsData.birthPlace.trim())
                    createData.birthPlace = fieldsData.birthPlace;
                if (fieldsData.dateOfBirth && fieldsData.dateOfBirth.trim()) {
                    createData.dateOfBirth = new Date(fieldsData.dateOfBirth);
                }
                if (fieldsData.gender && fieldsData.gender.trim())
                    createData.gender = fieldsData.gender;
                if (fieldsData.motherName && fieldsData.motherName.trim())
                    createData.motherName = fieldsData.motherName;
                if (fieldsData.fatherName && fieldsData.fatherName.trim())
                    createData.fatherName = fieldsData.fatherName;
                console.log('Creating registration data with:', createData);
                registrationData = await prisma.registrationData.create({
                    data: createData,
                });
            }
            else {
                // Update existing record with new data
                const updateData = {};
                for (const field of subsection.fields) {
                    if (fieldsData[field.fieldName] !== undefined &&
                        fieldsData[field.fieldName] !== null &&
                        fieldsData[field.fieldName].toString().trim() !== '') {
                        if (field.fieldName === 'dateOfBirth') {
                            updateData[field.fieldName] = new Date(fieldsData[field.fieldName]);
                        }
                        else {
                            updateData[field.fieldName] = fieldsData[field.fieldName];
                        }
                    }
                }
                if (Object.keys(updateData).length > 0) {
                    registrationData = await prisma.registrationData.update({
                        where: { id: registrationData.id },
                        data: updateData,
                    });
                }
            }
            return {
                success: true,
                data: registrationData,
                validation: validation,
                subsection: {
                    id: subsection.id,
                    name: subsection.name,
                    sectionName: subsection.section.name,
                },
            };
        }
        catch (error) {
            console.error('Error saving subsection data:', error);
            throw error;
        }
    }
    /**
     * Save registration data for a specific subsection by ID
     */
    async saveSubsectionDataById(userId, sectionId, subsectionId, fieldsData) {
        try {
            // Get subsection configuration by ID
            const subsection = await this.getSubsectionById(sectionId, subsectionId);
            // Validate fields against subsection configuration
            const validation = this.validateSubsectionData(subsection, fieldsData);
            if (!validation.isValid) {
                throw new Error(`Validation failed: ${validation.errors.join(', ')}`);
            }
            // Get or create registration data record
            let registrationData = await prisma.registrationData.findFirst({
                where: { userId: userId },
            });
            if (!registrationData) {
                const createData = {
                    userId: userId,
                    fullName: fieldsData.fullName || 'N/A',
                };
                // Map and add all fields that have values
                this.addFieldsToCreateData(createData, fieldsData, subsection.fields);
                console.log('Creating registration data with:', createData);
                registrationData = await prisma.registrationData.create({
                    data: createData,
                });
            }
            else {
                // Update existing record with new data
                const updateData = {};
                this.addFieldsToUpdateData(updateData, fieldsData, subsection.fields);
                if (Object.keys(updateData).length > 0) {
                    registrationData = await prisma.registrationData.update({
                        where: { id: registrationData.id },
                        data: updateData,
                    });
                }
            }
            return {
                success: true,
                data: registrationData,
                validation: validation,
                subsection: {
                    id: subsection.id,
                    name: subsection.name,
                    sectionName: subsection.section.name,
                },
            };
        }
        catch (error) {
            console.error('Error saving subsection data by ID:', error);
            throw error;
        }
    }
    /**
     * Save registration data for a specific subsection by name
     */
    async saveSubsectionDataByName(userId, sectionId, subsectionName, fieldsData) {
        try {
            // Get subsection configuration by name
            const subsection = await this.getSubsectionByName(sectionId, subsectionName);
            // Validate fields against subsection configuration
            const validation = this.validateSubsectionData(subsection, fieldsData);
            if (!validation.isValid) {
                throw new Error(`Validation failed: ${validation.errors.join(', ')}`);
            }
            // Get or create registration data record
            let registrationData = await prisma.registrationData.findFirst({
                where: { userId: userId },
            });
            if (!registrationData) {
                const createData = {
                    userId: userId,
                    fullName: fieldsData.fullName || 'N/A',
                };
                // Map and add all fields that have values
                this.addFieldsToCreateData(createData, fieldsData, subsection.fields);
                console.log('Creating registration data with:', createData);
                registrationData = await prisma.registrationData.create({
                    data: createData,
                });
            }
            else {
                // Update existing record with new data
                const updateData = {};
                this.addFieldsToUpdateData(updateData, fieldsData, subsection.fields);
                if (Object.keys(updateData).length > 0) {
                    registrationData = await prisma.registrationData.update({
                        where: { id: registrationData.id },
                        data: updateData,
                    });
                }
            }
            return {
                success: true,
                data: registrationData,
                validation: validation,
                subsection: {
                    id: subsection.id,
                    name: subsection.name,
                    sectionName: subsection.section.name,
                },
            };
        }
        catch (error) {
            console.error('Error saving subsection data by name:', error);
            throw error;
        }
    }
    /**
     * Validate data against subsection field requirements
     */
    validateSubsectionData(subsection, fieldsData) {
        const errors = [];
        const warnings = [];
        for (const field of subsection.fields) {
            const value = fieldsData[field.fieldName];
            // Check required fields
            if (field.isRequired && (!value || value.toString().trim() === '')) {
                errors.push(`${field.displayLabel} is required`);
                continue;
            }
            // Field-specific validation
            if (value) {
                switch (field.fieldName) {
                    case 'email':
                        if (!this.isValidEmail(value)) {
                            errors.push(`${field.displayLabel} must be a valid email address`);
                        }
                        break;
                    case 'phoneNumber':
                        if (!this.isValidPhoneNumber(value)) {
                            errors.push(`${field.displayLabel} must be a valid phone number`);
                        }
                        break;
                    case 'nik':
                        if (!this.isValidNIK(value)) {
                            errors.push(`${field.displayLabel} must be a valid 16-digit NIK`);
                        }
                        break;
                }
            }
        }
        return {
            isValid: errors.length === 0,
            errors,
            warnings,
            fieldCount: subsection.fields.length,
            requiredFieldCount: subsection.fields.filter((f) => f.isRequired).length,
        };
    }
    /**
     * Save registration data for a specific section
     */
    async saveRegistrationData(userId, sectionId, fieldsData) {
        try {
            // Get section configuration
            const section = await this.getSectionById(sectionId);
            // Validate fields against section configuration
            const validation = await this.validateSectionData(sectionId, fieldsData);
            if (!validation.isValid) {
                throw new Error(`Validation failed: ${validation.errors.map((e) => e.message).join(', ')}`);
            }
            // Get or create registration data record
            let registrationData = await prisma.registrationData.findFirst({
                where: { userId: userId },
            });
            if (!registrationData) {
                const createData = {
                    userId: userId,
                    fullName: fieldsData.fullName || 'N/A',
                };
                // Only add fields that have values (not null, undefined, or empty string)
                if (fieldsData.email && fieldsData.email.trim())
                    createData.email = fieldsData.email;
                if (fieldsData.phoneNumber && fieldsData.phoneNumber.trim())
                    createData.phoneNumber = fieldsData.phoneNumber;
                if (fieldsData.address && fieldsData.address.trim())
                    createData.address = fieldsData.address;
                if (fieldsData.city && fieldsData.city.trim())
                    createData.city = fieldsData.city;
                if (fieldsData.province && fieldsData.province.trim())
                    createData.province = fieldsData.province;
                if (fieldsData.postalCode && fieldsData.postalCode.trim())
                    createData.postalCode = fieldsData.postalCode;
                if (fieldsData.nik && fieldsData.nik.trim())
                    createData.nik = fieldsData.nik;
                if (fieldsData.birthPlace && fieldsData.birthPlace.trim())
                    createData.birthPlace = fieldsData.birthPlace;
                if (fieldsData.dateOfBirth && fieldsData.dateOfBirth.trim()) {
                    createData.dateOfBirth = new Date(fieldsData.dateOfBirth);
                }
                if (fieldsData.gender && fieldsData.gender.trim())
                    createData.gender = fieldsData.gender;
                if (fieldsData.motherName && fieldsData.motherName.trim())
                    createData.motherName = fieldsData.motherName;
                if (fieldsData.fatherName && fieldsData.fatherName.trim())
                    createData.fatherName = fieldsData.fatherName;
                // Program selection fields
                if (fieldsData.programChoice1Faculty &&
                    fieldsData.programChoice1Faculty.trim())
                    createData.programChoice1Faculty = fieldsData.programChoice1Faculty;
                if (fieldsData.programChoice1Major &&
                    fieldsData.programChoice1Major.trim())
                    createData.programChoice1Major = fieldsData.programChoice1Major;
                if (fieldsData.programChoice2Faculty &&
                    fieldsData.programChoice2Faculty.trim())
                    createData.programChoice2Faculty = fieldsData.programChoice2Faculty;
                if (fieldsData.programChoice2Major &&
                    fieldsData.programChoice2Major.trim())
                    createData.programChoice2Major = fieldsData.programChoice2Major;
                // Document fields
                if (fieldsData.ktpFileId)
                    createData.ktpFileId = fieldsData.ktpFileId;
                if (fieldsData.photoFileId)
                    createData.photoFileId = fieldsData.photoFileId;
                if (fieldsData.diplomaFileId)
                    createData.diplomaFileId = fieldsData.diplomaFileId;
                if (fieldsData.transcriptFileId)
                    createData.transcriptFileId = fieldsData.transcriptFileId;
                if (fieldsData.certificateFileId)
                    createData.certificateFileId = fieldsData.certificateFileId;
                console.log('Creating registration data with:', createData);
                registrationData = await prisma.registrationData.create({
                    data: createData,
                });
            }
            else {
                // Update existing record with new data
                const updateData = {};
                for (const field of section.fields) {
                    if (fieldsData[field.fieldName] !== undefined &&
                        fieldsData[field.fieldName] !== null &&
                        fieldsData[field.fieldName].toString().trim() !== '') {
                        if (field.fieldName === 'dateOfBirth') {
                            updateData[field.fieldName] = new Date(fieldsData[field.fieldName]);
                        }
                        else {
                            updateData[field.fieldName] = fieldsData[field.fieldName];
                        }
                    }
                }
                if (Object.keys(updateData).length > 0) {
                    registrationData = await prisma.registrationData.update({
                        where: { id: registrationData.id },
                        data: updateData,
                    });
                }
            }
            return {
                success: true,
                data: registrationData,
                validation: validation,
            };
        }
        catch (error) {
            console.error('Error saving registration data:', error);
            throw error;
        }
    }
    /**
     * Get formatted registration data by categories
     */
    async getFormattedRegistrationData(userId) {
        try {
            const registrationData = await prisma.registrationData.findUnique({
                where: { userId },
            });
            if (!registrationData) {
                return null;
            }
            // Format data by sections
            return {
                pendaftaran: {
                    fullName: registrationData.fullName,
                    address: registrationData.address,
                    phoneNumber: registrationData.phoneNumber,
                    email: registrationData.email,
                    nik: registrationData.nik,
                    birthPlace: registrationData.birthPlace,
                    dateOfBirth: registrationData.dateOfBirth,
                    gender: registrationData.gender,
                    motherName: registrationData.motherName,
                    fatherName: registrationData.fatherName,
                    city: registrationData.city,
                    province: registrationData.province,
                    postalCode: registrationData.postalCode,
                },
                programJurusan: {
                    programChoice1Faculty: registrationData.programChoice1Faculty,
                    programChoice1Major: registrationData.programChoice1Major,
                    programChoice2Faculty: registrationData.programChoice2Faculty,
                    programChoice2Major: registrationData.programChoice2Major,
                    faculty: registrationData.faculty,
                    program: registrationData.program,
                    academicYear: registrationData.academicYear,
                    semester: registrationData.semester,
                },
                dokumen: {
                    ktpFileId: registrationData.ktpFileId,
                    photoFileId: registrationData.photoFileId,
                    diplomaFileId: registrationData.diplomaFileId,
                    transcriptFileId: registrationData.transcriptFileId,
                    certificateFileId: registrationData.certificateFileId,
                },
                pendidikanSebelumnya: {
                    highSchoolName: registrationData.highSchoolName,
                    highSchoolCity: registrationData.highSchoolCity,
                    highSchoolProvince: registrationData.highSchoolProvince,
                    graduationYear: registrationData.graduationYear,
                    schoolMajor: registrationData.schoolMajor,
                    schoolYearStart: registrationData.schoolYearStart,
                    schoolYearEnd: registrationData.schoolYearEnd,
                    gpa: registrationData.gpa,
                },
                informasiTambahan: {
                    religion: registrationData.religion,
                    citizenship: registrationData.citizenship,
                    maritalStatus: registrationData.maritalStatus,
                    emergencyContactName: registrationData.emergencyContactName,
                    emergencyContactPhone: registrationData.emergencyContactPhone,
                    utbkNumber: registrationData.utbkNumber,
                    nisn: registrationData.nisn,
                    isDisabled: registrationData.isDisabled,
                    disabilityDetail: registrationData.disabilityDetail,
                },
                metadata: {
                    createdAt: registrationData.createdAt,
                    updatedAt: registrationData.updatedAt,
                    recordStatus: registrationData.recordStatus,
                    feedback: registrationData.feedback,
                    feedbackBy: registrationData.feedbackBy,
                },
            };
        }
        catch (error) {
            console.error('Error formatting registration data:', error);
            throw error;
        }
    }
    // Helper methods for field mapping
    addFieldsToCreateData(createData, fieldsData, fields) {
        for (const field of fields) {
            const value = fieldsData[field.fieldName];
            if (value !== undefined &&
                value !== null &&
                value.toString().trim() !== '') {
                if (field.fieldName === 'dateOfBirth') {
                    createData[field.fieldName] = new Date(value);
                }
                else {
                    createData[field.fieldName] = value;
                }
            }
        }
    }
    addFieldsToUpdateData(updateData, fieldsData, fields) {
        for (const field of fields) {
            const value = fieldsData[field.fieldName];
            if (value !== undefined &&
                value !== null &&
                value.toString().trim() !== '') {
                if (field.fieldName === 'dateOfBirth') {
                    updateData[field.fieldName] = new Date(value);
                }
                else {
                    updateData[field.fieldName] = value;
                }
            }
        }
    }
    // Helper validation methods
    isValidEmail(email) {
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        return emailRegex.test(email);
    }
    isValidPhoneNumber(phone) {
        // Indonesian phone number validation
        const phoneRegex = /^(\+62|62|0)[0-9]{9,13}$/;
        return phoneRegex.test(phone.replace(/\s|-/g, ''));
    }
    isValidNIK(nik) {
        return /^\d{16}$/.test(nik);
    }
}
export default new RegistrationSectionService();

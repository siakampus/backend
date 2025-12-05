import registrationService from '../services/registrationSectionService.js';
import { PrismaClient } from '../../generated/prisma/index.js';

const prisma = new PrismaClient();

// Helper function to ensure Student table record exists for a user with student role
async function ensureStudentRecord(userId) {
  try {
    // Check if user has student role
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { role: true },
    });

    if (user?.role === 'student') {
      // Check if Student record already exists
      const existingStudent = await prisma.student.findFirst({
        where: {
          createdBy: userId,
          studentDataId: userId.toString(),
        },
      });

      // Create Student record if it doesn't exist
      if (!existingStudent) {
        await prisma.student.create({
          data: {
            studentDate: Math.floor(Date.now() / 1000), // Unix timestamp
            studentDataId: userId.toString(),
            createdBy: userId,
            updatedBy: userId,
            recordStatus: 'active',
          },
        });

        console.log(`Created Student table record for user ${userId}`);
      }
    }
  } catch (error) {
    console.error(`Error ensuring student record for user ${userId}:`, error);
    // Don't throw error to avoid breaking the main operation
  }
}

async function getRegistrationSections(req, res) {
  try {
    const sections = await registrationService.getAllSections();

    res.status(200).json({
      success: true,
      message: 'Registration sections retrieved successfully',
      data: sections,
    });
  } catch (error) {
    console.error('Get registration sections error:', error);
    res.status(500).json({
      error: 'Internal server error',
      message: error.message,
    });
  }
}

async function getRegistrationSectionById(req, res) {
  try {
    const sectionId = parseInt(req.params.sectionId);

    if (!sectionId || isNaN(sectionId)) {
      return res.status(400).json({
        error: 'Invalid section ID',
      });
    }

    const section = await registrationService.getSectionById(sectionId);

    res.status(200).json({
      success: true,
      message: 'Registration section retrieved successfully',
      data: section,
    });
  } catch (error) {
    console.error('Get registration section error:', error);
    if (error.message.includes('not found')) {
      res.status(404).json({
        error: error.message,
      });
    } else {
      res.status(500).json({
        error: 'Internal server error',
        message: error.message,
      });
    }
  }
}

async function getFormattedRegistrationData(req, res) {
  try {
    const userId = req.user.id;

    const formattedData =
      await registrationService.getFormattedRegistrationData(userId);

    if (!formattedData) {
      return res.status(404).json({
        success: false,
        message: 'No registration data found for this user',
        data: null,
      });
    }

    res.status(200).json({
      success: true,
      message: 'Registration data retrieved successfully',
      data: formattedData,
    });
  } catch (error) {
    console.error('Get formatted registration data error:', error);
    res.status(500).json({
      error: 'Internal server error',
      message: error.message,
    });
  }
}

async function saveRegistrationSubsection(req, res) {
  try {
    const userId = req.user.id;
    const sectionId = parseInt(req.params.sectionId);
    const subsectionName = req.params.subsectionName;
    const { fields } = req.body;

    // Validate input
    if (!sectionId || isNaN(sectionId)) {
      return res.status(400).json({
        error: 'Invalid section ID',
      });
    }

    if (!subsectionName) {
      return res.status(400).json({
        error: 'Subsection name is required',
      });
    }

    if (!fields || typeof fields !== 'object') {
      return res.status(400).json({
        error: 'Invalid fields data',
      });
    }

    // Check if user is a student, guest, or calon_mahasiswa
    const user = await prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user || !['student', 'guest', 'calon_mahasiswa'].includes(user.role)) {
      return res.status(403).json({
        error: 'Access denied. Student or calon_mahasiswa role required.',
      });
    }

    // Ensure Student table record exists for student users
    await ensureStudentRecord(userId);

    // Use the service to save subsection data by name
    const result = await registrationService.saveSubsectionDataByName(
      userId,
      sectionId,
      subsectionName,
      fields
    );

    res.status(200).json({
      success: true,
      message: `Registration subsection '${subsectionName}' data saved successfully.`,
      sectionId,
      subsectionName,
      data: result.data,
      validation: result.validation,
      subsection: result.subsection,
    });
  } catch (error) {
    console.error('Save registration subsection error:', error);
    res.status(500).json({
      success: false,
      error: 'Internal server error',
      message: error.message,
    });
  }
}

// Save registration data for a specific subsection by ID
async function saveRegistrationSubsectionById(req, res) {
  try {
    const { sectionId, subsectionId } = req.params;
    const { fields } = req.body;
    const userId = req.user.id;

    // Validate section ID
    const sectionIdNum = parseInt(sectionId);
    if (isNaN(sectionIdNum)) {
      return res.status(400).json({
        error: 'Invalid section ID format',
      });
    }

    // Validate subsection ID
    const subsectionIdNum = parseInt(subsectionId);
    if (isNaN(subsectionIdNum)) {
      return res.status(400).json({
        error: 'Invalid subsection ID format',
      });
    }

    if (!fields || typeof fields !== 'object') {
      return res.status(400).json({
        error: 'Invalid fields data',
      });
    }

    // Check if user is a student, guest, or calon_mahasiswa
    const user = await prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user || !['student', 'guest', 'calon_mahasiswa'].includes(user.role)) {
      return res.status(403).json({
        error: 'Access denied. Student or calon_mahasiswa role required.',
      });
    }

    // Ensure Student table record exists for student users
    await ensureStudentRecord(userId);

    // Use the service to save subsection data by ID
    const result = await registrationService.saveSubsectionDataById(
      userId,
      sectionIdNum,
      subsectionIdNum,
      fields
    );

    res.status(200).json({
      success: true,
      message: `Registration subsection data saved successfully.`,
      sectionId,
      subsectionId,
      data: result.data,
      validation: result.validation,
      subsection: result.subsection,
    });
  } catch (error) {
    console.error('Save registration subsection by ID error:', error);
    res.status(500).json({
      success: false,
      error: 'Internal server error',
      message: error.message,
    });
  }
}

async function saveRegistrationSection(req, res) {
  try {
    const userId = req.user.id;
    const sectionId = parseInt(req.params.sectionId);
    const { fields } = req.body;

    // Validate input
    if (!sectionId || isNaN(sectionId)) {
      return res.status(400).json({
        error: 'Invalid section ID',
      });
    }

    if (!fields || typeof fields !== 'object') {
      return res.status(400).json({
        error: 'Invalid fields data',
      });
    }

    // Check if user is a student, guest, or calon_mahasiswa
    const user = await prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user || !['student', 'guest', 'calon_mahasiswa'].includes(user.role)) {
      return res.status(403).json({
        error: 'Access denied. Student or calon_mahasiswa role required.',
      });
    }

    // Ensure Student table record exists for student users
    await ensureStudentRecord(userId);

    // Import the service dynamically to avoid circular dependency
    const { default: registrationService } = await import(
      '../services/registrationSectionService.js'
    );

    // Use the service to save data
    const result = await registrationService.saveRegistrationData(
      userId,
      sectionId,
      fields
    );

    res.status(200).json({
      success: true,
      message: 'Student registration data saved successfully.',
      sectionId,
      data: result.data,
      validation: result.validation,
    });
  } catch (error) {
    console.error('Save registration section error:', error);
    res.status(500).json({
      success: false,
      error: 'Internal server error',
      message: error.message,
    });
  }
}

async function getStudentRegistrationData(req, res) {
  try {
    const userId = req.user.id;

    // Query registration data using raw SQL to avoid schema issues
    const registrationData = await prisma.$queryRaw`
      SELECT * FROM registration_data 
      WHERE user_id = ${userId} 
      ORDER BY created_at DESC 
      LIMIT 1
    `;

    if (!registrationData || registrationData.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'No registration data found for this user',
      });
    }

    const data = registrationData[0];

    // Format the response to match expected structure
    const formattedData = {
      personalInfo: {
        fullName: data.full_name,
        nik: data.nik,
        birthPlace: data.birth_place,
        dateOfBirth: data.date_of_birth,
        gender: data.gender,
        motherName: data.mother_name,
        fatherName: data.father_name,
        guardianName: data.guardian_name,
        religion: data.religion,
        citizenship: data.citizenship,
        maritalStatus: data.marital_status,
      },
      contactInfo: {
        phoneNumber: data.phone_number,
        email: data.email || req.user.email,
        address: data.address,
        city: data.city,
        province: data.province,
        postalCode: data.postal_code,
        country: data.country,
        emergencyContactName: data.emergency_contact_name,
        emergencyContactPhone: data.emergency_contact_phone,
      },
      educationInfo: {
        highSchoolName: data.high_school_name,
        highSchoolCity: data.high_school_city,
        highSchoolProvince: data.high_school_province,
        graduationYear: data.graduation_year,
        major: data.major,
        gpa: data.gpa,
        studentId: data.student_id,
        faculty: data.faculty,
        program: data.program,
        semester: data.semester,
        academicYear: data.academic_year,
      },
      financialInfo: {
        tuitionFee: data.tuition_fee,
        scholarshipType: data.scholarship_type,
        scholarshipAmount: data.scholarship_amount,
      },
      documents: {
        photoFileId: data.photo_file_id,
        ktpFileId: data.ktp_file_id,
        diplomaFileId: data.diploma_file_id,
        transcriptFileId: data.transcript_file_id,
        certificateFileId: data.certificate_file_id,
        filesSchemaId: data.files_schema_id,
      },
      metadata: {
        createdAt: data.created_at,
        updatedAt: data.updated_at,
        recordStatus: data.record_status,
      },
    };

    res.status(200).json({
      success: true,
      message: 'Registration data retrieved successfully',
      data: formattedData,
    });
  } catch (error) {
    console.error('Get student registration data error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: error.message,
    });
  }
}

// Export individual functions
export {
  getRegistrationSections,
  getRegistrationSectionById,
  getFormattedRegistrationData,
  saveRegistrationSubsection,
  saveRegistrationSubsectionById,
  saveRegistrationSection,
  getStudentRegistrationData,
};

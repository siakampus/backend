import { PrismaClient } from '../../generated/prisma/index.js';
import RegistrationSectionService from '../services/registrationSectionService.js';

const prisma = new PrismaClient();

async function getRegistrationSubsection(req, res) {
  try {
    const sectionId = parseInt(req.params.sectionId);
    const subsectionId = parseInt(req.params.subsectionId);

    if (!sectionId || isNaN(sectionId)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid section ID',
      });
    }

    if (!subsectionId || isNaN(subsectionId)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid subsection ID',
      });
    }

    const subsection = await RegistrationSectionService.getSubsectionById(
      sectionId,
      subsectionId
    );

    res.status(200).json({
      success: true,
      message: 'Registration subsection retrieved successfully',
      data: subsection,
    });
  } catch (error) {
    console.error('Error fetching registration subsection:', error);
    res.status(error.message.includes('not found') ? 404 : 500).json({
      success: false,
      error: error.message,
    });
  }
}

async function saveRegistrationSubsection(req, res) {
  try {
    const userId = req.user.id;
    const sectionId = parseInt(req.params.sectionId);
    const subsectionId = parseInt(req.params.subsectionId);
    const { fields } = req.body;

    // Validate input
    if (!sectionId || isNaN(sectionId)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid section ID',
      });
    }

    if (!subsectionId || isNaN(subsectionId)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid subsection ID',
      });
    }

    if (!fields || typeof fields !== 'object') {
      return res.status(400).json({
        success: false,
        error: 'Invalid fields data',
      });
    }

    // Check if user is a student, guest, or calon_mahasiswa
    const user = await prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user || !['student', 'guest', 'calon_mahasiswa'].includes(user.role)) {
      return res.status(403).json({
        success: false,
        error: 'Access denied. Student or calon_mahasiswa role required.',
      });
    }

    // Use the service to save subsection data
    const result = await RegistrationSectionService.saveSubsectionData(
      userId,
      sectionId,
      subsectionId,
      fields
    );

    res.status(200).json({
      success: true,
      message: 'Subsection data saved successfully.',
      sectionId,
      subsectionId,
      data: result.data,
      validation: result.validation,
      subsection: result.subsection,
    });
  } catch (error) {
    console.error('Save registration subsection error:', error);
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
}

export { getRegistrationSubsection, saveRegistrationSubsection };

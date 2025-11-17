import { PrismaClient } from '../../generated/prisma/index.js';
import RegistrationSectionService from '../services/registrationSectionService.js';

const prisma = new PrismaClient();

/**
 * @swagger
 * /auth/registration/section/{sectionId}/subsection/{subsectionId}:
 *   get:
 *     summary: Get a specific registration subsection
 *     description: Retrieve a specific subsection with its fields and configuration
 *     tags: [Registration - Subsections]
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - name: sectionId
 *         in: path
 *         required: true
 *         description: ID of the registration section
 *         schema:
 *           type: integer
 *       - name: subsectionId
 *         in: path
 *         required: true
 *         description: ID of the registration subsection
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Registration subsection retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 message:
 *                   type: string
 *                 data:
 *                   type: object
 *                   properties:
 *                     id:
 *                       type: integer
 *                     name:
 *                       type: string
 *                     sectionId:
 *                       type: integer
 *                     fields:
 *                       type: array
 *                       items:
 *                         type: object
 *                         properties:
 *                           id:
 *                             type: integer
 *                           fieldName:
 *                             type: string
 *                           displayLabel:
 *                             type: string
 *                           isRequired:
 *                             type: boolean
 *                           isVisible:
 *                             type: boolean
 *       404:
 *         description: Subsection not found
 *       500:
 *         description: Internal server error
 */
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

/**
 * @swagger
 * /auth/registration/section/{sectionId}/subsection/{subsectionId}/save:
 *   post:
 *     summary: Save data for a specific registration subsection
 *     description: Save or update registration data for a specific subsection
 *     tags: [Registration - Subsections]
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - name: sectionId
 *         in: path
 *         required: true
 *         description: ID of the registration section
 *         schema:
 *           type: integer
 *       - name: subsectionId
 *         in: path
 *         required: true
 *         description: ID of the registration subsection
 *         schema:
 *           type: integer
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               fields:
 *                 type: object
 *                 description: Field data for the subsection
 *                 additionalProperties: true
 *     responses:
 *       200:
 *         description: Subsection data saved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 message:
 *                   type: string
 *                 sectionId:
 *                   type: integer
 *                 subsectionId:
 *                   type: integer
 *                 data:
 *                   type: object
 *                 validation:
 *                   type: object
 *       400:
 *         description: Validation error
 *       403:
 *         description: Access denied
 *       500:
 *         description: Internal server error
 */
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

    // Check if user is a student or guest (allow guests for testing)
    const user = await prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user || !['student', 'guest'].includes(user.role)) {
      return res.status(403).json({
        success: false,
        error: 'Access denied. Student role required.',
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

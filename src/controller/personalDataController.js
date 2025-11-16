import express from 'express';
import personalDataService from '../services/personalDataService.js';
import upload from '../middleware/upload.js';
import pdfService from '../services/pdfService.js';

const router = express.Router();

/**
 * @swagger
 * /personaldata/{type}:
 *   get:
 *     summary: Fetch personal data by type
 *     tags: [Student – Registration]
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: type
 *         schema:
 *           type: integer
 *         required: true
 *         description: Type of data to fetch (1 for personal, 2 for contact, 3 for documents)
 *     responses:
 *       200:
 *         description: Personal data fetched successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 type:
 *                   type: integer
 *                 data:
 *                   type: object
 *       400:
 *         description: Invalid type parameter
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: Data not found
 *       500:
 *         description: Internal server error
 */
async function getPersonalData(req, res) {
  try {
    const { type } = req.params;
    const userId = req.user.id;

    const typeNum = parseInt(type, 10);
    if (![1, 2, 3].includes(typeNum)) {
      return res.status(400).json({
        error: 'Invalid type parameter',
        message: 'Type must be 1 (personal), 2 (contact), or 3 (documents)',
      });
    }

    let data;
    if (typeNum === 1) {
      data = await personalDataService.fetchPersonalData(userId);
    } else if (typeNum === 2) {
      data = await personalDataService.fetchContactData(userId);
    } else if (typeNum === 3) {
      data = await personalDataService.fetchDocumentData(userId);
    }

    if (!data) {
      return res.status(404).json({
        error: 'Data not found',
        message: 'No registration data found for this user',
      });
    }

    return res.status(200).json({
      type: typeNum,
      data,
    });
  } catch (error) {
    console.error('Get personal data error:', {
      name: error.name,
      message: error.message,
      stack: error.stack,
    });
    return res.status(500).json({
      error: 'Internal server error',
      message: error.message,
    });
  }
}

/**
 * @swagger
 * /personaldata/{type}:
 *   put:
 *     summary: Update personal data by type
 *     tags: [Student – Registration]
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: type
 *         schema:
 *           type: integer
 *         required: true
 *         description: Type of data to update (1 for personal, 2 for contact, 3 for documents)
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             properties:
 *               kk_file:
 *                 type: string
 *                 format: binary
 *                 description: Kartu Keluarga file (PDF, JPG, PNG)
 *               ktp_file:
 *                 type: string
 *                 format: binary
 *                 description: KTP file (PDF, JPG, PNG)
 *         application/json:
 *           schema:
 *             type: object
 *             description: The data to update for type 1 and 2
 *     responses:
 *       200:
 *         description: Data updated successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                 type:
 *                   type: integer
 *                 data:
 *                   type: object
 *       400:
 *         description: Invalid request
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: Data not found
 *       500:
 *         description: Internal server error
 */
async function updatePersonalData(req, res) {
  try {
    const { type } = req.params;
    const userId = req.user.id;
    const updateData = req.body;

    const typeNum = parseInt(type, 10);
    if (![1, 2, 3].includes(typeNum)) {
      return res.status(400).json({
        error: 'Invalid type parameter',
        message: 'Type must be 1 (personal), 2 (contact), or 3 (documents)',
      });
    }

    if (
      !req.files &&
      (!updateData || Object.keys(updateData).length === 0)
    ) {
      return res.status(400).json({
        error: 'Invalid request',
        message: 'Request body cannot be empty',
      });
    }

    if (typeNum === 3 && req.files) {
      if (req.files.kk_file) {
        updateData.kk_file_path = req.files.kk_file[0].path;
      }
      if (req.files.ktp_file) {
        updateData.ktp_file_path = req.files.ktp_file[0].path;
      }
    }

    let data;
    if (typeNum === 1) {
      data = await personalDataService.updatePersonalData(userId, updateData);
    } else if (typeNum === 2) {
      data = await personalDataService.updateContactData(userId, updateData);
    } else if (typeNum === 3) {
      data = await personalDataService.updateDocumentData(userId, updateData);
    }

    return res.status(200).json({
      message: 'Data updated successfully',
      type: typeNum,
      data,
    });
  } catch (error) {
    if (error.message.includes('not found')) {
      return res.status(404).json({
        error: 'Data not found',
        message: error.message,
      });
    }

    if (error.message.toLowerCase().includes('locked')) {
      return res.status(500).json({
        error: error.message,
      });
    }

    return res.status(500).json({
      error: 'Internal server error',
      message: error.message,
    });
  }
}

/**
 * @swagger
 * /personaldata/lock:
 *   put:
 *     summary: Lock personal data
 *     tags: [Student – Registration]
 *     security:
 *       - BearerAuth: []
 *     responses:
 *       200:
 *         description: Personal data locked successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: Registration not found
 *       500:
 *         description: Internal server error
 */
async function lockPersonalData(req, res) {
  try {
    const userId = req.user.id;
    const result = await personalDataService.lockPersonalData(userId);
    return res.status(200).json(result);
  } catch (error) {
    console.error('Lock personal data error:', {
      name: error.name,
      message: error.message,
      stack: error.stack,
    });
    if (error.message.includes('not found')) {
      return res.status(404).json({
        error: 'Registration not found',
        message: error.message,
      });
    }
    return res.status(500).json({
      error: 'Internal server error',
      message: error.message,
    });
  }
}

/**
 * @swagger
 * /personaldata/generate-pdf:
 *   post:
 *     summary: Generate PDF proof of registration
 *     tags: [Student – Registration]
 *     security:
 *       - BearerAuth: []
 *     responses:
 *       200:
 *         description: PDF generated successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                 downloadUrl:
 *                   type: string
 *                 path:
 *                   type: string
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: Registration not found
 *       500:
 *         description: Internal server error
 */
async function generatePdf(req, res) {
  try {
    const userId = req.user.id;
    const publicPath = await pdfService.generateParticipantPdf(userId);
    const downloadUrl = `${req.protocol}://${req.get('host')}/${publicPath}`;
    return res.status(200).json({
      message: 'PDF generated successfully',
      downloadUrl,
      path: publicPath,
    });
  } catch (error) {
    console.error('Generate PDF error:', error);
    if (error.code === 'NOT_FOUND') {
      return res.status(404).json({ error: 'Registration not found' });
    }
    return res.status(500).json({ error: 'Internal server error', message: error.message });
  }
}

async function getPersonalDataLockStatus(req, res) {
  try {
    const userId = req.user.id;
    const isLocked = await personalDataService.getPersonalDataLockStatus(userId);

    if (isLocked === null) {
      return res.status(404).json({
        error: 'Registration not found for this user',
      });
    }

    return res.status(200).json({
      isPersonalDataLocked: isLocked,
    });
  } catch (error) {
    console.error('Get personal data lock status error:', error);
    return res.status(500).json({
      error: 'Internal server error',
      message: error.message,
    });
  }
}

router.get('/locked', getPersonalDataLockStatus);
router.get('/:type', getPersonalData);
router.put('/lock', lockPersonalData);
router.put(
  '/:type',
  upload.fields([
    { name: 'kk_file', maxCount: 1 },
    { name: 'ktp_file', maxCount: 1 },
  ]),
  updatePersonalData
);

router.post('/generate-pdf', generatePdf);

export default router;

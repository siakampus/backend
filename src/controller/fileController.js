import express from 'express';
import path from 'path';
import fs from 'fs';
import { authenticateJWT } from '../middleware/auth.js';
import {
  uploadSingle,
  uploadMultiple,
  deleteFile,
} from '../middleware/fileUpload.js';
import fileService, { connectDatabase } from '../services/fileService.js';
import { PrismaClient } from '../../generated/prisma/index.js';

const router = express.Router();
const prisma = new PrismaClient();

// Initialize MongoDB connection
connectDatabase().catch(console.error);

// Upload single document file
router.post(
  '/upload/:documentType',
  authenticateJWT,
  uploadSingle('file'),
  async (req, res) => {
    try {
      const { documentType } = req.params;
      const userId = req.user.id;

      if (!req.fileMetadata) {
        return res.status(400).json({ error: 'No file uploaded' });
      }

      // Update RegistrationData with the new file ID
      const fieldMapping = {
        photo: 'photoFileId',
        ktp: 'ktpFileId',
        diploma: 'diplomaFileId',
        transcript: 'transcriptFileId',
        certificate: 'certificateFileId',
      };

      const fieldName = fieldMapping[documentType];
      if (fieldName) {
        // Update specific document field
        await prisma.registrationData.upsert({
          where: { userId },
          update: {
            [fieldName]: req.fileMetadata.id.toString(),
            updatedBy: userId,
          },
          create: {
            userId,
            [fieldName]: req.fileMetadata.id.toString(),
            createdBy: userId,
            updatedBy: userId,
          },
        });
      }

      res.status(200).json({
        message: 'File uploaded successfully',
        file: {
          id: req.fileMetadata.id,
          originalName: req.fileMetadata.originalName,
          documentType: documentType,
          size: req.fileMetadata.size,
          uploadedAt: req.fileMetadata.createdAt,
        },
      });
    } catch (error) {
      console.error('File upload error:', error);
      res
        .status(500)
        .json({ error: 'File upload failed', message: error.message });
    }
  }
);

// Upload multiple documents
router.post(
  '/upload-multiple',
  authenticateJWT,
  uploadMultiple('files', 10),
  async (req, res) => {
    try {
      const userId = req.user.id;

      if (!req.filesMetadata || req.filesMetadata.length === 0) {
        return res.status(400).json({ error: 'No files uploaded' });
      }

      // Save file IDs to filesSchemaId as JSON array
      const fileIds = req.filesMetadata.map((file) => file.id.toString());

      await prisma.registrationData.upsert({
        where: { userId },
        update: {
          filesSchemaId: JSON.stringify(fileIds),
          updatedBy: userId,
        },
        create: {
          userId,
          filesSchemaId: JSON.stringify(fileIds),
          createdBy: userId,
          updatedBy: userId,
        },
      });

      res.status(200).json({
        message: 'Files uploaded successfully',
        files: req.filesMetadata.map((file) => ({
          id: file.id,
          originalName: file.originalName,
          size: file.size,
          uploadedAt: file.createdAt,
        })),
      });
    } catch (error) {
      console.error('Multiple files upload error:', error);
      res
        .status(500)
        .json({ error: 'Files upload failed', message: error.message });
    }
  }
);

// Download/view file
router.get('/:fileId', async (req, res) => {
  try {
    const { fileId } = req.params;

    // Get file metadata from MongoDB
    const fileMetadata = await fileService.getFileMetadata(fileId);

    if (!fileMetadata || !fs.existsSync(fileMetadata.path)) {
      return res.status(404).json({ error: 'File not found' });
    }

    // Set appropriate headers
    res.setHeader('Content-Type', fileMetadata.mimetype);
    res.setHeader(
      'Content-Disposition',
      `inline; filename="${fileMetadata.originalName}"`
    );

    // Stream the file
    const fileStream = fs.createReadStream(fileMetadata.path);
    fileStream.pipe(res);
  } catch (error) {
    console.error('File download error:', error);
    res
      .status(500)
      .json({ error: 'File download failed', message: error.message });
  }
});

// Download file as attachment
router.get('/:fileId/download', async (req, res) => {
  try {
    const { fileId } = req.params;

    // Get file metadata from MongoDB
    const fileMetadata = await fileService.getFileMetadata(fileId);

    if (!fileMetadata || !fs.existsSync(fileMetadata.path)) {
      return res.status(404).json({ error: 'File not found' });
    }

    // Set headers for download
    res.setHeader('Content-Type', 'application/octet-stream');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="${fileMetadata.originalName}"`
    );

    // Stream the file
    const fileStream = fs.createReadStream(fileMetadata.path);
    fileStream.pipe(res);
  } catch (error) {
    console.error('File download error:', error);
    res
      .status(500)
      .json({ error: 'File download failed', message: error.message });
  }
});

// Delete file
router.delete('/:fileId', authenticateJWT, async (req, res) => {
  try {
    const { fileId } = req.params;
    const userId = req.user.id;
    const fileMetadata = await fileService.getFileMetadata(fileId);
    if (!fileMetadata) {
      return res.status(404).json({ error: 'File not found' });
    }
    if (fileMetadata.uploadedBy !== userId && req.user.role !== 'admin') {
      return res
        .status(403)
        .json({ error: 'Not authorized to delete this file' });
    }
    await deleteFile(fileId);
    const registrationData = await prisma.registrationData.findUnique({
      where: { userId },
    });

    if (registrationData) {
      const updates = {};
      const documentFields = [
        'photoFileId',
        'ktpFileId',
        'diplomaFileId',
        'transcriptFileId',
        'certificateFileId',
      ];
      documentFields.forEach((field) => {
        if (registrationData[field] === fileId) {
          updates[field] = null;
        }
      });

      // Handle filesSchemaId array
      if (registrationData.filesSchemaId) {
        try {
          const fileIds = JSON.parse(registrationData.filesSchemaId);
          const updatedFileIds = fileIds.filter((id) => id !== fileId);
          updates.filesSchemaId =
            updatedFileIds.length > 0 ? JSON.stringify(updatedFileIds) : null;
        } catch (e) {
          console.error('Error parsing filesSchemaId:', e);
        }
      }

      if (Object.keys(updates).length > 0) {
        updates.updatedBy = userId;
        await prisma.registrationData.update({
          where: { userId },
          data: updates,
        });
      }
    }

    res.status(200).json({ message: 'File deleted successfully' });
  } catch (error) {
    console.error('File deletion error:', error);
    res
      .status(500)
      .json({ error: 'File deletion failed', message: error.message });
  }
});

router.get('/user/files', authenticateJWT, async (req, res) => {
  try {
    const userId = req.user.id;
    const files = await fileService.getFilesByUser(userId);
    res.status(200).json({
      message: 'Files retrieved successfully',
      files: files.map((file) => ({
        id: file.id,
        originalName: file.originalName,
        documentType: file.documentType,
        size: file.size,
        mimetype: file.mimetype,
        uploadedAt: file.createdAt,
        description: file.description,
      })),
    });
  } catch (error) {
    console.error('Get user files error:', error);
    res
      .status(500)
      .json({ error: 'Failed to get files', message: error.message });
  }
});

// Profile picture management routes
import { uploadProfilePicture } from '../middleware/fileUpload.js';

// Upload profile picture
router.post(
  '/profile-picture',
  authenticateJWT,
  uploadProfilePicture,
  async (req, res) => {
    try {
      const userId = req.user.id;
      const profilePictureUrl = `/api/files/${req.profilePictureId}`;

      // Update user's profile picture reference
      await prisma.user.update({
        where: { id: userId },
        data: {
          profilePicture: req.profilePictureId.toString(),
          updatedBy: userId,
        },
      });

      res.status(200).json({
        success: true,
        message: 'Profile picture uploaded successfully',
        profilePicture: {
          id: req.profilePictureId,
          url: profilePictureUrl,
          originalName: req.profilePictureMetadata.originalName,
          size: req.profilePictureMetadata.size,
          mimetype: req.profilePictureMetadata.mimetype,
        },
      });
    } catch (error) {
      console.error('Profile picture upload error:', error);
      res.status(500).json({
        error: 'Failed to save profile picture',
        message: error.message,
      });
    }
  }
);

// Get profile picture
router.get('/profile-picture', authenticateJWT, async (req, res) => {
  try {
    const userId = req.user.id;
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { profilePicture: true },
    });

    if (!user || !user.profilePicture) {
      return res.status(404).json({
        error: 'No profile picture found',
        message: 'User has not uploaded a profile picture',
      });
    }

    // Get file metadata from MongoDB
    const fileMetadata = await fileService.getFileMetadata(user.profilePicture);

    if (!fileMetadata) {
      return res.status(404).json({
        error: 'Profile picture file not found',
        message: 'File metadata not found in database',
      });
    }

    res.status(200).json({
      success: true,
      profilePicture: {
        id: fileMetadata._id,
        url: `/api/files/${fileMetadata._id}`,
        originalName: fileMetadata.originalName,
        size: fileMetadata.size,
        mimetype: fileMetadata.mimetype,
        uploadedAt: fileMetadata.createdAt,
      },
    });
  } catch (error) {
    console.error('Get profile picture error:', error);
    res.status(500).json({
      error: 'Failed to get profile picture',
      message: error.message,
    });
  }
});

// Delete profile picture
router.delete('/profile-picture', authenticateJWT, async (req, res) => {
  try {
    const userId = req.user.id;
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { profilePicture: true },
    });

    if (!user || !user.profilePicture) {
      return res.status(404).json({
        error: 'No profile picture found',
        message: 'User has no profile picture to delete',
      });
    }

    // Delete file from storage and MongoDB
    await deleteFile(user.profilePicture);

    // Remove profile picture reference from user
    await prisma.user.update({
      where: { id: userId },
      data: {
        profilePicture: null,
        updatedBy: userId,
      },
    });

    res.status(200).json({
      success: true,
      message: 'Profile picture deleted successfully',
    });
  } catch (error) {
    console.error('Delete profile picture error:', error);
    res.status(500).json({
      error: 'Failed to delete profile picture',
      message: error.message,
    });
  }
});

export default router;

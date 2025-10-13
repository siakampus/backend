import { PrismaClient } from '../../generated/prisma/index.js';

const prisma = new PrismaClient();

// Initialize database connection (PostgreSQL via Prisma)
export async function connectDatabase() {
  try {
    await prisma.$connect();
    console.log('📄 Connected to PostgreSQL for file storage');
    return true;
  } catch (error) {
    console.error('Database connection error:', error);
    throw error;
  }
}

// File metadata operations
export class FileService {
  // Save file metadata to PostgreSQL
  async saveFileMetadata(fileData) {
    try {
      const fileMetadata = await prisma.fileMetadata.create({
        data: {
          originalName: fileData.originalName,
          filename: fileData.filename,
          mimetype: fileData.mimetype,
          size: fileData.size,
          path: fileData.path,
          uploadedBy: fileData.uploadedBy || null,
          documentType: fileData.documentType || null,
          description: fileData.description || null,
        },
      });

      return fileMetadata;
    } catch (error) {
      console.error('Error saving file metadata:', error);
      throw new Error('Failed to save file metadata');
    }
  }

  // Get file metadata by ID
  async getFileMetadata(fileId) {
    try {
      const file = await prisma.fileMetadata.findUnique({
        where: { id: parseInt(fileId) },
        include: {
          uploader: {
            select: { id: true, email: true, role: true },
          },
        },
      });

      if (!file) {
        throw new Error('File not found');
      }

      return file;
    } catch (error) {
      console.error('Error getting file metadata:', error);
      throw new Error('Failed to get file metadata');
    }
  }

  // Get multiple files by IDs
  async getMultipleFiles(fileIds) {
    try {
      const numericIds = fileIds.map((id) => parseInt(id));

      const files = await prisma.fileMetadata.findMany({
        where: { id: { in: numericIds } },
        include: {
          uploader: {
            select: { id: true, email: true, role: true },
          },
        },
      });

      return files;
    } catch (error) {
      console.error('Error getting multiple files:', error);
      throw new Error('Failed to get files metadata');
    }
  }

  // Delete file metadata
  async deleteFileMetadata(fileId) {
    try {
      const result = await prisma.fileMetadata.delete({
        where: { id: parseInt(fileId) },
      });

      return result !== null;
    } catch (error) {
      console.error('Error deleting file metadata:', error);
      throw new Error('Failed to delete file metadata');
    }
  }

  // Get files by user ID
  async getFilesByUser(userId) {
    try {
      const files = await prisma.fileMetadata.findMany({
        where: { uploadedBy: userId },
        orderBy: { createdAt: 'desc' },
      });

      return files;
    } catch (error) {
      console.error('Error getting files by user:', error);
      throw new Error('Failed to get user files');
    }
  }
}

export default new FileService();

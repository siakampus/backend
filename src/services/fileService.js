import { MongoClient } from 'mongodb';

// MongoDB connection
const MONGODB_URI =
  process.env.MONGODB_URI || 'mongodb://localhost:27017/sia_backend';
let client;
let db;

// Initialize MongoDB connection
export async function connectMongoDB() {
  try {
    if (!client) {
      client = new MongoClient(MONGODB_URI);
      await client.connect();
      db = client.db();
      console.log('📄 Connected to MongoDB for file storage');
    }
    return db;
  } catch (error) {
    console.error('MongoDB connection error:', error);
    throw error;
  }
}

// Get MongoDB database instance
export function getMongoDB() {
  if (!db) {
    throw new Error('MongoDB not connected. Call connectMongoDB() first.');
  }
  return db;
}

// File metadata operations
export class FileService {
  constructor() {
    this.collection = 'files';
  }

  // Save file metadata to MongoDB
  async saveFileMetadata(fileData) {
    try {
      const db = getMongoDB();
      const filesCollection = db.collection(this.collection);

      const fileMetadata = {
        originalName: fileData.originalName,
        filename: fileData.filename,
        mimetype: fileData.mimetype,
        size: fileData.size,
        path: fileData.path,
        uploadedAt: new Date(),
        uploadedBy: fileData.uploadedBy || null,
        documentType: fileData.documentType || null,
        description: fileData.description || null,
      };

      const result = await filesCollection.insertOne(fileMetadata);

      return {
        _id: result.insertedId,
        ...fileMetadata,
      };
    } catch (error) {
      console.error('Error saving file metadata:', error);
      throw new Error('Failed to save file metadata');
    }
  }

  // Get file metadata by ID
  async getFileMetadata(fileId) {
    try {
      const db = getMongoDB();
      const filesCollection = db.collection(this.collection);

      const { ObjectId } = await import('mongodb');
      const file = await filesCollection.findOne({ _id: new ObjectId(fileId) });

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
      const db = getMongoDB();
      const filesCollection = db.collection(this.collection);

      const { ObjectId } = await import('mongodb');
      const objectIds = fileIds.map((id) => new ObjectId(id));

      const files = await filesCollection
        .find({ _id: { $in: objectIds } })
        .toArray();
      return files;
    } catch (error) {
      console.error('Error getting multiple files:', error);
      throw new Error('Failed to get files metadata');
    }
  }

  // Delete file metadata
  async deleteFileMetadata(fileId) {
    try {
      const db = getMongoDB();
      const filesCollection = db.collection(this.collection);

      const { ObjectId } = await import('mongodb');
      const result = await filesCollection.deleteOne({
        _id: new ObjectId(fileId),
      });

      return result.deletedCount > 0;
    } catch (error) {
      console.error('Error deleting file metadata:', error);
      throw new Error('Failed to delete file metadata');
    }
  }

  // Get files by user ID
  async getFilesByUser(userId) {
    try {
      const db = getMongoDB();
      const filesCollection = db.collection(this.collection);

      const files = await filesCollection
        .find({ uploadedBy: userId })
        .toArray();
      return files;
    } catch (error) {
      console.error('Error getting files by user:', error);
      throw new Error('Failed to get user files');
    }
  }
}

export default new FileService();

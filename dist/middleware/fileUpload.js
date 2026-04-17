import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import fileService from '../services/fileService.js';
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
// Ensure uploads directory exists
const uploadsDir = path.join(__dirname, '../../uploads');
if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true });
}
// Configure multer for file storage
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, uploadsDir);
    },
    filename: (req, file, cb) => {
        // Generate unique filename with timestamp
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
        const ext = path.extname(file.originalname);
        const name = path.basename(file.originalname, ext);
        cb(null, `${name}-${uniqueSuffix}${ext}`);
    },
});
// File filter for allowed document types
const fileFilter = (req, file, cb) => {
    const allowedMimeTypes = [
        'application/pdf',
        'image/jpeg',
        'image/jpg',
        'image/png',
        'application/msword',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    ];
    if (allowedMimeTypes.includes(file.mimetype)) {
        cb(null, true);
    }
    else {
        cb(new Error('File type not allowed. Only PDF, JPG, PNG, DOC, DOCX files are allowed.'));
    }
};
// Profile picture specific file filter
const profilePictureFilter = (req, file, cb) => {
    const allowedMimeTypes = [
        'image/jpeg',
        'image/jpg',
        'image/png',
        'image/webp',
    ];
    if (allowedMimeTypes.includes(file.mimetype)) {
        cb(null, true);
    }
    else {
        cb(new Error('Invalid file type. Only JPEG, JPG, PNG, and WebP images are allowed for profile pictures.'));
    }
};
// Configure multer
const upload = multer({
    storage: storage,
    limits: {
        fileSize: 5 * 1024 * 1024, // 5MB limit
    },
    fileFilter: fileFilter,
});
// Middleware to handle single file upload
export const uploadSingle = (fieldName) => {
    return async (req, res, next) => {
        const uploadMiddleware = upload.single(fieldName);
        uploadMiddleware(req, res, async (err) => {
            if (err) {
                return res.status(400).json({
                    error: 'File upload failed',
                    message: err.message,
                });
            }
            // If no file uploaded, continue
            if (!req.file) {
                return next();
            }
            try {
                // Save file metadata to MongoDB
                const fileMetadata = await fileService.saveFileMetadata({
                    originalName: req.file.originalname,
                    filename: req.file.filename,
                    mimetype: req.file.mimetype,
                    size: req.file.size,
                    path: req.file.path,
                    uploadedBy: req.user ? req.user.id : null,
                    documentType: req.body.documentType || fieldName,
                    description: req.body.description || null,
                });
                // Add MongoDB file ID to request
                req.fileMetadata = fileMetadata;
                req.fileId = fileMetadata._id;
                next();
            }
            catch (error) {
                // Delete uploaded file if MongoDB save fails
                fs.unlinkSync(req.file.path);
                return res.status(500).json({
                    error: 'Failed to save file metadata',
                    message: error.message,
                });
            }
        });
    };
};
// Middleware to handle multiple files upload
export const uploadMultiple = (fieldName, maxCount = 5) => {
    return async (req, res, next) => {
        const uploadMiddleware = upload.array(fieldName, maxCount);
        uploadMiddleware(req, res, async (err) => {
            if (err) {
                return res.status(400).json({
                    error: 'File upload failed',
                    message: err.message,
                });
            }
            // If no files uploaded, continue
            if (!req.files || req.files.length === 0) {
                return next();
            }
            try {
                // Save all file metadata to MongoDB
                const fileMetadataPromises = req.files.map((file) => fileService.saveFileMetadata({
                    originalName: file.originalname,
                    filename: file.filename,
                    mimetype: file.mimetype,
                    size: file.size,
                    path: file.path,
                    uploadedBy: req.user ? req.user.id : null,
                    documentType: req.body.documentType || fieldName,
                    description: req.body.description || null,
                }));
                const filesMetadata = await Promise.all(fileMetadataPromises);
                // Add MongoDB file IDs to request
                req.filesMetadata = filesMetadata;
                req.fileIds = filesMetadata.map((file) => file._id);
                next();
            }
            catch (error) {
                // Delete uploaded files if MongoDB save fails
                req.files.forEach((file) => {
                    if (fs.existsSync(file.path)) {
                        fs.unlinkSync(file.path);
                    }
                });
                return res.status(500).json({
                    error: 'Failed to save files metadata',
                    message: error.message,
                });
            }
        });
    };
};
// Helper function to delete file from storage and MongoDB
export const deleteFile = async (fileId) => {
    try {
        // Get file metadata from MongoDB
        const fileMetadata = await fileService.getFileMetadata(fileId);
        // Delete physical file
        if (fs.existsSync(fileMetadata.path)) {
            fs.unlinkSync(fileMetadata.path);
        }
        // Delete metadata from MongoDB
        await fileService.deleteFileMetadata(fileId);
        return true;
    }
    catch (error) {
        console.error('Error deleting file:', error);
        throw error;
    }
};
// Profile picture upload configuration
const profilePictureUpload = multer({
    storage: storage,
    limits: {
        fileSize: 2 * 1024 * 1024, // 2MB limit for profile pictures
    },
    fileFilter: profilePictureFilter,
});
// Middleware for profile picture upload
export const uploadProfilePicture = (req, res, next) => {
    const uploadMiddleware = profilePictureUpload.single('profilePicture');
    uploadMiddleware(req, res, async (err) => {
        if (err) {
            res.status(400).json({
                error: 'Profile picture upload failed',
                message: err.message,
            });
            return;
        }
        // If no file uploaded, return error
        if (!req.file) {
            res.status(400).json({
                error: 'No profile picture provided',
                message: 'Please select an image file to upload',
            });
            return;
        }
        try {
            // Save file metadata to MongoDB
            const fileMetadata = await fileService.saveFileMetadata({
                originalName: req.file.originalname,
                filename: req.file.filename,
                mimetype: req.file.mimetype,
                size: req.file.size,
                path: req.file.path,
                uploadedBy: req.user.id,
                documentType: 'profile_picture',
                description: 'User profile picture',
            });
            // Add file info to request
            req.profilePictureMetadata = fileMetadata;
            req.profilePictureId = fileMetadata._id;
            next();
        }
        catch (error) {
            // Delete uploaded file if MongoDB save fails
            if (fs.existsSync(req.file.path)) {
                fs.unlinkSync(req.file.path);
            }
            res.status(500).json({
                error: 'Failed to save profile picture metadata',
                message: error.message,
            });
        }
    });
};
// Helper function to get file download URL
export const getFileUrl = (fileId) => {
    return `/api/files/${fileId}`;
};

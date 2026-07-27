import express, { Request, Response, Router } from 'express';
import fileService from '../services/fileService.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { authenticateJWT } from '../middleware/auth.js';
import { safeFileFilter } from '../middleware/upload.js';
import multer, { Multer } from 'multer';
import path from 'path';
import fs from 'fs';

const TEN_MB = 10 * 1024 * 1024;

const router: Router = express.Router();

const uploadsDir = path.join(process.cwd(), 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req: any, file: any, cb: any) => {
    cb(null, uploadsDir);
  },
  filename: (req: any, file: any, cb: any) => {
    const ext = path.extname(file.originalname);
    const name = path.basename(file.originalname, ext);
    cb(null, `${name}-${Date.now()}${ext}`);
  },
});

const upload: Multer = multer({
  storage,
  limits: { fileSize: TEN_MB },
  fileFilter: safeFileFilter,
});

const uploadFile = asyncHandler(async (req: any, res: Response) => {
  const file = req.file;
  const userId = req.user.id;

  if (!file) {
    const error = new Error('No file provided');
    (error as any).statusCode = 400;
    throw error;
  }

  const fileData = {
    filename: file.filename,
    originalName: file.originalname,
    mimetype: file.mimetype,
    size: file.size,
    path: file.path,
    uploadedBy: userId,
  };

  const result = await fileService.saveFileMetadata(fileData);
  return res.status(201).json(result);
});

const getFile = asyncHandler(async (req: any, res: Response) => {
  const fileId = req.params.fileId;
  const file = await fileService.getFileMetadata(fileId);

  return res.download(file.path, file.originalName);
});

const deleteFile = asyncHandler(async (req: any, res: Response) => {
  const fileId = req.params.fileId;

  await fileService.deleteFileMetadata(fileId);
  return res.status(204).send();
});

const listUserFiles = asyncHandler(async (req: any, res: Response) => {
  const userId = req.user.id;

  const result = await fileService.getFilesByUser(userId);
  return res.status(200).json(result);
});

router.post('/upload', authenticateJWT, upload.single('file'), uploadFile);

router.get('/:fileId', getFile);

router.delete('/:fileId', authenticateJWT, deleteFile);

router.get('/user/files', authenticateJWT, listUserFiles);

export default router;

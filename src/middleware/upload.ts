import multer, { FileFilterCallback } from 'multer';
import path from 'path';
import { Request } from 'express';

const TEN_MB = 10 * 1024 * 1024;

const storage = multer.diskStorage({
  destination: './uploads/',
  filename: function (
    req: Request,
    file: Express.Multer.File,
    cb: (error: Error | null, filename: string) => void,
  ) {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(
      null,
      file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname),
    );
  },
});

const upload = multer({
  storage: storage,
  limits: { fileSize: TEN_MB },
  fileFilter: function (
    req: Request,
    file: Express.Multer.File,
    cb: FileFilterCallback,
  ) {
    checkFileType(file, cb);
  },
});

function checkFileType(
  file: Express.Multer.File,
  cb: FileFilterCallback,
): void {
  const filetypes = /jpeg|jpg|png|pdf|txt/;
  const extname = filetypes.test(path.extname(file.originalname).toLowerCase());
  const mimetype = filetypes.test(file.mimetype);

  if (mimetype || extname) {
    return cb(null, true);
  } else {
    cb(new Error('Error: Images, PDFs, and TXT only!'));
  }
}

export default upload;

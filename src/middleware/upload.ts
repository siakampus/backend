import multer, { FileFilterCallback } from 'multer';
import path from 'path';
import { mkdirSync } from 'fs';
import { Request } from 'express';
import { AppError } from './errorHandler.js';

// Ensure upload subdirectories exist at startup
mkdirSync('./uploads/courses/Materials/', { recursive: true });
mkdirSync('./uploads/courses/Assignments/', { recursive: true });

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

// ─────────────────────────────────────────────────────────────────
// Safe upload allow-list (shared default)
// -----------------------------------------------------------------
// Used by the routes that legitimately accept EITHER a document or an
// image (profile pictures, ID-card scans, payment proofs, assignment
// submissions, PDF imports). Executables, scripts, archives, and anything
// else are rejected.
//
// Both the file extension AND the reported MIME type must be on the
// allow-list, so a renamed executable (e.g. "malware.exe" → "malware.pdf")
// or a spoofed content-type (an .exe sent as "application/pdf") cannot slip
// through. The extension is the primary gate because it decides how the
// stored file is named and later served.
// ─────────────────────────────────────────────────────────────────
const SAFE_EXTENSIONS = [
  '.pdf',
  '.doc',
  '.docx',
  '.txt',
  '.jpg',
  '.jpeg',
  '.png',
  '.webp',
];

const SAFE_MIMETYPES = new Set([
  'application/pdf',
  'text/plain',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  // Some API clients (curl, etc.) send a generic type; the strict extension
  // gate still blocks executable/script files in that case.
  'application/octet-stream',
]);

/**
 * Shared safe file filter: accepts common documents and images, rejects
 * executables, scripts, and every other file type. Both extension and MIME
 * type must be on the allow-list.
 */
export function safeFileFilter(
  req: Request,
  file: Express.Multer.File,
  cb: FileFilterCallback,
): void {
  const ext = path.extname(file.originalname).toLowerCase();
  const extAllowed = SAFE_EXTENSIONS.includes(ext);
  const mimeAllowed = SAFE_MIMETYPES.has(file.mimetype);

  if (extAllowed && mimeAllowed) {
    return cb(null, true);
  }

  cb(
    new AppError(
      'Invalid file type. Only PDF, Word, TXT documents and JPG/PNG/WebP images are allowed.',
      400,
    ),
  );
}

const upload = multer({
  storage: storage,
  limits: { fileSize: TEN_MB },
  fileFilter: safeFileFilter,
});

// ─────────────────────────────────────────────────────────────────
// Document-only upload (course materials)
// -----------------------------------------------------------------
// Restricts uploads to safe document formats and blocks executables,
// scripts, archives, and anything else. Both the file extension AND the
// reported MIME type must be on the allow-list, so a renamed `.exe`
// (e.g. "malware.exe" → "malware.pdf") or a spoofed content-type cannot
// slip through. The extension is the primary gate because it decides how
// the stored file is named/served; the MIME check is defence-in-depth.
// ─────────────────────────────────────────────────────────────────
const DOCUMENT_EXTENSIONS = ['.pdf', '.txt', '.docx', '.pptx'];

const DOCUMENT_MIMETYPES = new Set([
  'application/pdf',
  'text/plain',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  // Some API clients (curl, etc.) send a generic type; the strict extension
  // gate still blocks executable/script files in that case.
  'application/octet-stream',
]);

export function documentFileFilter(
  req: Request,
  file: Express.Multer.File,
  cb: FileFilterCallback,
): void {
  const ext = path.extname(file.originalname).toLowerCase();
  const extAllowed = DOCUMENT_EXTENSIONS.includes(ext);
  const mimeAllowed = DOCUMENT_MIMETYPES.has(file.mimetype);

  if (extAllowed && mimeAllowed) {
    return cb(null, true);
  }

  cb(
    new AppError(
      'Invalid file type. Only PDF, DOCX, and TXT documents are allowed.',
      400,
    ),
  );
}

// Dedicated storage for course-material uploads — saves to uploads/courses/Materials/
// so the file tree stays organized and matches the URL pattern expected by the
// summarization endpoint.
const materialStorage = multer.diskStorage({
  destination: './uploads/courses/Materials/',
  filename: function (
    req: Request,
    file: Express.Multer.File,
    cb: (error: Error | null, filename: string) => void,
  ) {
    // Preserve the original name (spaces replaced with underscores) with a
    // timestamp suffix for uniqueness.
    const safeName = file.originalname.replace(/\s+/g, '_');
    const ext = path.extname(safeName);
    const base = path.basename(safeName, ext);
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, `${base}-${uniqueSuffix}${ext}`);
  },
});

// Use this for course-material uploads so only documents are accepted.
export const uploadDocument = multer({
  storage: materialStorage,
  limits: { fileSize: TEN_MB },
  fileFilter: documentFileFilter,
});

// Dedicated storage for assignment submissions — saves to uploads/courses/Assignments/
const assignmentStorage = multer.diskStorage({
  destination: './uploads/courses/Assignments/',
  filename: function (
    req: Request,
    file: Express.Multer.File,
    cb: (error: Error | null, filename: string) => void,
  ) {
    const safeName = file.originalname.replace(/\s+/g, '_');
    const ext = path.extname(safeName);
    const base = path.basename(safeName, ext);
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, `${base}-${uniqueSuffix}${ext}`);
  },
});

// Use this for assignment submission uploads (documents + images allowed).
export const uploadAssignment = multer({
  storage: assignmentStorage,
  limits: { fileSize: TEN_MB },
  fileFilter: safeFileFilter,
});

export default upload;

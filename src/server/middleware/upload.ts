import fs from 'fs';
import path from 'path';
import multer from 'multer';

const MAX_UPLOAD_SIZE_MB = Number(process.env.MAX_UPLOAD_SIZE_MB || 10);
export const MAX_UPLOAD_BYTES = MAX_UPLOAD_SIZE_MB * 1024 * 1024;

const documentsDir = path.resolve(process.cwd(), 'public/uploads/documents');
const catalogDir = path.resolve(process.cwd(), 'public/images/catalog');

for (const dir of [documentsDir, catalogDir]) {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

const documentAllowedMimeTypes = new Set([
  'application/pdf',
  'image/jpeg',
  'image/jpg',
  'image/png',
]);

const documentAllowedExtensions = new Set(['.pdf', '.jpg', '.jpeg', '.png']);

const catalogAllowedMimeTypes = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/svg+xml',
]);

const catalogAllowedExtensions = new Set(['.jpg', '.jpeg', '.png', '.webp', '.svg']);

function sanitizeFilename(originalName: string): string {
  const ext = path.extname(originalName).toLowerCase();
  const base = path
    .basename(originalName, ext)
    .replace(/[^a-zA-Z0-9_-]/g, '_')
    .slice(0, 60);
  return `${Date.now()}_${base}${ext}`;
}

export const uploadSurveyDocument = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, documentsDir),
    filename: (_req, file, cb) => cb(null, sanitizeFilename(file.originalname)),
  }),
  limits: {
    fileSize: MAX_UPLOAD_BYTES,
  },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (documentAllowedMimeTypes.has(file.mimetype) && documentAllowedExtensions.has(ext)) {
      cb(null, true);
    } else {
      cb(new Error('Format dokumen tidak didukung. Gunakan file PDF, JPG, atau PNG (maks. 10 MB).'));
    }
  },
});

export const uploadCatalogPhoto = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, catalogDir),
    filename: (_req, file, cb) => cb(null, sanitizeFilename(file.originalname)),
  }),
  limits: {
    fileSize: MAX_UPLOAD_BYTES,
  },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (catalogAllowedMimeTypes.has(file.mimetype) && catalogAllowedExtensions.has(ext)) {
      cb(null, true);
    } else {
      cb(new Error('Format foto katalog tidak didukung. Gunakan JPG, PNG, WEBP, atau SVG (maks. 10 MB).'));
    }
  },
});

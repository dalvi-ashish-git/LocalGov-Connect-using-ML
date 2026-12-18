import multer from 'multer';
import path from 'path';
import fs from 'fs';

function createUploader(subFolder) {
  const dir = path.join('uploads', subFolder);
  fs.mkdirSync(dir, { recursive: true });

  const storage = multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, dir),
    filename: (_req, file, cb) => {
      const safeName = file.originalname.replace(/[^a-zA-Z0-9.-]/g, '_');
      cb(null, `${Date.now()}-${safeName}`);
    },
  });

  return multer({ storage, limits: { fileSize: 10 * 1024 * 1024 } }); // 10 MB max
}

export const issueUpload = createUploader('issues');
export const profileUpload = createUploader('profiles');

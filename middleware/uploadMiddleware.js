const multer = require('multer');
const path = require('path');
const fs = require('fs');

const uploadDir = path.join(__dirname, '..', 'public', 'uploads');
fs.mkdirSync(uploadDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) => {
    const unique = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
    cb(null, `${unique}${path.extname(file.originalname).toLowerCase()}`);
  },
});

const allowed = /\.(jpg|jpeg|png|gif|pdf|doc|docx|ppt|pptx|xls|xlsx|mp4|webm|txt)$/i;
const fileFilter = (req, file, cb) => {
  if (allowed.test(path.extname(file.originalname))) return cb(null, true);
  cb(new Error('File type not allowed'));
};

const upload = multer({ storage, fileFilter, limits: { fileSize: 15 * 1024 * 1024 } });
const uploadSingle = (field = 'file') => upload.single(field);
const uploadAny = upload.any();

module.exports = { upload, uploadSingle, uploadAny, uploadDir };

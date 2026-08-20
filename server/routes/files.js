const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const db = require('../database');
const config = require('../config');
const { optionalToken } = require('../middleware/auth');

// Ensure upload directory exists
const uploadPath = path.resolve(__dirname, '../../', config.UPLOAD_DIR);
if (!fs.existsSync(uploadPath)) {
  fs.mkdirSync(uploadPath, { recursive: true });
}

// Multer storage config
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadPath);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    const ext = path.extname(file.originalname);
    cb(null, `${uniqueSuffix}${ext}`);
  }
});

const upload = multer({
  storage: storage,
  limits: { fileSize: 50 * 1024 * 1024 } // 50 MB max
});

// POST /api/files/upload
router.post('/upload', optionalToken, upload.single('file'), (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded.' });
    }

    const { roomCode, uploaderName } = req.body;
    if (!roomCode) {
      return res.status(400).json({ error: 'Room code is required.' });
    }

    const senderName = req.user ? req.user.name : (uploaderName || 'Guest User');
    const originalName = req.file.originalname;
    const filename = req.file.filename;
    const fileSize = req.file.size;
    const fileType = req.file.mimetype;

    const result = db.prepare(`
      INSERT INTO files (room_code, filename, original_name, file_size, file_type, uploaded_by)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(roomCode, filename, originalName, fileSize, fileType, senderName);

    const fileRecord = {
      id: result.lastInsertRowid,
      room_code: roomCode,
      filename,
      original_name: originalName,
      file_size: fileSize,
      file_type: fileType,
      uploaded_by: senderName,
      uploaded_at: new Date().toISOString(),
      downloadUrl: `/api/files/download/${result.lastInsertRowid}`
    };

    res.status(201).json({
      message: 'File uploaded successfully',
      file: fileRecord
    });
  } catch (error) {
    console.error('File upload error:', error);
    res.status(500).json({ error: 'File upload failed.' });
  }
});

// GET /api/files/room/:roomCode
router.get('/room/:roomCode', (req, res) => {
  try {
    const roomCode = req.params.roomCode;
    const files = db.prepare('SELECT * FROM files WHERE room_code = ? ORDER BY uploaded_at DESC').all(roomCode);
    
    const formattedFiles = files.map(f => ({
      ...f,
      downloadUrl: `/api/files/download/${f.id}`
    }));

    res.json({ files: formattedFiles });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch room files.' });
  }
});

// GET /api/files/download/:id
router.get('/download/:id', (req, res) => {
  try {
    const fileId = req.params.id;
    const fileRecord = db.prepare('SELECT * FROM files WHERE id = ?').get(fileId);

    if (!fileRecord) {
      return res.status(404).json({ error: 'File not found.' });
    }

    const filePath = path.join(uploadPath, fileRecord.filename);
    if (!fs.existsSync(filePath)) {
      return res.status(404).json({ error: 'File missing from storage.' });
    }

    res.download(filePath, fileRecord.original_name);
  } catch (error) {
    res.status(500).json({ error: 'Download failed.' });
  }
});

module.exports = router;

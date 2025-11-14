const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { v4: uuidv4 } = require('uuid');
const { extractZip, createZip } = require('../services/zipHandler');
const { processImages } = require('../services/seedream');

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, 'uploads/');
  },
  filename: (req, file, cb) => {
    const uniqueName = `${uuidv4()}-${file.originalname}`;
    cb(null, uniqueName);
  }
});

const upload = multer({
  storage: storage,
  fileFilter: (req, file, cb) => {
    if (file.mimetype === 'application/zip' ||
        file.mimetype === 'application/x-zip-compressed') {
      cb(null, true);
    } else {
      cb(new Error('Only ZIP files are allowed!'), false);
    }
  },
  limits: {
    fileSize: 50 * 1024 * 1024 // 50MB max
  }
});

// Upload and process endpoint
router.post('/upload', upload.single('zipFile'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }

    const { prompt } = req.body;
    if (!prompt) {
      return res.status(400).json({ error: 'Prompt is required' });
    }

    const jobId = uuidv4();
    const uploadPath = req.file.path;
    const extractPath = path.join(__dirname, '..', 'uploads', jobId);

    // Extract zip file
    const images = await extractZip(uploadPath, extractPath);

    if (images.length === 0) {
      return res.status(400).json({ error: 'No valid images found in ZIP file' });
    }

    // Sort images to maintain order
    images.sort();

    // Send job ID immediately
    res.json({
      jobId: jobId,
      message: 'Upload successful. Processing started.',
      imageCount: images.length
    });

    // Process images asynchronously
    const io = req.app.get('io');
    processImages(images, prompt, jobId, io).catch(err => {
      console.error('Error processing images:', err);
      io.emit('error', { jobId, error: err.message });
    });

    // Clean up uploaded zip
    fs.unlinkSync(uploadPath);

  } catch (error) {
    console.error('Upload error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Download processed images as ZIP
router.get('/download/:jobId', async (req, res) => {
  try {
    const { jobId } = req.params;
    const processedDir = path.join(__dirname, '..', 'processed', jobId);

    if (!fs.existsSync(processedDir)) {
      return res.status(404).json({ error: 'Job not found or not completed' });
    }

    const zipPath = await createZip(processedDir, jobId);

    res.download(zipPath, `processed-${jobId}.zip`, (err) => {
      if (err) {
        console.error('Download error:', err);
      }
      // Clean up zip file after download
      setTimeout(() => {
        if (fs.existsSync(zipPath)) {
          fs.unlinkSync(zipPath);
        }
      }, 5000);
    });

  } catch (error) {
    console.error('Download error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Get job status
router.get('/status/:jobId', (req, res) => {
  const { jobId } = req.params;
  const processedDir = path.join(__dirname, '..', 'processed', jobId);

  if (fs.existsSync(processedDir)) {
    const files = fs.readdirSync(processedDir);
    res.json({
      status: 'completed',
      processedCount: files.length,
      files: files
    });
  } else {
    res.json({
      status: 'processing',
      processedCount: 0
    });
  }
});

module.exports = router;

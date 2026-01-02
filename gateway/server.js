/**
 * Image Processing & Media Tools - Node.js API Gateway
 * Handles file uploads and proxies requests to Python backend
 */

import express from 'express';
import cors from 'cors';
import multer from 'multer';
import axios from 'axios';
import FormData from 'form-data';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import fs from 'fs';
import dotenv from 'dotenv';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3001;
const PYTHON_BACKEND = process.env.PYTHON_BACKEND || 'http://localhost:8000';

// Configure multer for file uploads
const storage = multer.memoryStorage();
const upload = multer({
  storage,
  limits: {
    fileSize: 100 * 1024 * 1024, // 100MB max
  },
  fileFilter: (req, file, cb) => {
    // Allow images and videos
    const allowedTypes = [
      'image/jpeg', 'image/png', 'image/gif', 'image/webp', 'image/bmp',
      'video/mp4', 'video/webm', 'video/quicktime', 'video/x-msvideo'
    ];
    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Invalid file type'), false);
    }
  }
});

// Middleware
app.use(cors({
  origin: ['http://localhost:5173', 'http://localhost:3000', 'http://127.0.0.1:5173'],
  methods: ['GET', 'POST', 'PUT', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));
app.use(express.json({ limit: '100mb' }));
app.use(express.urlencoded({ extended: true, limit: '100mb' }));

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'healthy', gateway: true });
});

// ==================== IMAGE PROCESSING ENDPOINTS ====================

// Remove background
app.post('/api/remove-bg', upload.single('file'), async (req, res) => {
  try {
    const formData = new FormData();
    formData.append('file', req.file.buffer, {
      filename: req.file.originalname,
      contentType: req.file.mimetype,
    });

    const response = await axios.post(`${PYTHON_BACKEND}/api/remove-bg`, formData, {
      headers: formData.getHeaders(),
      maxContentLength: Infinity,
      maxBodyLength: Infinity,
    });

    res.json(response.data);
  } catch (error) {
    console.error('Remove BG error:', error.message);
    res.status(500).json({
      success: false,
      error: error.response?.data?.detail || error.message
    });
  }
});

// Enhance image
app.post('/api/enhance', upload.single('file'), async (req, res) => {
  try {
    const formData = new FormData();
    formData.append('file', req.file.buffer, {
      filename: req.file.originalname,
      contentType: req.file.mimetype,
    });
    formData.append('operation', req.body.operation || 'sharpen');
    formData.append('intensity', req.body.intensity || '1.0');

    const response = await axios.post(`${PYTHON_BACKEND}/api/enhance`, formData, {
      headers: formData.getHeaders(),
      maxContentLength: Infinity,
      maxBodyLength: Infinity,
    });

    res.json(response.data);
  } catch (error) {
    console.error('Enhance error:', error.message);
    res.status(500).json({
      success: false,
      error: error.response?.data?.detail || error.message
    });
  }
});

// Get available filters
app.get('/api/filters', async (req, res) => {
  try {
    const response = await axios.get(`${PYTHON_BACKEND}/api/filters`);
    res.json(response.data);
  } catch (error) {
    console.error('Get filters error:', error.message);
    res.status(500).json({
      success: false,
      error: error.response?.data?.detail || error.message
    });
  }
});

// Apply filter
app.post('/api/filter', upload.single('file'), async (req, res) => {
  try {
    const formData = new FormData();
    formData.append('file', req.file.buffer, {
      filename: req.file.originalname,
      contentType: req.file.mimetype,
    });
    formData.append('filter_name', req.body.filter_name);
    formData.append('intensity', req.body.intensity || '1.0');

    const response = await axios.post(`${PYTHON_BACKEND}/api/filter`, formData, {
      headers: formData.getHeaders(),
      maxContentLength: Infinity,
      maxBodyLength: Infinity,
    });

    res.json(response.data);
  } catch (error) {
    console.error('Apply filter error:', error.message);
    res.status(500).json({
      success: false,
      error: error.response?.data?.detail || error.message
    });
  }
});

// Detect humans
app.post('/api/detect-human', upload.single('file'), async (req, res) => {
  try {
    const formData = new FormData();
    formData.append('file', req.file.buffer, {
      filename: req.file.originalname,
      contentType: req.file.mimetype,
    });

    const response = await axios.post(`${PYTHON_BACKEND}/api/detect-human`, formData, {
      headers: formData.getHeaders(),
      maxContentLength: Infinity,
      maxBodyLength: Infinity,
    });

    res.json(response.data);
  } catch (error) {
    console.error('Detect human error:', error.message);
    res.status(500).json({
      success: false,
      error: error.response?.data?.detail || error.message
    });
  }
});

// Remove object
app.post('/api/remove-object', upload.single('file'), async (req, res) => {
  try {
    const formData = new FormData();
    formData.append('file', req.file.buffer, {
      filename: req.file.originalname,
      contentType: req.file.mimetype,
    });
    formData.append('mask', req.body.mask);

    const response = await axios.post(`${PYTHON_BACKEND}/api/remove-object`, formData, {
      headers: formData.getHeaders(),
      maxContentLength: Infinity,
      maxBodyLength: Infinity,
    });

    res.json(response.data);
  } catch (error) {
    console.error('Remove object error:', error.message);
    res.status(500).json({
      success: false,
      error: error.response?.data?.detail || error.message
    });
  }
});

// Remove watermark from image
app.post('/api/remove-watermark', upload.single('file'), async (req, res) => {
  try {
    const formData = new FormData();
    formData.append('file', req.file.buffer, {
      filename: req.file.originalname,
      contentType: req.file.mimetype,
    });

    const response = await axios.post(`${PYTHON_BACKEND}/api/remove-watermark`, formData, {
      headers: formData.getHeaders(),
      maxContentLength: Infinity,
      maxBodyLength: Infinity,
    });

    res.json(response.data);
  } catch (error) {
    console.error('Remove watermark error:', error.message);
    res.status(500).json({
      success: false,
      error: error.response?.data?.detail || error.message
    });
  }
});

// ==================== MEDIA DOWNLOAD ENDPOINTS ====================

// Get media info
app.post('/api/media/info', async (req, res) => {
  try {
    const formData = new FormData();
    formData.append('url', req.body.url);

    const response = await axios.post(`${PYTHON_BACKEND}/api/media/info`, formData, {
      headers: formData.getHeaders(),
    });

    res.json(response.data);
  } catch (error) {
    console.error('Get media info error:', error.message);
    res.status(500).json({
      success: false,
      error: error.response?.data?.detail || error.message
    });
  }
});

// Download media
app.post('/api/media/download', async (req, res) => {
  try {
    console.log('Download request:', req.body);

    const formData = new FormData();
    formData.append('url', req.body.url);
    formData.append('format_type', req.body.format_type || 'video');
    formData.append('quality', req.body.quality || 'best');
    formData.append('remove_watermark', req.body.remove_watermark !== false ? 'true' : 'false');

    const response = await axios.post(`${PYTHON_BACKEND}/api/media/download`, formData, {
      headers: formData.getHeaders(),
      responseType: 'stream',
      maxContentLength: Infinity,
      maxBodyLength: Infinity,
      timeout: 600000, // 10 minutes timeout for large files
    });

    // Check if response is a file or JSON
    const contentType = response.headers['content-type'];
    console.log('Response content-type:', contentType);

    if (contentType && contentType.includes('application/json')) {
      // It's JSON data - could be error or base64 data
      let data = '';
      response.data.on('data', chunk => data += chunk);
      response.data.on('end', () => {
        try {
          const jsonData = JSON.parse(data);
          if (jsonData.success === false) {
            res.status(500).json(jsonData);
          } else {
            res.json(jsonData);
          }
        } catch (e) {
          res.status(500).json({ success: false, error: 'Invalid response from server' });
        }
      });
      response.data.on('error', (err) => {
        res.status(500).json({ success: false, error: err.message });
      });
    } else {
      // It's a file stream
      const contentDisposition = response.headers['content-disposition'];
      const filename = contentDisposition
        ?.match(/filename[^;=\n]*=(['"]?)([^'";\n]*)/)?.[2] || 'download.mp4';

      console.log('Streaming file:', filename);

      res.setHeader('Content-Type', contentType || 'video/mp4');
      res.setHeader('Content-Disposition', `attachment; filename="${encodeURIComponent(filename)}"`);

      if (response.headers['content-length']) {
        res.setHeader('Content-Length', response.headers['content-length']);
      }

      response.data.pipe(res);

      response.data.on('error', (err) => {
        console.error('Stream error:', err);
        if (!res.headersSent) {
          res.status(500).json({ success: false, error: err.message });
        }
      });
    }
  } catch (error) {
    console.error('Download media error:', error.message);
    const errorMessage = error.response?.data?.detail
      || error.response?.data?.error
      || error.message
      || 'Tải xuống thất bại';
    res.status(500).json({
      success: false,
      error: errorMessage
    });
  }
});

// Remove watermark from video
app.post('/api/video/remove-watermark', upload.single('file'), async (req, res) => {
  try {
    const formData = new FormData();
    formData.append('file', req.file.buffer, {
      filename: req.file.originalname,
      contentType: req.file.mimetype,
    });
    formData.append('watermark_position', req.body.watermark_position || 'auto');

    const response = await axios.post(`${PYTHON_BACKEND}/api/video/remove-watermark`, formData, {
      headers: formData.getHeaders(),
      responseType: 'stream',
      maxContentLength: Infinity,
      maxBodyLength: Infinity,
    });

    const filename = response.headers['content-disposition']
      ?.match(/filename="(.+)"/)?.[1] || 'processed.mp4';

    res.setHeader('Content-Type', 'video/mp4');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    response.data.pipe(res);
  } catch (error) {
    console.error('Video remove watermark error:', error.message);
    res.status(500).json({
      success: false,
      error: error.response?.data?.detail || error.message
    });
  }
});

// Boost video FPS using AI frame interpolation
app.post('/api/video/boost-fps', upload.single('file'), async (req, res) => {
  try {
    console.log('FPS Boost request, multiplier:', req.body.multiplier);

    const formData = new FormData();
    formData.append('file', req.file.buffer, {
      filename: req.file.originalname,
      contentType: req.file.mimetype,
    });
    formData.append('multiplier', req.body.multiplier || '2');

    const response = await axios.post(`${PYTHON_BACKEND}/api/video/boost-fps`, formData, {
      headers: formData.getHeaders(),
      responseType: 'stream',
      maxContentLength: Infinity,
      maxBodyLength: Infinity,
      timeout: 600000, // 10 minutes for video processing
    });

    const filename = response.headers['content-disposition']
      ?.match(/filename[^;=\n]*=(['"]?)([^'"\n;]*)/)?.[2] || 'fps_boosted.mp4';

    console.log('Streaming FPS boosted video:', filename);

    res.setHeader('Content-Type', 'video/mp4');
    res.setHeader('Content-Disposition', `attachment; filename="${encodeURIComponent(filename)}"`);

    if (response.headers['content-length']) {
      res.setHeader('Content-Length', response.headers['content-length']);
    }

    response.data.pipe(res);

    response.data.on('error', (err) => {
      console.error('FPS boost stream error:', err);
      if (!res.headersSent) {
        res.status(500).json({ success: false, error: err.message });
      }
    });
  } catch (error) {
    console.error('FPS boost error:', error.message);
    res.status(500).json({
      success: false,
      error: error.response?.data?.detail || error.message
    });
  }
});

// ==================== UTILITY ENDPOINTS ====================

// Download image from URL
app.post('/api/fetch-image', async (req, res) => {
  try {
    const { url } = req.body;

    const response = await axios.get(url, {
      responseType: 'arraybuffer',
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
      },
      timeout: 30000,
    });

    const base64 = Buffer.from(response.data).toString('base64');
    const contentType = response.headers['content-type'];

    res.json({
      success: true,
      image: base64,
      contentType,
    });
  } catch (error) {
    console.error('Fetch image error:', error.message);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// Error handling middleware
app.use((error, req, res, next) => {
  console.error('Server error:', error);

  if (error instanceof multer.MulterError) {
    if (error.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({
        success: false,
        error: 'File too large. Maximum size is 100MB.'
      });
    }
  }

  res.status(500).json({
    success: false,
    error: error.message || 'Internal server error'
  });
});

// Start server
app.listen(PORT, () => {
  console.log(`🚀 Gateway server running on http://localhost:${PORT}`);
  console.log(`📡 Proxying to Python backend: ${PYTHON_BACKEND}`);
});

const axios = require('axios');
const fs = require('fs');
const path = require('path');
const RateLimiter = require('../utils/rateLimiter');

const SEEDREAM_API_KEY = process.env.SEEDREAM_API_KEY;
const SEEDREAM_API_URL = process.env.SEEDREAM_API_URL || 'https://api.seedream.bytedance.com/v1/image-edit';
const IPM_LIMIT = parseInt(process.env.IPM_LIMIT) || 500;

// Initialize rate limiter
const rateLimiter = new RateLimiter(IPM_LIMIT);

/**
 * Process a single image with Seedream API
 * @param {string} imagePath - Path to image file
 * @param {string} prompt - Editing prompt
 * @returns {Promise<Buffer>} - Processed image buffer
 */
async function processSingleImage(imagePath, prompt) {
  await rateLimiter.acquire();

  try {
    const imageBuffer = fs.readFileSync(imagePath);
    const base64Image = imageBuffer.toString('base64');

    // Seedream API call
    const response = await axios.post(
      SEEDREAM_API_URL,
      {
        image: base64Image,
        prompt: prompt,
        model: 'seedream-model-4'
      },
      {
        headers: {
          'Authorization': `Bearer ${SEEDREAM_API_KEY}`,
          'Content-Type': 'application/json'
        },
        timeout: 60000, // 60 second timeout
        responseType: 'arraybuffer'
      }
    );

    // Handle different response formats
    let processedImageBuffer;

    if (response.headers['content-type'].includes('application/json')) {
      const jsonResponse = JSON.parse(response.data.toString());
      if (jsonResponse.image) {
        processedImageBuffer = Buffer.from(jsonResponse.image, 'base64');
      } else if (jsonResponse.url) {
        // Download from URL if provided
        const imageResponse = await axios.get(jsonResponse.url, { responseType: 'arraybuffer' });
        processedImageBuffer = Buffer.from(imageResponse.data);
      } else {
        throw new Error('Invalid API response format');
      }
    } else {
      // Direct image response
      processedImageBuffer = Buffer.from(response.data);
    }

    return processedImageBuffer;

  } catch (error) {
    if (error.response) {
      console.error('Seedream API Error:', error.response.status, error.response.data);
      throw new Error(`API Error: ${error.response.status} - ${error.response.statusText}`);
    } else if (error.request) {
      console.error('No response from Seedream API');
      throw new Error('No response from Seedream API');
    } else {
      console.error('Error setting up request:', error.message);
      throw error;
    }
  }
}

/**
 * Process multiple images
 * @param {Array<string>} imagePaths - Array of image paths
 * @param {string} prompt - Editing prompt
 * @param {string} jobId - Job ID for tracking
 * @param {Object} io - Socket.io instance
 */
async function processImages(imagePaths, prompt, jobId, io) {
  const processedDir = path.join(__dirname, '..', 'processed', jobId);

  if (!fs.existsSync(processedDir)) {
    fs.mkdirSync(processedDir, { recursive: true });
  }

  const totalImages = imagePaths.length;
  let processedCount = 0;

  io.emit('processing-started', {
    jobId,
    totalImages,
    message: 'Processing started...'
  });

  for (const imagePath of imagePaths) {
    try {
      const fileName = path.basename(imagePath);

      io.emit('processing-image', {
        jobId,
        currentImage: fileName,
        progress: Math.round((processedCount / totalImages) * 100)
      });

      console.log(`Processing image ${processedCount + 1}/${totalImages}: ${fileName}`);

      const processedBuffer = await processSingleImage(imagePath, prompt);

      // Save processed image with same name
      const outputPath = path.join(processedDir, fileName);
      fs.writeFileSync(outputPath, processedBuffer);

      processedCount++;

      // Emit progress update with image URL
      io.emit('image-processed', {
        jobId,
        fileName,
        imageUrl: `/processed/${jobId}/${fileName}`,
        progress: Math.round((processedCount / totalImages) * 100),
        processedCount,
        totalImages
      });

      console.log(`Processed ${fileName} (${processedCount}/${totalImages})`);

    } catch (error) {
      console.error(`Error processing ${path.basename(imagePath)}:`, error.message);

      io.emit('image-error', {
        jobId,
        fileName: path.basename(imagePath),
        error: error.message
      });
    }
  }

  // Clean up extracted images
  const extractDir = path.dirname(imagePaths[0]);
  if (fs.existsSync(extractDir)) {
    fs.rmSync(extractDir, { recursive: true, force: true });
  }

  io.emit('processing-complete', {
    jobId,
    totalImages,
    processedCount,
    message: 'All images processed successfully!'
  });

  console.log(`Job ${jobId} completed: ${processedCount}/${totalImages} images processed`);
}

module.exports = {
  processSingleImage,
  processImages
};

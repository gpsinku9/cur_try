const AdmZip = require('adm-zip');
const fs = require('fs');
const path = require('path');

/**
 * Extract images from zip file
 * @param {string} zipPath - Path to zip file
 * @param {string} extractPath - Path to extract to
 * @returns {Promise<Array>} - Array of image file paths
 */
async function extractZip(zipPath, extractPath) {
  return new Promise((resolve, reject) => {
    try {
      const zip = new AdmZip(zipPath);
      const zipEntries = zip.getEntries();

      // Create extraction directory
      if (!fs.existsSync(extractPath)) {
        fs.mkdirSync(extractPath, { recursive: true });
      }

      const images = [];
      const imageExtensions = ['.jpg', '.jpeg', '.png', '.webp', '.bmp'];

      zipEntries.forEach(entry => {
        if (!entry.isDirectory) {
          const ext = path.extname(entry.entryName).toLowerCase();
          if (imageExtensions.includes(ext)) {
            const fileName = path.basename(entry.entryName);
            const filePath = path.join(extractPath, fileName);

            // Extract file
            fs.writeFileSync(filePath, entry.getData());
            images.push(filePath);
          }
        }
      });

      resolve(images);
    } catch (error) {
      reject(error);
    }
  });
}

/**
 * Create zip file from processed images
 * @param {string} sourceDir - Directory containing processed images
 * @param {string} jobId - Job ID for naming
 * @returns {Promise<string>} - Path to created zip file
 */
async function createZip(sourceDir, jobId) {
  return new Promise((resolve, reject) => {
    try {
      const zip = new AdmZip();
      const files = fs.readdirSync(sourceDir);

      files.forEach(file => {
        const filePath = path.join(sourceDir, file);
        if (fs.statSync(filePath).isFile()) {
          zip.addLocalFile(filePath);
        }
      });

      const zipPath = path.join(__dirname, '..', 'processed', `${jobId}.zip`);
      zip.writeZip(zipPath);

      resolve(zipPath);
    } catch (error) {
      reject(error);
    }
  });
}

/**
 * Clean up temporary files
 * @param {string} dirPath - Directory to clean up
 */
function cleanup(dirPath) {
  if (fs.existsSync(dirPath)) {
    fs.rmSync(dirPath, { recursive: true, force: true });
  }
}

module.exports = {
  extractZip,
  createZip,
  cleanup
};

// Configuration
const API_URL = window.location.origin;
let socket;
let currentJobId = null;

// DOM Elements
const uploadSection = document.getElementById('uploadSection');
const processingSection = document.getElementById('processingSection');
const resultsSection = document.getElementById('resultsSection');
const uploadForm = document.getElementById('uploadForm');
const zipFileInput = document.getElementById('zipFile');
const fileNameLabel = document.getElementById('fileName');
const promptInput = document.getElementById('prompt');
const uploadBtn = document.getElementById('uploadBtn');
const progressFill = document.getElementById('progressFill');
const progressText = document.getElementById('progressText');
const statusText = document.getElementById('statusText');
const imagesGrid = document.getElementById('imagesGrid');
const downloadAllBtn = document.getElementById('downloadAllBtn');
const processNewBtn = document.getElementById('processNewBtn');
const toast = document.getElementById('toast');

// Initialize Socket.IO
function initializeSocket() {
  socket = io(API_URL);

  socket.on('connect', () => {
    console.log('Connected to server');
  });

  socket.on('processing-started', (data) => {
    console.log('Processing started:', data);
    updateStatus(`Processing ${data.totalImages} images...`, 0);
  });

  socket.on('processing-image', (data) => {
    console.log('Processing image:', data);
    updateStatus(`Processing: ${data.currentImage}`, data.progress);
  });

  socket.on('image-processed', (data) => {
    console.log('Image processed:', data);
    updateStatus(`Processed ${data.processedCount}/${data.totalImages} images`, data.progress);
    addProcessedImage(data.fileName, data.imageUrl);
  });

  socket.on('image-error', (data) => {
    console.error('Image error:', data);
    showToast(`Error processing ${data.fileName}: ${data.error}`, 'error');
  });

  socket.on('processing-complete', (data) => {
    console.log('Processing complete:', data);
    updateStatus('All images processed!', 100);
    setTimeout(() => {
      showResults();
    }, 1000);
    showToast(`Successfully processed ${data.processedCount}/${data.totalImages} images!`, 'success');
  });

  socket.on('error', (data) => {
    console.error('Socket error:', data);
    showToast(`Error: ${data.error}`, 'error');
    resetToUpload();
  });
}

// File input handling
zipFileInput.addEventListener('change', (e) => {
  const file = e.target.files[0];
  if (file) {
    fileNameLabel.textContent = file.name;
    fileNameLabel.parentElement.classList.add('active');
  } else {
    fileNameLabel.textContent = 'Choose ZIP File';
    fileNameLabel.parentElement.classList.remove('active');
  }
});

// Form submission
uploadForm.addEventListener('submit', async (e) => {
  e.preventDefault();

  const zipFile = zipFileInput.files[0];
  const prompt = promptInput.value.trim();

  if (!zipFile) {
    showToast('Please select a ZIP file', 'error');
    return;
  }

  if (!prompt) {
    showToast('Please enter an editing prompt', 'error');
    return;
  }

  // Prepare form data
  const formData = new FormData();
  formData.append('zipFile', zipFile);
  formData.append('prompt', prompt);

  // Disable form
  uploadBtn.disabled = true;
  uploadBtn.innerHTML = '<div class="spinner"></div><span>Uploading...</span>';

  try {
    const response = await fetch(`${API_URL}/api/upload`, {
      method: 'POST',
      body: formData
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || 'Upload failed');
    }

    currentJobId = data.jobId;
    showToast(`Upload successful! Processing ${data.imageCount} images...`, 'success');
    showProcessing();

  } catch (error) {
    console.error('Upload error:', error);
    showToast(`Upload failed: ${error.message}`, 'error');
    uploadBtn.disabled = false;
    uploadBtn.innerHTML = '<span>Process Images</span>';
  }
});

// Download all button
downloadAllBtn.addEventListener('click', () => {
  if (currentJobId) {
    window.location.href = `${API_URL}/api/download/${currentJobId}`;
    showToast('Downloading ZIP file...', 'info');
  }
});

// Process new button
processNewBtn.addEventListener('click', () => {
  resetToUpload();
});

// UI State Management
function showProcessing() {
  uploadSection.classList.add('hidden');
  processingSection.classList.remove('hidden');
  resultsSection.classList.add('hidden');
}

function showResults() {
  uploadSection.classList.add('hidden');
  processingSection.classList.add('hidden');
  resultsSection.classList.remove('hidden');
}

function resetToUpload() {
  uploadSection.classList.remove('hidden');
  processingSection.classList.add('hidden');
  resultsSection.classList.add('hidden');

  // Reset form
  uploadForm.reset();
  fileNameLabel.textContent = 'Choose ZIP File';
  fileNameLabel.parentElement.classList.remove('active');
  uploadBtn.disabled = false;
  uploadBtn.innerHTML = '<span>Process Images</span>';

  // Clear results
  imagesGrid.innerHTML = '';
  currentJobId = null;

  // Reset progress
  updateStatus('Initializing...', 0);
}

function updateStatus(message, progress) {
  statusText.textContent = message;
  progressText.textContent = `${progress}%`;
  progressFill.style.width = `${progress}%`;
}

function addProcessedImage(fileName, imageUrl) {
  const imageCard = document.createElement('div');
  imageCard.className = 'image-card';

  imageCard.innerHTML = `
    <img src="${imageUrl}" alt="${fileName}" loading="lazy">
    <div class="image-card-footer">
      <span class="image-name" title="${fileName}">${fileName}</span>
      <button class="download-btn" onclick="downloadImage('${imageUrl}', '${fileName}')" title="Download">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
          <polyline points="7 10 12 15 17 10"></polyline>
          <line x1="12" y1="15" x2="12" y2="3"></line>
        </svg>
      </button>
    </div>
  `;

  imagesGrid.appendChild(imageCard);
}

function downloadImage(imageUrl, fileName) {
  const link = document.createElement('a');
  link.href = imageUrl;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  showToast(`Downloading ${fileName}...`, 'info');
}

function showToast(message, type = 'info') {
  toast.textContent = message;
  toast.className = `toast ${type}`;
  toast.classList.remove('hidden');

  setTimeout(() => {
    toast.classList.add('hidden');
  }, 4000);
}

// Initialize on page load
document.addEventListener('DOMContentLoaded', () => {
  initializeSocket();
  console.log('Application initialized');
});

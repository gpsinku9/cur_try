# Seedream Gemstone Image Processor

A full-featured backend and frontend application for processing gemstone images using ByteDance's Seedream Model 4. The application handles batch image processing with rate limiting, real-time progress updates, and convenient download options.

## Features

### Backend
- **ZIP File Upload & Processing**: Upload ZIP files containing multiple gemstone images
- **Seedream API Integration**: Leverages Seedream Model 4 for advanced image editing
- **Rate Limiting**: Respects IPM (Images Per Minute) limit of 500
- **Real-time Updates**: WebSocket-based progress tracking
- **Batch Download**: Download all processed images as a ZIP file
- **Individual Downloads**: Download processed images one by one

### Frontend
- **Clean, Modern UI**: Sleek interface built with HTML, CSS, and JavaScript
- **Real-time Progress**: Live progress bar and status updates
- **Image Gallery**: Display processed images as they complete
- **Responsive Design**: Works on desktop and mobile devices

## Project Structure

```
.
├── server.js              # Main Express server
├── package.json           # Dependencies
├── .env.example           # Environment variables template
├── routes/
│   └── api.js            # API routes (upload, download, status)
├── services/
│   ├── seedream.js       # Seedream API integration
│   └── zipHandler.js     # ZIP file processing
├── utils/
│   └── rateLimiter.js    # Rate limiting implementation
├── public/               # Frontend files
│   ├── index.html        # Main HTML page
│   ├── styles.css        # Styling
│   └── script.js         # Frontend JavaScript
├── uploads/              # Temporary upload storage (auto-created)
└── processed/            # Processed images storage (auto-created)
```

## Installation

1. **Install Dependencies**
```bash
npm install
```

2. **Configure Environment Variables**
```bash
cp .env.example .env
```

Edit `.env` and add your Seedream API credentials:
```env
SEEDREAM_API_KEY=your_api_key_here
SEEDREAM_API_URL=https://api.seedream.bytedance.com/v1/image-edit
PORT=3000
IPM_LIMIT=500
```

3. **Start the Server**
```bash
npm start
```

Or for development with auto-reload:
```bash
npm run dev
```

4. **Access the Application**
Open your browser and navigate to:
```
http://localhost:3000
```

## Usage

### Preparing Your Images

1. Create a ZIP file containing your gemstone images
2. Name images appropriately (e.g., `top_view.jpg`, `back_view.jpg`, `side_view.jpg`)
3. Images will be processed in alphabetical order

### Processing Workflow

1. **Upload**: Select your ZIP file and enter an editing prompt
2. **Processing**: Watch real-time progress as images are processed
3. **Review**: View processed images as they complete
4. **Download**: Download individual images or all images as a ZIP

### Example Prompts

- "Enhance the colors and increase brightness while maintaining natural appearance"
- "Remove background and make gemstone pop with better contrast"
- "Apply professional jewelry photography enhancement"
- "Increase clarity and sharpness for product listing"

## API Endpoints

### POST `/api/upload`
Upload and process images
- **Body**: `multipart/form-data`
  - `zipFile`: ZIP file containing images
  - `prompt`: Editing prompt for Seedream
- **Response**: `{ jobId, message, imageCount }`

### GET `/api/download/:jobId`
Download all processed images as ZIP
- **Response**: ZIP file download

### GET `/api/status/:jobId`
Get processing status
- **Response**: `{ status, processedCount, files }`

## WebSocket Events

### Client → Server
- `connection`: Establish connection

### Server → Client
- `processing-started`: Processing has begun
- `processing-image`: Currently processing an image
- `image-processed`: Image completed with download URL
- `image-error`: Error processing specific image
- `processing-complete`: All images processed
- `error`: General error occurred

## Rate Limiting

The application implements intelligent rate limiting to respect Seedream's IPM limit:
- Maximum 500 images per minute
- Automatic queuing of excess requests
- Dynamic wait time calculation
- No request dropping

## Technical Details

### Backend Stack
- **Node.js** with Express
- **Socket.IO** for real-time communication
- **Multer** for file uploads
- **AdmZip** for ZIP handling
- **Axios** for API requests

### Frontend Stack
- **Vanilla JavaScript** (no frameworks)
- **Socket.IO Client** for real-time updates
- **CSS Grid** for responsive layout
- **Modern ES6+** features

### Security Considerations
- File type validation (ZIP only)
- File size limits (50MB)
- Automatic cleanup of temporary files
- Environment variable protection

## Troubleshooting

### Images Not Processing
- Check Seedream API credentials in `.env`
- Verify API endpoint URL is correct
- Check server logs for error messages

### Rate Limit Errors
- Ensure IPM_LIMIT is set correctly
- Monitor rate limiter status in logs
- Reduce batch size if needed

### Upload Failures
- Check ZIP file is valid
- Verify images are in supported formats (JPG, PNG, WebP)
- Ensure file size is under 50MB

## Development

### Adding Features
1. Backend changes: Modify files in `routes/`, `services/`, or `utils/`
2. Frontend changes: Edit files in `public/`
3. Test thoroughly with various image sets

### Environment Variables
- `SEEDREAM_API_KEY`: Your Seedream API key
- `SEEDREAM_API_URL`: Seedream API endpoint
- `PORT`: Server port (default: 3000)
- `IPM_LIMIT`: Images per minute limit (default: 500)

## License

MIT License - Feel free to use and modify for your needs.

## Support

For issues or questions:
1. Check the troubleshooting section
2. Review server logs
3. Verify API credentials
4. Test with smaller image sets

---

Built with ❤️ for gemstone image processing

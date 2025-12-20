# CreatorFlow Viral Script Engine

🚀 **AI-powered Instagram Reel analysis and viral script generation**

A Node.js backend that receives Instagram Reel URLs, analyzes the video's visual and audio structure using Google Gemini 1.5 Flash, and generates new scripts matching the viral format.

## Features

- 📹 **Video Download**: Downloads Instagram Reels using RapidAPI
- 🤖 **AI Analysis**: Uses Google Gemini 1.5 Flash for multimodal video analysis
- 📝 **Script Generation**: Creates production-ready scripts with visual cues
- 💬 **ManyChat Integration**: Sends generated scripts directly to users
- 🔒 **Security**: API token authentication, rate limiting, and input validation
- 🐳 **Docker Ready**: Lightweight production Dockerfile included

## Quick Start

### Prerequisites

- Node.js 18+
- RapidAPI Key (for Instagram video downloads)
- Google Gemini API key
- ManyChat API key

### Installation

```bash
# Clone the repository
git clone <your-repo-url>
cd creatorflow-backend

# Install dependencies
npm install

# Copy environment file and add your keys
cp .env.example .env
```

### Configuration

Edit `.env` with your credentials:

```env
# Security
API_SECRET=your_secure_random_token

# Google Gemini API
GEMINI_API_KEY=your_gemini_api_key

# ManyChat Integration
MANYCHAT_API_KEY=your_manychat_api_key

# RapidAPI - Instagram Downloader
RAPIDAPI_KEY=your_rapidapi_key
RAPIDAPI_HOST=instagram-downloader-download-instagram-videos-stories.p.rapidapi.com

# File Processing (optional)
MAX_FILE_SIZE_MB=50
DOWNLOAD_TIMEOUT_MS=30000
```

### Getting Your RapidAPI Key

1. Go to [RapidAPI](https://rapidapi.com/)
2. Create an account or sign in
3. Search for "Instagram Downloader" APIs
4. Subscribe to an API (many have free tiers)
5. Copy your `X-RapidAPI-Key` from the API dashboard
6. Note the `X-RapidAPI-Host` value for your chosen API

### Running Locally

```bash
# Development mode (with auto-reload)
npm run dev

# Production mode
npm start
```

### Using Docker

```bash
# Build the image
docker build -t creatorflow .

# Run the container
docker run -p 3000:3000 --env-file .env creatorflow
```

## API Reference

### `POST /api/v1/generate`

Generate a viral script from an Instagram Reel.

**Headers:**
```
Content-Type: application/json
X-API-SECRET: your_api_secret_token
```

**Request Body:**
```json
{
  "reel_url": "https://www.instagram.com/reel/Cw...",
  "idea": "How to save money as a student",
  "user_id": "123456789"
}
```

**Response:**
```json
{
  "status": "success",
  "message": "Script generation started. You will receive it shortly!"
}
```

### `GET /health`

Health check endpoint.

**Response:**
```json
{
  "status": "ok",
  "message": "CreatorFlow API is running",
  "timestamp": "2024-01-15T10:30:00.000Z"
}
```

## Folder Structure

```
/creatorflow-backend
├── Dockerfile
├── .dockerignore
├── .env.example
├── .gitignore
├── package.json
├── README.md
├── downloads/           # Temporary video storage
└── src/
    ├── app.js           # Express server setup
    ├── controllers/
    │   └── script.controller.js
    ├── services/
    │   ├── gemini.service.js
    │   ├── manychat.service.js
    │   └── video.service.js
    ├── routes/
    │   └── script.routes.js
    └── utils/
        ├── cleanup.js
        └── validators.js
```

## Environment Variables

| Variable | Required | Description |
|----------|----------|-------------|
| `PORT` | No | Server port (default: 3000) |
| `NODE_ENV` | No | Environment (development/production) |
| `API_SECRET` | Yes | Secret token for API authentication |
| `GEMINI_API_KEY` | Yes | Google Gemini API key |
| `MANYCHAT_API_KEY` | Yes | ManyChat API key for sending messages |
| `RAPIDAPI_KEY` | Yes | RapidAPI subscription key |
| `RAPIDAPI_HOST` | No | RapidAPI host (has default value) |
| `MAX_FILE_SIZE_MB` | No | Maximum video file size (default: 50) |
| `DOWNLOAD_TIMEOUT_MS` | No | Download timeout in ms (default: 30000) |

## Deployment

### Render.com

1. Create a new Web Service
2. Connect your GitHub repository
3. Set build command: (leave default for Docker)
4. Add environment variables:
   - `API_SECRET`
   - `GEMINI_API_KEY`
   - `MANYCHAT_API_KEY`
   - `RAPIDAPI_KEY`
   - `RAPIDAPI_HOST`
5. Deploy!

### Railway.app

1. Create new project
2. Deploy from GitHub
3. Add environment variables
4. Railway auto-detects Dockerfile

## ManyChat Setup

1. In ManyChat, create an External Request action
2. Set URL to: `https://your-app.onrender.com/api/v1/generate`
3. Set Method to: `POST`
4. Add Header: `X-API-SECRET: your_api_secret`
5. Add Body with user fields for `reel_url`, `idea`, and `user_id`

## Security Considerations

- Never commit `.env` file to git
- Use a strong, random API secret
- Rate limiting is configured (100 requests per 15 minutes)
- Input validation prevents invalid URLs
- All API keys are stored as environment variables

## Troubleshooting

### "I couldn't access that video"
- Ensure the Instagram account is public
- Check if the URL is a valid Reel link
- Verify your RapidAPI key is valid and has remaining quota

### "Server is busy"
- You've hit Gemini API rate limits
- Wait 1 minute and try again

### "Download timeout"
- Video may be too large
- Try with a shorter Reel
- Check your internet connection

### "Invalid RapidAPI key"
- Verify your RAPIDAPI_KEY in environment variables
- Check if your RapidAPI subscription is active
- Ensure you haven't exceeded the API quota

### "Unable to extract video URL"
- The RapidAPI response format may have changed
- Check the console logs for the actual response structure
- Update the `extractVideoUrl` function if needed

## API Response Structure

The video service includes a robust `extractVideoUrl` function that handles multiple common response formats from RapidAPI Instagram downloaders:

- `data.media`
- `data.url`
- `data.download_link`
- `data.video_url`
- Array responses: `data[0].url`
- Nested responses: `data.data.url`

If your API returns a different structure, check the console logs and update the extraction logic accordingly.

## License

ISC

---

Built with ❤️ for content creators

/**
 * Video Service
 * 
 * Handles video downloading from Instagram using RapidAPI
 * 
 * Dependencies:
 * - axios: For HTTP requests to RapidAPI and downloading video streams
 * 
 * Environment Variables Required:
 * - RAPIDAPI_KEY: Your RapidAPI subscription key
 * - RAPIDAPI_HOST: The RapidAPI host for Instagram downloader
 */

const axios = require('axios');
const path = require('path');
const fs = require('fs');

// Configuration
const DOWNLOADS_DIR = path.join(__dirname, '..', '..', 'downloads');
const MAX_FILE_SIZE_MB = parseInt(process.env.MAX_FILE_SIZE_MB) || 50;
const DOWNLOAD_TIMEOUT_MS = parseInt(process.env.DOWNLOAD_TIMEOUT_MS) || 30000;

// RapidAPI Configuration
const RAPIDAPI_KEY = process.env.RAPIDAPI_KEY;
const RAPIDAPI_HOST = process.env.RAPIDAPI_HOST || 'instagram-downloader-download-instagram-videos-stories.p.rapidapi.com';

/**
 * Generate a unique filename for the downloaded video
 * @returns {string} Unique filename
 */
function generateUniqueFilename() {
    const timestamp = Date.now();
    const randomId = Math.random().toString(36).substring(2, 8);
    return `reel_${timestamp}_${randomId}.mp4`;
}

/**
 * Extract the direct video URL from RapidAPI response
 * 
 * Different APIs may return the URL in different fields.
 * This function checks multiple possible locations.
 * 
 * @param {object} data - The API response data
 * @returns {string|null} - The direct video URL or null if not found
 */
function extractVideoUrl(data) {
    // Try different possible response structures
    // Adjust these based on your specific RapidAPI endpoint's response format
    
    // Common patterns in Instagram downloader APIs:
    if (data.media) {
        return data.media;
    }
    
    if (data.url) {
        return data.url;
    }
    
    if (data.download_link) {
        return data.download_link;
    }
    
    if (data.video_url) {
        return data.video_url;
    }
    
    // If response is an array (some APIs return array of media)
    if (Array.isArray(data) && data.length > 0) {
        const firstItem = data[0];
        return firstItem.url || firstItem.media || firstItem.download_link || firstItem.video_url;
    }
    
    // Check nested data structure
    if (data.data) {
        if (typeof data.data === 'string') {
            return data.data;
        }
        if (data.data.url) {
            return data.data.url;
        }
        if (data.data.video_url) {
            return data.data.video_url;
        }
        if (Array.isArray(data.data) && data.data.length > 0) {
            return data.data[0].url || data.data[0].video_url;
        }
    }
    
    // Check result field
    if (data.result) {
        if (typeof data.result === 'string') {
            return data.result;
        }
        if (data.result.url) {
            return data.result.url;
        }
    }
    
    return null;
}

/**
 * Download a video from Instagram using RapidAPI
 * 
 * @param {string} reelUrl - The Instagram Reel URL
 * @returns {Promise<string>} - Path to the downloaded video file
 * @throws {Error} - If download fails
 */
async function downloadVideo(reelUrl) {
    // Validate RapidAPI credentials
    if (!RAPIDAPI_KEY) {
        throw new Error('Download failed: RAPIDAPI_KEY environment variable is not set');
    }

    // Ensure downloads directory exists
    if (!fs.existsSync(DOWNLOADS_DIR)) {
        fs.mkdirSync(DOWNLOADS_DIR, { recursive: true });
    }

    const filename = generateUniqueFilename();
    const outputPath = path.join(DOWNLOADS_DIR, filename);

    console.log(`📥 Starting download: ${reelUrl}`);
    console.log(`📁 Output path: ${outputPath}`);

    try {
        // ==================================================================
        // STEP 1: Get the direct video URL from RapidAPI
        // ==================================================================
        console.log('🔗 Fetching video URL from RapidAPI...');
        
        const apiResponse = await axios.get(
            'https://instagram-downloader-download-instagram-videos-stories.p.rapidapi.com/index',
            {
                params: { url: reelUrl },
                headers: {
                    'x-rapidapi-key': RAPIDAPI_KEY,
                    'x-rapidapi-host': RAPIDAPI_HOST
                },
                timeout: DOWNLOAD_TIMEOUT_MS
            }
        );

        // Extract the video URL from response
        const videoUrl = extractVideoUrl(apiResponse.data);

        if (!videoUrl) {
            console.error('❌ API Response structure:', JSON.stringify(apiResponse.data, null, 2));
            throw new Error('Download failed: Unable to extract video URL from API response. Check the API response structure.');
        }

        console.log(`✅ Got video URL: ${videoUrl.substring(0, 80)}...`);

        // ==================================================================
        // STEP 2: Download the video file as a stream
        // ==================================================================
        console.log('⬇️  Downloading video file...');

        const videoResponse = await axios({
            method: 'GET',
            url: videoUrl,
            responseType: 'stream',
            timeout: DOWNLOAD_TIMEOUT_MS,
            headers: {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
            }
        });

        // Create write stream and pipe the video data
        const writer = fs.createWriteStream(outputPath);

        await new Promise((resolve, reject) => {
            videoResponse.data.pipe(writer);
            
            let error = null;
            
            writer.on('error', (err) => {
                error = err;
                writer.close();
                reject(err);
            });
            
            writer.on('close', () => {
                if (!error) {
                    resolve();
                }
            });
        });

        // ==================================================================
        // STEP 3: Verify the downloaded file
        // ==================================================================

        // Check if file exists
        if (!fs.existsSync(outputPath)) {
            throw new Error('Download failed: Video file not created');
        }

        // Check file size
        const stats = fs.statSync(outputPath);
        const fileSizeMB = stats.size / (1024 * 1024);
        console.log(`📊 Downloaded file size: ${fileSizeMB.toFixed(2)} MB`);

        if (stats.size === 0) {
            fs.unlinkSync(outputPath);
            throw new Error('Download failed: Downloaded file is empty');
        }

        if (fileSizeMB > MAX_FILE_SIZE_MB) {
            fs.unlinkSync(outputPath);
            throw new Error(`File too large: ${fileSizeMB.toFixed(2)}MB exceeds ${MAX_FILE_SIZE_MB}MB limit`);
        }

        console.log(`✅ Video downloaded successfully: ${outputPath}`);
        return outputPath;

    } catch (error) {
        // Clean up partial download if it exists
        if (fs.existsSync(outputPath)) {
            try {
                fs.unlinkSync(outputPath);
            } catch (cleanupError) {
                console.error('Failed to cleanup partial download:', cleanupError.message);
            }
        }

        // Handle specific error types
        if (error.response) {
            // RapidAPI returned an error response
            const status = error.response.status;
            const data = error.response.data;

            if (status === 401 || status === 403) {
                throw new Error('Download failed: Invalid RapidAPI key or subscription expired');
            }
            if (status === 429) {
                throw new Error('Download failed: API rate limit exceeded. Please try again later');
            }
            if (status === 404) {
                throw new Error('Download failed: Video not found. Please check the URL');
            }
            if (status === 500) {
                throw new Error('Download failed: RapidAPI server error. Please try again');
            }
            
            throw new Error(`Download failed: API returned status ${status} - ${JSON.stringify(data)}`);
        }

        if (error.code === 'ECONNABORTED' || error.message.includes('timeout')) {
            throw new Error(`Download timeout: exceeded ${DOWNLOAD_TIMEOUT_MS}ms`);
        }

        if (error.code === 'ENOTFOUND') {
            throw new Error('Download failed: Unable to reach RapidAPI. Check your internet connection');
        }

        // Re-throw with context if it's already our error
        if (error.message.startsWith('Download failed')) {
            throw error;
        }

        throw new Error(`Download failed: ${error.message}`);
    }
}

/**
 * Get video metadata from Instagram
 * 
 * Note: This functionality may be limited with RapidAPI compared to yt-dlp.
 * The API may not provide detailed metadata.
 * 
 * @param {string} reelUrl - The Instagram Reel URL
 * @returns {Promise<object>} - Video metadata
 */
async function getVideoInfo(reelUrl) {
    if (!RAPIDAPI_KEY) {
        throw new Error('RAPIDAPI_KEY environment variable is not set');
    }

    try {
        const response = await axios.get(
            'https://instagram-downloader-download-instagram-videos-stories.p.rapidapi.com/index',
            {
                params: { url: reelUrl },
                headers: {
                    'x-rapidapi-key': RAPIDAPI_KEY,
                    'x-rapidapi-host': RAPIDAPI_HOST
                },
                timeout: DOWNLOAD_TIMEOUT_MS
            }
        );

        return response.data;
    } catch (error) {
        throw new Error(`Failed to get video info: ${error.message}`);
    }
}

module.exports = {
    downloadVideo,
    getVideoInfo
};

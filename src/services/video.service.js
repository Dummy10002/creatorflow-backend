/**
 * Video Service
 * 
 * Handles video downloading from Instagram using RapidAPI (instagram120)
 * 
 * Dependencies:
 * - axios: For HTTP requests to RapidAPI and downloading video streams
 * 
 * Environment Variables Required:
 * - RAPIDAPI_KEY: Your RapidAPI subscription key
 * - RAPIDAPI_HOST: The RapidAPI host (instagram120.p.rapidapi.com)
 */

const axios = require('axios');
const path = require('path');
const fs = require('fs');

// Configuration
const DOWNLOADS_DIR = path.join(__dirname, '..', '..', 'downloads');
const MAX_FILE_SIZE_MB = parseInt(process.env.MAX_FILE_SIZE_MB) || 50;
const DOWNLOAD_TIMEOUT_MS = parseInt(process.env.DOWNLOAD_TIMEOUT_MS) || 60000; // Increased timeout

// RapidAPI Configuration - Using instagram120 API
const RAPIDAPI_KEY = process.env.RAPIDAPI_KEY;
const RAPIDAPI_HOST = process.env.RAPIDAPI_HOST || 'instagram120.p.rapidapi.com';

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
 * Extract the direct video URL from instagram120 API response
 * 
 * The API returns an array of media items, each with:
 * - urls: array of {url, name, extension}
 * - meta: {title, sourceUrl}
 * - pictureUrl
 * 
 * We need to find items with MP4 extension
 * 
 * @param {object|array} data - The API response data
 * @returns {string|null} - The direct video URL or null if not found
 */
function extractVideoUrl(data) {
    console.log('🔍 Parsing API response...');
    
    const API_BASE = `https://${RAPIDAPI_HOST}`;
    
    try {
        // The API returns an array of media items
        let items = data;
        
        // If data is not an array, check if it has an array property
        if (!Array.isArray(data)) {
            if (Array.isArray(data.data)) {
                items = data.data;
            } else if (Array.isArray(data.result)) {
                items = data.result;
            } else if (Array.isArray(data.items)) {
                items = data.items;
            } else {
                console.log('❌ Response is not an array:', typeof data);
                return null;
            }
        }
        
        console.log(`📋 Found ${items.length} media items`);
        
        // Look through each item for MP4 video
        for (let i = 0; i < items.length; i++) {
            const item = items[i];
            
            // Check if item has urls array
            if (item.urls && Array.isArray(item.urls)) {
                for (const urlObj of item.urls) {
                    // Look for MP4 files
                    if (urlObj.extension === 'mp4' || urlObj.name === 'MP4') {
                        let videoUrl = urlObj.url;
                        
                        // If URL is relative (starts with /), prepend API base
                        if (videoUrl.startsWith('/')) {
                            videoUrl = API_BASE + videoUrl;
                        }
                        
                        console.log(`✅ Found MP4 video in item ${i}`);
                        return videoUrl;
                    }
                }
            }
            
            // Also check for direct video_url field
            if (item.video_url) {
                let videoUrl = item.video_url;
                if (videoUrl.startsWith('/')) {
                    videoUrl = API_BASE + videoUrl;
                }
                return videoUrl;
            }
        }
        
        // If no MP4 found, log available extensions
        console.log('❌ No MP4 video found. Available media:');
        for (const item of items) {
            if (item.urls) {
                item.urls.forEach(u => console.log(`   - ${u.name} (${u.extension})`));
            }
        }
        
        return null;
    } catch (error) {
        console.error('Error parsing response:', error.message);
        return null;
    }
}

/**
 * Download a video from Instagram using RapidAPI (instagram120)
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
    console.log(`🔗 Using RapidAPI host: ${RAPIDAPI_HOST}`);

    try {
        // ==================================================================
        // STEP 1: Get the direct video URL from RapidAPI (instagram120)
        // ==================================================================
        console.log('🔗 Fetching video URL from RapidAPI...');
        
        // Using the /api/instagram/links endpoint for instagram120
        const apiResponse = await axios({
            method: 'POST',
            url: `https://${RAPIDAPI_HOST}/api/instagram/links`,
            headers: {
                'Content-Type': 'application/json',
                'x-rapidapi-key': RAPIDAPI_KEY,
                'x-rapidapi-host': RAPIDAPI_HOST
            },
            data: {
                url: reelUrl
            },
            timeout: DOWNLOAD_TIMEOUT_MS
        });

        console.log('📄 API Response status:', apiResponse.status);
        console.log('📄 API Response data keys:', Object.keys(apiResponse.data || {}));

        // Log full response for debugging (truncated)
        const responseStr = JSON.stringify(apiResponse.data, null, 2);
        console.log('📄 API Response (first 500 chars):', responseStr.substring(0, 500));

        // Extract the video URL from response
        const videoUrl = extractVideoUrl(apiResponse.data);

        if (!videoUrl) {
            console.error('❌ Full API Response:', JSON.stringify(apiResponse.data, null, 2));
            throw new Error('Download failed: Unable to extract video URL from API response. The post might not be a video or the API response format changed.');
        }

        console.log(`✅ Got video URL: ${videoUrl.substring(0, 100)}...`);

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
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
                'Accept': '*/*',
                'Accept-Encoding': 'gzip, deflate, br'
            },
            maxRedirects: 5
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

            console.error(`❌ API Error Status: ${status}`);
            console.error(`❌ API Error Data:`, JSON.stringify(data, null, 2));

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
 * @param {string} reelUrl - The Instagram Reel URL
 * @returns {Promise<object>} - Video metadata
 */
async function getVideoInfo(reelUrl) {
    if (!RAPIDAPI_KEY) {
        throw new Error('RAPIDAPI_KEY environment variable is not set');
    }

    try {
        const response = await axios({
            method: 'POST',
            url: `https://${RAPIDAPI_HOST}/api/instagram/links`,
            headers: {
                'Content-Type': 'application/json',
                'x-rapidapi-key': RAPIDAPI_KEY,
                'x-rapidapi-host': RAPIDAPI_HOST
            },
            data: {
                url: reelUrl
            },
            timeout: DOWNLOAD_TIMEOUT_MS
        });

        return response.data;
    } catch (error) {
        throw new Error(`Failed to get video info: ${error.message}`);
    }
}

module.exports = {
    downloadVideo,
    getVideoInfo
};

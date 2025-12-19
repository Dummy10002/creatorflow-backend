/**
 * Video Service
 * 
 * Handles video downloading from Instagram using yt-dlp
 * 
 * Dependencies:
 * - yt-dlp-exec: Node.js wrapper for yt-dlp
 * - yt-dlp must be installed on the system (handled by Dockerfile)
 */

const ytDlp = require('yt-dlp-exec');
const path = require('path');
const fs = require('fs');
const { v4: uuidv4 } = require('crypto');

// Configuration
const DOWNLOADS_DIR = path.join(__dirname, '..', '..', 'downloads');
const MAX_FILE_SIZE_MB = parseInt(process.env.MAX_FILE_SIZE_MB) || 50;
const DOWNLOAD_TIMEOUT_MS = parseInt(process.env.DOWNLOAD_TIMEOUT_MS) || 30000;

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
 * Download a video from Instagram
 * 
 * @param {string} reelUrl - The Instagram Reel URL
 * @returns {Promise<string>} - Path to the downloaded video file
 * @throws {Error} - If download fails
 */
async function downloadVideo(reelUrl) {
    // Ensure downloads directory exists
    if (!fs.existsSync(DOWNLOADS_DIR)) {
        fs.mkdirSync(DOWNLOADS_DIR, { recursive: true });
    }

    const filename = generateUniqueFilename();
    const outputPath = path.join(DOWNLOADS_DIR, filename);

    console.log(`📥 Starting download: ${reelUrl}`);
    console.log(`📁 Output path: ${outputPath}`);

    try {
        // Create a promise that rejects after timeout
        const timeoutPromise = new Promise((_, reject) => {
            setTimeout(() => {
                reject(new Error(`Download timeout: exceeded ${DOWNLOAD_TIMEOUT_MS}ms`));
            }, DOWNLOAD_TIMEOUT_MS);
        });

        // yt-dlp download options
        const downloadOptions = {
            output: outputPath,
            format: 'best[ext=mp4]/best',
            maxFilesize: `${MAX_FILE_SIZE_MB}M`,
            noPlaylist: true,
            noWarnings: true,
            quiet: true,
            // Instagram-specific options
            addHeader: [
                'User-Agent: Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
            ],
            // Retry options
            retries: 3,
            fragmentRetries: 3,
        };

        // Race between download and timeout
        await Promise.race([
            ytDlp(reelUrl, downloadOptions),
            timeoutPromise
        ]);

        // Verify the file was downloaded
        if (!fs.existsSync(outputPath)) {
            throw new Error('Download failed: Video file not created');
        }

        // Check file size
        const stats = fs.statSync(outputPath);
        const fileSizeMB = stats.size / (1024 * 1024);
        console.log(`📊 Downloaded file size: ${fileSizeMB.toFixed(2)} MB`);

        if (fileSizeMB > MAX_FILE_SIZE_MB) {
            fs.unlinkSync(outputPath);
            throw new Error(`File too large: ${fileSizeMB.toFixed(2)}MB exceeds ${MAX_FILE_SIZE_MB}MB limit`);
        }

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

        // Provide more helpful error messages
        if (error.message.includes('Private')) {
            throw new Error('Download failed: This appears to be a private account');
        }
        if (error.message.includes('404') || error.message.includes('not found')) {
            throw new Error('Download failed: Video not found. Please check the URL');
        }
        if (error.message.includes('login')) {
            throw new Error('Download failed: This video requires login to access');
        }

        throw new Error(`Download failed: ${error.message}`);
    }
}

/**
 * Get video metadata without downloading
 * 
 * @param {string} reelUrl - The Instagram Reel URL
 * @returns {Promise<object>} - Video metadata
 */
async function getVideoInfo(reelUrl) {
    try {
        const info = await ytDlp(reelUrl, {
            dumpSingleJson: true,
            noWarnings: true,
            quiet: true,
        });
        return info;
    } catch (error) {
        throw new Error(`Failed to get video info: ${error.message}`);
    }
}

module.exports = {
    downloadVideo,
    getVideoInfo
};

/**
 * Cleanup Utility
 * 
 * Handles cleanup of temporary files to save disk space
 */

const fs = require('fs');
const path = require('path');

const DOWNLOADS_DIR = path.join(__dirname, '..', '..', 'downloads');

/**
 * Delete a single file safely
 * 
 * @param {string} filePath - Path to the file to delete
 */
function cleanupFile(filePath) {
    try {
        if (fs.existsSync(filePath)) {
            fs.unlinkSync(filePath);
            console.log(`🗑️ Cleaned up: ${path.basename(filePath)}`);
        }
    } catch (error) {
        console.error(`❌ Failed to cleanup file ${filePath}:`, error.message);
    }
}

/**
 * Clean up all files in the downloads directory older than specified age
 * 
 * @param {number} maxAgeMinutes - Maximum age of files to keep (default: 30 minutes)
 */
function cleanupOldFiles(maxAgeMinutes = 30) {
    try {
        if (!fs.existsSync(DOWNLOADS_DIR)) {
            return;
        }

        const now = Date.now();
        const maxAgeMs = maxAgeMinutes * 60 * 1000;
        let cleanedCount = 0;

        const files = fs.readdirSync(DOWNLOADS_DIR);
        
        for (const file of files) {
            // Skip .gitkeep files
            if (file === '.gitkeep') continue;

            const filePath = path.join(DOWNLOADS_DIR, file);
            const stats = fs.statSync(filePath);
            const fileAge = now - stats.mtimeMs;

            if (fileAge > maxAgeMs) {
                fs.unlinkSync(filePath);
                cleanedCount++;
            }
        }

        if (cleanedCount > 0) {
            console.log(`🗑️ Cleaned up ${cleanedCount} old file(s)`);
        }
    } catch (error) {
        console.error('❌ Error during cleanup:', error.message);
    }
}

/**
 * Get the total size of the downloads directory
 * 
 * @returns {object} - Size information
 */
function getDownloadsDirStats() {
    try {
        if (!fs.existsSync(DOWNLOADS_DIR)) {
            return { files: 0, totalSizeMB: 0 };
        }

        const files = fs.readdirSync(DOWNLOADS_DIR).filter(f => f !== '.gitkeep');
        let totalSize = 0;

        for (const file of files) {
            const filePath = path.join(DOWNLOADS_DIR, file);
            const stats = fs.statSync(filePath);
            totalSize += stats.size;
        }

        return {
            files: files.length,
            totalSizeMB: (totalSize / (1024 * 1024)).toFixed(2)
        };
    } catch (error) {
        console.error('❌ Error getting downloads stats:', error.message);
        return { files: 0, totalSizeMB: 0 };
    }
}

/**
 * Start a periodic cleanup job
 * Runs every 10 minutes to clean up old files
 */
function startCleanupJob() {
    // Run immediately on start
    cleanupOldFiles();

    // Then run every 10 minutes
    setInterval(() => {
        const stats = getDownloadsDirStats();
        console.log(`📊 Downloads directory: ${stats.files} files, ${stats.totalSizeMB} MB`);
        cleanupOldFiles();
    }, 10 * 60 * 1000);

    console.log('🔄 Cleanup job started (runs every 10 minutes)');
}

module.exports = {
    cleanupFile,
    cleanupOldFiles,
    getDownloadsDirStats,
    startCleanupJob
};

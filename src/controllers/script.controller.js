/**
 * Script Controller
 * 
 * Handles the main business logic for:
 * 1. Validating incoming requests
 * 2. Orchestrating video download
 * 3. AI script generation
 * 4. Sending response to ManyChat
 * 5. Cleanup of temporary files
 */

const { downloadVideo } = require('../services/video.service');
const { generateScript } = require('../services/gemini.service');
const { sendToManyChat } = require('../services/manychat.service');
const { cleanupFile } = require('../utils/cleanup');
const { validateInstagramUrl } = require('../utils/validators');

/**
 * Handle script generation request
 * 
 * This is an async operation - we respond immediately to prevent
 * ManyChat timeout, then process in the background
 */
exports.handleGenerate = async (req, res) => {
    const { reel_url, idea, user_id } = req.body;
    const secureToken = req.headers['x-api-secret'];

    // ==========================================================================
    // 1. SECURITY: Validate API Token
    // ==========================================================================
    if (!secureToken || secureToken !== process.env.API_SECRET) {
        console.log('❌ Unauthorized request - invalid API secret');
        return res.status(403).json({ 
            status: 'error',
            message: 'Unauthorized - Invalid API secret' 
        });
    }

    // ==========================================================================
    // 2. INPUT VALIDATION
    // ==========================================================================
    if (!reel_url || !idea || !user_id) {
        return res.status(400).json({ 
            status: 'error',
            message: 'Missing required fields: reel_url, idea, user_id' 
        });
    }

    // Validate Instagram URL format
    const urlValidation = validateInstagramUrl(reel_url);
    if (!urlValidation.valid) {
        return res.status(400).json({ 
            status: 'error',
            message: urlValidation.error 
        });
    }

    // ==========================================================================
    // 3. RESPOND IMMEDIATELY (Prevent ManyChat timeout)
    // ==========================================================================
    res.status(200).json({ 
        status: 'success',
        message: 'Script generation started. You will receive it shortly!' 
    });

    // ==========================================================================
    // 4. ASYNC PROCESSING (Background)
    // ==========================================================================
    let videoPath = null;

    try {
        console.log(`\n🎬 Processing request for user: ${user_id}`);
        console.log(`📹 Reel URL: ${reel_url}`);
        console.log(`💡 Idea: ${idea}`);

        // 4a. Download the video
        console.log('⬇️  Downloading video...');
        videoPath = await downloadVideo(reel_url);
        console.log(`✅ Video downloaded: ${videoPath}`);

        // 4b. Generate script using Gemini AI
        console.log('🤖 Analyzing video with Gemini AI...');
        const script = await generateScript(videoPath, idea);
        console.log('✅ Script generated successfully');

        // 4c. Send script to user via ManyChat
        console.log('📤 Sending script to ManyChat...');
        await sendToManyChat(user_id, script);
        console.log('✅ Script sent to user');

    } catch (error) {
        console.error('❌ Error in script generation:', error.message);
        
        // Try to notify the user about the error
        try {
            let errorMessage = 'Sorry, something went wrong while generating your script.';
            
            if (error.message.includes('download') || error.message.includes('Download')) {
                errorMessage = "I couldn't access that video. Is the account public? Please try with a different Reel.";
            } else if (error.message.includes('RapidAPI key') || error.message.includes('subscription')) {
                errorMessage = "There's a configuration issue with the video downloader. Please contact support.";
            } else if (error.message.includes('rate limit') || error.message.includes('quota') || error.message.includes('429')) {
                errorMessage = 'The server is busy right now. Please try again in 1 minute!';
            } else if (error.message.includes('timeout')) {
                errorMessage = 'The video took too long to process. Please try with a shorter Reel.';
            } else if (error.message.includes('Video not found') || error.message.includes('404')) {
                errorMessage = "I couldn't find that video. Please check the URL and try again.";
            }

            await sendToManyChat(user_id, errorMessage);
        } catch (notifyError) {
            console.error('❌ Failed to notify user about error:', notifyError.message);
        }

    } finally {
        // =======================================================================
        // 5. CLEANUP: Delete temporary video file
        // =======================================================================
        if (videoPath) {
            cleanupFile(videoPath);
        }
    }
};

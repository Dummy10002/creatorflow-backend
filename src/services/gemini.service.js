/**
 * Gemini AI Service
 * 
 * Handles all interactions with Google Gemini 1.5 Flash API
 * for multimodal video analysis and script generation
 */

const { GoogleGenerativeAI } = require('@google/generative-ai');
const { GoogleAIFileManager } = require('@google/generative-ai/server');
const fs = require('fs');
const path = require('path');

// Initialize Gemini clients
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
const fileManager = new GoogleAIFileManager(process.env.GEMINI_API_KEY);

// Configuration
const MODEL_NAME = 'gemini-1.5-flash';
const MAX_PROCESSING_WAIT_MS = 60000; // 60 seconds max wait for video processing
const PROCESSING_POLL_INTERVAL_MS = 2000; // Check every 2 seconds

/**
 * Wait for the uploaded file to be processed by Gemini
 * Videos need processing time before they can be analyzed
 * 
 * @param {string} fileName - The file name returned from upload
 * @returns {Promise<object>} - The processed file object
 */
async function waitForFileProcessing(fileName) {
    const startTime = Date.now();
    
    while (true) {
        const file = await fileManager.getFile(fileName);
        
        if (file.state === 'ACTIVE') {
            console.log('✅ File processing complete');
            return file;
        }
        
        if (file.state === 'FAILED') {
            throw new Error('File processing failed by Gemini');
        }
        
        // Check timeout
        if (Date.now() - startTime > MAX_PROCESSING_WAIT_MS) {
            throw new Error('File processing timeout - video may be too large');
        }
        
        console.log(`⏳ Processing... (state: ${file.state})`);
        await new Promise(resolve => setTimeout(resolve, PROCESSING_POLL_INTERVAL_MS));
    }
}

/**
 * Upload video file to Gemini File API
 * 
 * @param {string} filePath - Local path to the video file
 * @returns {Promise<object>} - Upload result with file URI
 */
async function uploadVideoToGemini(filePath) {
    console.log('📤 Uploading video to Gemini...');
    
    const fileName = path.basename(filePath);
    
    const uploadResult = await fileManager.uploadFile(filePath, {
        mimeType: 'video/mp4',
        displayName: `Instagram Reel - ${fileName}`,
    });
    
    console.log(`✅ Upload complete: ${uploadResult.file.name}`);
    
    // Wait for processing if needed
    if (uploadResult.file.state !== 'ACTIVE') {
        await waitForFileProcessing(uploadResult.file.name);
    }
    
    return uploadResult;
}

/**
 * Generate a viral script based on video analysis
 * 
 * @param {string} filePath - Path to the downloaded video file
 * @param {string} userIdea - The user's content idea
 * @returns {Promise<string>} - Generated script
 */
async function generateScript(filePath, userIdea) {
    // Validate inputs
    if (!filePath || !fs.existsSync(filePath)) {
        throw new Error('Video file not found');
    }
    
    if (!userIdea || userIdea.trim().length === 0) {
        throw new Error('User idea is required');
    }

    try {
        // 1. Upload video to Gemini
        const uploadResult = await uploadVideoToGemini(filePath);
        
        // 2. Initialize the model
        const model = genAI.getGenerativeModel({ 
            model: MODEL_NAME,
            generationConfig: {
                temperature: 0.7,
                topP: 0.9,
                topK: 40,
                maxOutputTokens: 2048,
            }
        });
        
        // 3. Craft the analysis prompt
        const prompt = `
You are an expert viral content analyst and scriptwriter. Your task is to analyze this Instagram Reel video and create a new script that replicates its viral formula.

## ANALYSIS TASK:
Watch this video carefully and identify:
1. **HOOK** (0-3 seconds): How does it grab attention? What visual/audio techniques?
2. **PACING**: Are there fast cuts, slow-motion, or seamless transitions?
3. **VISUAL STYLE**: Camera angles (POV, wide shot, close-up), lighting, colors
4. **TEXT OVERLAYS**: Position, timing, font style, animations
5. **AUDIO ELEMENTS**: Music type, voiceover style, sound effects
6. **STRUCTURE**: How is the content organized? What's the story arc?

## SCRIPT GENERATION TASK:
Now write a NEW script for this user's idea: "${userIdea}"

You MUST copy the EXACT structure, visual style, pacing, and hook formula from the analyzed video.

## OUTPUT FORMAT (Use this exact format):

📹 VIDEO SCRIPT: [Title based on user's idea]

⏱️ DURATION: [Estimated length]

---

🎬 HOOK (0-3 seconds):
[VISUAL] What the camera shows, angles, movements
[AUDIO] What the viewer hears (music cue, voiceover, sound effect)
[TEXT] On-screen text and its position/animation

---

📊 BODY (Main Content):

SCENE 1 (X-Xs):
[VISUAL] Camera action and visuals
[AUDIO] Audio elements
[TEXT] Text overlays

SCENE 2 (X-Xs):
[VISUAL] Camera action and visuals
[AUDIO] Audio elements  
[TEXT] Text overlays

(Continue for each scene transition identified in the original video)

---

🎯 CTA / ENDING:
[VISUAL] Final visual
[AUDIO] Final audio cue
[TEXT] Call-to-action text

---

💡 PRO TIPS FOR FILMING:
- Tip 1 based on the original video's techniques
- Tip 2
- Tip 3

---

🎵 MUSIC SUGGESTION: [Type of music/mood that matches the original]
        `.trim();

        // 4. Generate content with video + prompt
        console.log('🧠 Generating script with Gemini...');
        
        const result = await model.generateContent([
            {
                fileData: {
                    mimeType: uploadResult.file.mimeType,
                    fileUri: uploadResult.file.uri
                }
            },
            { text: prompt }
        ]);

        const response = result.response;
        const script = response.text();
        
        if (!script || script.trim().length === 0) {
            throw new Error('Empty response from Gemini');
        }

        console.log('✅ Script generated successfully');
        
        // 5. Clean up the uploaded file from Gemini (optional, they expire anyway)
        try {
            await fileManager.deleteFile(uploadResult.file.name);
            console.log('🗑️ Cleaned up Gemini file');
        } catch (deleteError) {
            console.log('⚠️ Could not delete Gemini file (will auto-expire)');
        }

        return script;

    } catch (error) {
        // Handle specific Gemini errors
        if (error.message.includes('RATE_LIMIT') || error.message.includes('429')) {
            throw new Error('AI rate limit exceeded. Please try again in 1 minute.');
        }
        if (error.message.includes('PERMISSION_DENIED')) {
            throw new Error('API key permission denied. Please check your Gemini API key.');
        }
        if (error.message.includes('INVALID_ARGUMENT')) {
            throw new Error('Invalid video format. Please try a different Reel.');
        }
        
        throw new Error(`AI generation failed: ${error.message}`);
    }
}

/**
 * Simple text-only generation (for testing without video)
 * 
 * @param {string} prompt - The prompt to send
 * @returns {Promise<string>} - Generated text
 */
async function generateText(prompt) {
    const model = genAI.getGenerativeModel({ model: MODEL_NAME });
    const result = await model.generateContent(prompt);
    return result.response.text();
}

module.exports = {
    generateScript,
    generateText,
    uploadVideoToGemini
};

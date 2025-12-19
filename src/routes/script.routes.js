/**
 * Script Routes
 * 
 * Defines all API routes for script generation functionality
 */

const express = require('express');
const router = express.Router();
const scriptController = require('../controllers/script.controller');

/**
 * POST /api/v1/generate
 * 
 * Main endpoint for generating viral scripts from Instagram Reels
 * 
 * Headers:
 *   - Content-Type: application/json
 *   - X-API-SECRET: Your secure API token
 * 
 * Body:
 *   - reel_url: The Instagram Reel URL
 *   - idea: The user's content idea
 *   - user_id: ManyChat user ID for sending the response
 */
router.post('/generate', scriptController.handleGenerate);

/**
 * GET /api/v1/status
 * 
 * Check API status and configuration
 */
router.get('/status', (req, res) => {
    res.json({
        status: 'ok',
        version: '1.0.0',
        endpoints: {
            generate: 'POST /api/v1/generate'
        }
    });
});

module.exports = router;

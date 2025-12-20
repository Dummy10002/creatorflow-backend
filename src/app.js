/**
 * CreatorFlow Backend - Main Application Entry Point
 * 
 * This is the main Express server that handles:
 * - Video download from Instagram Reels
 * - AI analysis using Google Gemini 1.5 Flash
 * - Script generation and delivery to ManyChat
 */

require('dotenv').config();

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const path = require('path');
const fs = require('fs');

// =============================================================================
// STARTUP VALIDATION - Check required environment variables
// =============================================================================

console.log('🔍 Checking environment variables...');

const requiredEnvVars = [
    { key: 'RAPIDAPI_KEY', description: 'RapidAPI key for Instagram video downloads' },
    { key: 'API_SECRET', description: 'API authentication secret' },
    { key: 'GEMINI_API_KEY', description: 'Google Gemini API key' }
];

// Debug: Show which env vars are present (without revealing values)
requiredEnvVars.forEach(v => {
    const isSet = !!process.env[v.key];
    console.log(`   ${isSet ? '✅' : '❌'} ${v.key}: ${isSet ? 'SET' : 'MISSING'}`);
});

const missingVars = requiredEnvVars.filter(v => !process.env[v.key]);

if (missingVars.length > 0) {
    console.error('\n❌ STARTUP ERROR: Missing required environment variables:');
    missingVars.forEach(v => {
        console.error(`   - ${v.key}: ${v.description}`);
    });
    console.error('\n📝 On Render.com: Go to Dashboard → Your Service → Environment → Add Variables');
    console.error('📝 Locally: Add to your .env file\n');
    process.exit(1);
}

console.log('✅ All required environment variables are set!\n');

// Import routes
const scriptRoutes = require('./routes/script.routes');

// Initialize Express app
const app = express();

// =============================================================================
// SECURITY MIDDLEWARE
// =============================================================================

// Helmet for security headers
app.use(helmet());

// CORS configuration
app.use(cors({
    origin: process.env.ALLOWED_ORIGINS?.split(',') || '*',
    methods: ['GET', 'POST'],
    allowedHeaders: ['Content-Type', 'X-API-SECRET']
}));

// Rate limiting - 100 requests per 15 minutes per IP
const limiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 100, // limit each IP to 100 requests per window
    message: { 
        status: 'error', 
        message: 'Too many requests, please try again later.' 
    },
    standardHeaders: true,
    legacyHeaders: false
});
app.use(limiter);

// =============================================================================
// BODY PARSING MIDDLEWARE
// =============================================================================

app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));

// =============================================================================
// ENSURE DOWNLOADS DIRECTORY EXISTS
// =============================================================================

const downloadsDir = path.join(__dirname, '..', 'downloads');
if (!fs.existsSync(downloadsDir)) {
    fs.mkdirSync(downloadsDir, { recursive: true });
    console.log('📁 Created downloads directory');
}

// =============================================================================
// ROUTES
// =============================================================================

// Health check endpoint
app.get('/health', (req, res) => {
    res.status(200).json({ 
        status: 'ok', 
        message: 'CreatorFlow API is running',
        timestamp: new Date().toISOString()
    });
});

// API Routes
app.use('/api/v1', scriptRoutes);

// 404 Handler
app.use((req, res) => {
    res.status(404).json({ 
        status: 'error', 
        message: 'Endpoint not found' 
    });
});

// Global Error Handler
app.use((err, req, res, next) => {
    console.error('❌ Unhandled Error:', err);
    res.status(500).json({ 
        status: 'error', 
        message: process.env.NODE_ENV === 'production' 
            ? 'Internal server error' 
            : err.message 
    });
});

// =============================================================================
// START SERVER
// =============================================================================

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
    console.log('================================================');
    console.log('🚀 CreatorFlow Viral Script Engine');
    console.log('================================================');
    console.log(`📡 Server running on port ${PORT}`);
    console.log(`🔒 Environment: ${process.env.NODE_ENV || 'development'}`);
    console.log(`📁 Downloads directory: ${downloadsDir}`);
    console.log('================================================');
});

module.exports = app;

/**
 * Input Validators
 * 
 * Validation utilities for API inputs
 */

/**
 * Validate Instagram URL format
 * 
 * @param {string} url - The URL to validate
 * @returns {object} - { valid: boolean, error?: string }
 */
function validateInstagramUrl(url) {
    if (!url || typeof url !== 'string') {
        return { valid: false, error: 'URL is required' };
    }

    const trimmedUrl = url.trim();

    // Check for valid Instagram URL patterns
    const validPatterns = [
        /^https?:\/\/(www\.)?instagram\.com\/reel\//i,
        /^https?:\/\/(www\.)?instagram\.com\/reels\//i,
        /^https?:\/\/(www\.)?instagram\.com\/p\//i,
        /^https?:\/\/(www\.)?instagram\.com\/tv\//i,
    ];

    const isValid = validPatterns.some(pattern => pattern.test(trimmedUrl));

    if (!isValid) {
        return { 
            valid: false, 
            error: 'Invalid Instagram URL. Please provide a valid Instagram Reel, Post, or IGTV link.' 
        };
    }

    // Basic URL structure validation
    try {
        new URL(trimmedUrl);
    } catch {
        return { valid: false, error: 'Invalid URL format' };
    }

    return { valid: true };
}

/**
 * Validate user ID
 * 
 * @param {string} userId - The user ID to validate
 * @returns {object} - { valid: boolean, error?: string }
 */
function validateUserId(userId) {
    if (!userId) {
        return { valid: false, error: 'User ID is required' };
    }

    // ManyChat user IDs are typically numeric strings
    if (typeof userId !== 'string' && typeof userId !== 'number') {
        return { valid: false, error: 'User ID must be a string or number' };
    }

    return { valid: true };
}

/**
 * Validate idea input
 * 
 * @param {string} idea - The user's idea
 * @returns {object} - { valid: boolean, error?: string }
 */
function validateIdea(idea) {
    if (!idea || typeof idea !== 'string') {
        return { valid: false, error: 'Idea is required' };
    }

    const trimmedIdea = idea.trim();

    if (trimmedIdea.length < 5) {
        return { valid: false, error: 'Idea is too short. Please provide more details.' };
    }

    if (trimmedIdea.length > 500) {
        return { valid: false, error: 'Idea is too long. Please keep it under 500 characters.' };
    }

    return { valid: true };
}

/**
 * Sanitize text input (basic XSS prevention)
 * 
 * @param {string} input - Input to sanitize
 * @returns {string} - Sanitized input
 */
function sanitizeInput(input) {
    if (typeof input !== 'string') {
        return '';
    }

    return input
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;')
        .trim();
}

module.exports = {
    validateInstagramUrl,
    validateUserId,
    validateIdea,
    sanitizeInput
};

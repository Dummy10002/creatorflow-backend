/**
 * ManyChat Service
 * 
 * Handles sending messages back to users via ManyChat API
 */

const axios = require('axios');

// ManyChat API configuration
const MANYCHAT_API_BASE = 'https://api.manychat.com/fb';
const MAX_MESSAGE_LENGTH = 2000; // ManyChat has message limits

/**
 * Send a message to a user via ManyChat
 * 
 * @param {string} userId - The ManyChat subscriber ID
 * @param {string} message - The message to send
 * @returns {Promise<void>}
 */
async function sendToManyChat(userId, message) {
    const apiKey = process.env.MANYCHAT_API_KEY;
    
    if (!apiKey) {
        console.warn('⚠️ ManyChat API key not configured - skipping send');
        console.log('📝 Message that would be sent:', message);
        return;
    }

    if (!userId) {
        throw new Error('User ID is required to send ManyChat message');
    }

    try {
        // Split long messages into chunks if needed
        const messageChunks = splitMessage(message, MAX_MESSAGE_LENGTH);
        
        for (const chunk of messageChunks) {
            await axios.post(
                `${MANYCHAT_API_BASE}/sending/sendContent`,
                {
                    subscriber_id: userId,
                    data: {
                        version: 'v2',
                        content: {
                            messages: [
                                {
                                    type: 'text',
                                    text: chunk
                                }
                            ]
                        }
                    }
                },
                {
                    headers: {
                        'Authorization': `Bearer ${apiKey}`,
                        'Content-Type': 'application/json'
                    }
                }
            );
            
            // Small delay between chunks to avoid rate limiting
            if (messageChunks.length > 1) {
                await new Promise(resolve => setTimeout(resolve, 500));
            }
        }
        
        console.log(`✅ Sent ${messageChunks.length} message(s) to ManyChat user: ${userId}`);
        
    } catch (error) {
        // Extract useful error info from axios error
        const errorMessage = error.response?.data?.message || error.message;
        const statusCode = error.response?.status;
        
        console.error(`❌ ManyChat API error (${statusCode}):`, errorMessage);
        
        if (statusCode === 401) {
            throw new Error('ManyChat authentication failed - check API key');
        }
        if (statusCode === 404) {
            throw new Error('ManyChat subscriber not found');
        }
        if (statusCode === 429) {
            throw new Error('ManyChat rate limit exceeded');
        }
        
        throw new Error(`Failed to send ManyChat message: ${errorMessage}`);
    }
}

/**
 * Split a long message into chunks that fit ManyChat limits
 * 
 * @param {string} message - The full message
 * @param {number} maxLength - Maximum length per chunk
 * @returns {string[]} - Array of message chunks
 */
function splitMessage(message, maxLength) {
    if (!message || message.length <= maxLength) {
        return [message];
    }

    const chunks = [];
    let remaining = message;

    while (remaining.length > 0) {
        if (remaining.length <= maxLength) {
            chunks.push(remaining);
            break;
        }

        // Try to split at a natural break point (newline or space)
        let splitIndex = remaining.lastIndexOf('\n', maxLength);
        if (splitIndex === -1 || splitIndex < maxLength * 0.5) {
            splitIndex = remaining.lastIndexOf(' ', maxLength);
        }
        if (splitIndex === -1 || splitIndex < maxLength * 0.5) {
            splitIndex = maxLength;
        }

        chunks.push(remaining.substring(0, splitIndex).trim());
        remaining = remaining.substring(splitIndex).trim();
    }

    return chunks;
}

/**
 * Send a message using Dynamic Content (alternative method)
 * 
 * @param {string} userId - The ManyChat subscriber ID
 * @param {string} flowId - The ManyChat flow ID to trigger
 * @param {object} customFields - Custom fields to pass to the flow
 */
async function triggerFlow(userId, flowId, customFields = {}) {
    const apiKey = process.env.MANYCHAT_API_KEY;
    
    if (!apiKey) {
        console.warn('⚠️ ManyChat API key not configured');
        return;
    }

    try {
        await axios.post(
            `${MANYCHAT_API_BASE}/sending/sendFlow`,
            {
                subscriber_id: userId,
                flow_ns: flowId,
                ...customFields
            },
            {
                headers: {
                    'Authorization': `Bearer ${apiKey}`,
                    'Content-Type': 'application/json'
                }
            }
        );
        
        console.log(`✅ Triggered ManyChat flow: ${flowId} for user: ${userId}`);
        
    } catch (error) {
        console.error('❌ ManyChat flow trigger failed:', error.message);
        throw error;
    }
}

/**
 * Set a custom field on a subscriber
 * 
 * @param {string} userId - The ManyChat subscriber ID
 * @param {string} fieldName - The custom field name
 * @param {string} value - The value to set
 */
async function setCustomField(userId, fieldName, value) {
    const apiKey = process.env.MANYCHAT_API_KEY;
    
    if (!apiKey) {
        console.warn('⚠️ ManyChat API key not configured');
        return;
    }

    try {
        await axios.post(
            `${MANYCHAT_API_BASE}/subscriber/setCustomField`,
            {
                subscriber_id: userId,
                field_name: fieldName,
                field_value: value
            },
            {
                headers: {
                    'Authorization': `Bearer ${apiKey}`,
                    'Content-Type': 'application/json'
                }
            }
        );
        
        console.log(`✅ Set custom field ${fieldName} for user: ${userId}`);
        
    } catch (error) {
        console.error('❌ Failed to set ManyChat custom field:', error.message);
    }
}

module.exports = {
    sendToManyChat,
    triggerFlow,
    setCustomField,
    splitMessage
};

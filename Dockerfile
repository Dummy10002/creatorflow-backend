# Use a base image with Node.js
FROM node:18-slim

# Set working directory
WORKDIR /app

# Create downloads directory
RUN mkdir -p /app/downloads

# Install Node dependencies
COPY package*.json ./
RUN npm ci --only=production

# Copy source code
COPY . .

# Expose the port (Render will override with PORT env var)
EXPOSE 3000

# Health check - use PORT env var if available
HEALTHCHECK --interval=30s --timeout=10s --start-period=30s --retries=3 \
    CMD node -e "const port = process.env.PORT || 3000; require('http').get('http://localhost:' + port + '/health', (r) => process.exit(r.statusCode === 200 ? 0 : 1)).on('error', () => process.exit(1))"

# Start the server - environment variables are passed at runtime by Render
CMD ["node", "src/app.js"]

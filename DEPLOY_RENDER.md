# 🚀 Deploying CreatorFlow to Render.com

A step-by-step guide to deploy your CreatorFlow Viral Script Engine on Render.com.

---

## 📋 Prerequisites

Before you begin, make sure you have:

- [ ] A [Render.com](https://render.com) account (free tier available)
- [ ] Your code pushed to GitHub or GitLab
- [ ] The following API keys ready:
  - **RapidAPI Key** - For Instagram video downloads
  - **Google Gemini API Key** - For AI script generation
  - **ManyChat API Key** - For sending scripts to users
  - **API Secret** - A secure random string for authentication

---

## 🔑 Step 1: Get Your API Keys

### RapidAPI Key (Instagram Downloader)

1. Go to [RapidAPI.com](https://rapidapi.com)
2. Create an account or sign in
3. Search for **"Instagram Downloader"**
4. Subscribe to an API (many have free tiers with 100+ requests/month)
5. Copy your `X-RapidAPI-Key` from the API dashboard
6. Note the `X-RapidAPI-Host` (e.g., `instagram-downloader-download-instagram-videos-stories.p.rapidapi.com`)

### Google Gemini API Key

1. Go to [Google AI Studio](https://aistudio.google.com/app/apikey)
2. Click **"Create API Key"**
3. Copy your API key

### ManyChat API Key

1. Log into [ManyChat](https://manychat.com)
2. Go to **Settings → API**
3. Generate or copy your API key

### API Secret (Generate Your Own)

Generate a secure random string. You can use this command:

```bash
# On Mac/Linux
openssl rand -hex 32

# On Windows PowerShell
[System.Guid]::NewGuid().ToString() + [System.Guid]::NewGuid().ToString()
```

Or use an online generator like [RandomKeygen](https://randomkeygen.com/)

---

## 📤 Step 2: Push Code to GitHub

If you haven't already, push your code to GitHub:

```bash
# Initialize git (if not already done)
git init

# Add all files
git add .

# Commit
git commit -m "Initial commit - CreatorFlow Viral Script Engine"

# Add your GitHub repo as remote
git remote add origin https://github.com/YOUR_USERNAME/YOUR_REPO.git

# Push to main branch
git push -u origin main
```

---

## 🌐 Step 3: Create Render Web Service

### 3.1 Log into Render

1. Go to [Render Dashboard](https://dashboard.render.com)
2. Sign in with GitHub (recommended for easy repo access)

### 3.2 Create New Web Service

1. Click **"New +"** button in the top right
2. Select **"Web Service"**

### 3.3 Connect Your Repository

1. Select **"Build and deploy from a Git repository"**
2. Click **"Next"**
3. Find and select your CreatorFlow repository
4. Click **"Connect"**

### 3.4 Configure Service Settings

Fill in the following settings:

| Setting | Value |
|---------|-------|
| **Name** | `creatorflow-backend` (or your preferred name) |
| **Region** | Choose the closest to your users |
| **Branch** | `main` |
| **Root Directory** | Leave empty |
| **Runtime** | `Docker` |
| **Instance Type** | `Free` (or paid for better performance) |

> ⚠️ **Important**: Make sure **Docker** is selected as the runtime since we have a Dockerfile!

---

## 🔐 Step 4: Add Environment Variables

This is the most critical step! Scroll down to the **"Environment Variables"** section and add:

### Required Variables

| Key | Value | Description |
|-----|-------|-------------|
| `RAPIDAPI_KEY` | `your_rapidapi_key` | Your RapidAPI subscription key |
| `RAPIDAPI_HOST` | `instagram-downloader-download-instagram-videos-stories.p.rapidapi.com` | RapidAPI host URL |
| `GEMINI_API_KEY` | `your_gemini_api_key` | Google Gemini API key |
| `MANYCHAT_API_KEY` | `your_manychat_api_key` | ManyChat API key |
| `API_SECRET` | `your_secure_random_token` | Secret for API authentication |

### Optional Variables

| Key | Value | Description |
|-----|-------|-------------|
| `NODE_ENV` | `production` | Set environment to production |
| `PORT` | `3000` | Server port (Render overrides this automatically) |
| `MAX_FILE_SIZE_MB` | `50` | Maximum video file size in MB |
| `DOWNLOAD_TIMEOUT_MS` | `30000` | Download timeout in milliseconds |

### How to Add Variables on Render

1. Click **"Add Environment Variable"**
2. Enter the **Key** (e.g., `RAPIDAPI_KEY`)
3. Enter the **Value** (your actual key)
4. Repeat for all required variables

> 💡 **Tip**: You can also click **"Add Secret File"** to upload a `.env` file, but individual variables are recommended for security.

---

## 🚀 Step 5: Deploy

1. Review all settings
2. Click **"Create Web Service"**
3. Render will:
   - Clone your repository
   - Build the Docker image
   - Deploy your application

### Deployment Progress

Watch the **Logs** tab to see the build progress:

```
==> Cloning from https://github.com/your-username/your-repo...
==> Building with Docker...
==> Starting service...
================================================
🚀 CreatorFlow Viral Script Engine
================================================
📡 Server running on port 10000
🔒 Environment: production
================================================
```

---

## ✅ Step 6: Verify Deployment

### Check Health Endpoint

Once deployed, Render gives you a URL like:
```
https://creatorflow-backend.onrender.com
```

Test the health endpoint:

```bash
curl https://your-app-name.onrender.com/health
```

Expected response:
```json
{
  "status": "ok",
  "message": "CreatorFlow API is running",
  "timestamp": "2024-12-20T12:00:00.000Z"
}
```

### Test the Generate Endpoint

```bash
curl -X POST https://your-app-name.onrender.com/api/v1/generate \
  -H "Content-Type: application/json" \
  -H "X-API-SECRET: your_api_secret_here" \
  -d '{
    "reel_url": "https://www.instagram.com/reel/EXAMPLE",
    "idea": "Test idea",
    "user_id": "12345"
  }'
```

---

## 🔗 Step 7: Connect ManyChat

### Configure ManyChat External Request

1. In ManyChat, create a new Flow or edit existing
2. Add an **"External Request"** action
3. Configure:

| Setting | Value |
|---------|-------|
| **Request URL** | `https://your-app-name.onrender.com/api/v1/generate` |
| **Request Method** | `POST` |
| **Headers** | `X-API-SECRET: your_api_secret` |
| **Headers** | `Content-Type: application/json` |

4. Set the **Request Body** (JSON):

```json
{
  "reel_url": "{{reel_url}}",
  "idea": "{{user_idea}}",
  "user_id": "{{user_id}}"
}
```

Replace `{{reel_url}}`, `{{user_idea}}`, and `{{user_id}}` with your ManyChat custom fields.

---

## 🔧 Troubleshooting

### ❌ Build Failed

**Check the Render logs for specific errors:**

1. Go to your service dashboard
2. Click **"Logs"** tab
3. Look for error messages

**Common issues:**
- Missing Dockerfile → Ensure Dockerfile exists in root
- npm install failed → Check package.json for errors

### ❌ Service Crashes on Start

**Missing environment variables:**
```
❌ STARTUP ERROR: Missing required environment variables:
   - RAPIDAPI_KEY: RapidAPI key for Instagram video downloads
```

**Solution:** Add the missing environment variable in Render dashboard.

### ❌ Health Check Failing

1. Check if the service is actually running in logs
2. Verify PORT is not hardcoded (Render assigns its own port)
3. Ensure the health endpoint exists at `/health`

### ❌ API Returns Errors

**401/403 - Unauthorized:**
- Check your `X-API-SECRET` header matches your `API_SECRET` env var

**RapidAPI Errors:**
- Verify your `RAPIDAPI_KEY` is correct
- Check if you've exceeded your RapidAPI quota

### ❌ Cold Start Delays (Free Tier)

Render's free tier spins down after 15 minutes of inactivity. The first request after inactivity may take 30-60 seconds.

**Solutions:**
- Upgrade to a paid plan ($7/month for always-on)
- Use an external service to ping your health endpoint periodically

---

## 📊 Monitoring Your Service

### View Logs

1. Go to Render Dashboard
2. Select your service
3. Click **"Logs"** tab
4. View real-time logs

### Check Metrics (Paid Plans)

- CPU usage
- Memory usage
- Request count
- Response times

---

## 🔄 Updating Your App

When you push changes to your GitHub repository, Render automatically:

1. Detects the new commit
2. Rebuilds the Docker image
3. Deploys the new version
4. Zero-downtime deployment (on paid plans)

### Manual Deploy

To manually trigger a deploy:
1. Go to your service dashboard
2. Click **"Manual Deploy"** → **"Deploy latest commit"**

---

## 💰 Render Pricing

| Plan | Price | Features |
|------|-------|----------|
| **Free** | $0/month | 750 hours/month, spins down after 15min inactivity |
| **Starter** | $7/month | Always on, no spin-down, better performance |
| **Standard** | $25/month | More resources, team features |

> 💡 **Recommendation**: Start with Free tier for testing, upgrade to Starter ($7/month) for production use.

---

## 🎉 You're Live!

Your CreatorFlow Viral Script Engine is now deployed! 

**Your API URL:**
```
https://your-app-name.onrender.com
```

**Endpoints:**
- Health Check: `GET /health`
- Generate Script: `POST /api/v1/generate`

---

## 📞 Need Help?

- **Render Documentation**: [docs.render.com](https://docs.render.com)
- **Render Community**: [community.render.com](https://community.render.com)
- **RapidAPI Support**: [rapidapi.com/support](https://rapidapi.com/support)

---

Built with ❤️ for content creators

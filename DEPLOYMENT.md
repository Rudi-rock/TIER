# Deployment Instructions — JourneyMind AI

JourneyMind AI is built strictly using client-side technologies (HTML5, Vanilla CSS, and modular Vanilla JS). This allows it to be hosted on any static web server at **zero cost**.

---

## 📦 Option 1: Vercel (Recommended)

Vercel provides immediate static hosting with SSL, compression, and automatic deployments on push.

### Step 1: Deploying via Vercel CLI (Fastest)
Run the following commands in the project directory:
```bash
# Install Vercel CLI globally if not already installed
npm install -g vercel

# Run the deployment wizard
vercel
```
1. Set the project name to `journeymind-ai`.
2. Confirm the directory path (`./`).
3. Vercel will auto-detect the static files and deploy them.
4. Open the production URL provided by the CLI.

### Step 2: Deploying via Vercel Dashboard (GitHub Connected)
1. Push your code to a GitHub repository.
2. Log in to [Vercel](https://vercel.com).
3. Click **Add New** → **Project**.
4. Import your repository.
5. Under Build & Development settings, leave the defaults.
6. Click **Deploy**.

---

## 🐙 Option 2: GitHub Pages

GitHub Pages is ideal for hosting prototypes directly from your repository.

### Step 1: Manual Setup
1. Push your project files to your repository on GitHub.
2. In the repository dashboard, navigate to **Settings** → **Pages** (in the left sidebar).
3. Under **Build and deployment**, select **Deploy from a branch**.
4. Choose your branch (typically `main`) and folder (typically `/root`).
5. Click **Save**.
6. Wait 1-2 minutes; GitHub will publish your site to `https://<your-username>.github.io/<repository-name>`.

---

## 🔒 Security & API Keys

Since JourneyMind AI runs entirely client-side, **no API keys are hardcoded in the codebase**. This protects your Gemini and OpenRouteService keys from public exposure:
- Users input their own keys in the settings modal.
- Keys are saved locally in the browser's sandbox using `localStorage`.
- No server-side components parse or cache keys, guaranteeing privacy.

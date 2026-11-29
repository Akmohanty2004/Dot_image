# ✨ Ashis & Kirti - 3D Particle Art Experience

A 3D interactive particle point-cloud art experience built with **React**, **Vite**, **Three.js (WebGL)**, and the **MERN Stack** (Node.js, Express, MongoDB fallback).

---

## 🌟 Highlights & Features

1. **Exact 1:1 Photo Point-Cloud**:
   - Extracts 50,000+ color-accurate particles from the original couple photo.
   - Preserves exact facial features, smiles, and thumbs-up poses with luminance-based 3D depth relief.
2. **Dynamic 3D Fly-In Animation**:
   - Dots spawn across deep 3D outer space and fly smoothly inward from all directions to assemble the portrait.
3. **Shape Morphing Modes**:
   - 🖼️ **Exact Photo**: Reconstructs the exact photo.
   - ✨ **Ashis & Kirti**: Morphs dots into 3D glowing calligraphy text.
   - 💖 **3D Heart**: Morphs dots into a beating 3D parametric heart.
   - 💥 **Fly-In / Disperse**: Explodes dots into outer space and watches them re-converge.
4. **Interactive Physics**:
   - **Cursor / Touch Wave Repulsion**: Moving mouse or finger across the canvas pushes dots aside like a magnetic ripple, springing back into place.
   - **3D Parallax & Orbit**: Tilts the photo in 3D perspective as your cursor moves.
5. **MERN Backend Love Wishes System**:
   - Friends and visitors can post sweet blessings and love notes for Ashis & Kirti (`/api/wishes`).
6. **Romantic Atmosphere**:
   - Procedural ambient chime audio engine (Web Audio API).
   - Confetti celebration upon completion of dot assembly.

---

## 🚀 Running Locally

### 1. Run Client & Server
In the root folder, run:
```bash
# Start Frontend (React + Vite)
npm run client

# In a second terminal, start Backend (Express API)
npm run server
```

Open your browser at:
👉 **`http://localhost:5173`**

---

## 🌐 Free 1-Click Deployment Guide

### Option A: Deploy Frontend on Vercel (Fastest & Free)
1. Push this folder to your GitHub repository.
2. Go to [vercel.com](https://vercel.com) and click **"Add New Project"**.
3. Select your repository.
4. Set **Root Directory** to `client`.
5. Click **Deploy**!
   - Your live link (e.g. `https://ashis-kirti-art.vercel.app`) is ready instantly.

### Option B: Deploy Full MERN Stack on Render (Free)
1. Push repository to GitHub.
2. Go to [render.com](https://render.com) and click **"New Web Service"**.
3. Set **Build Command**: `npm run client:install && npm run server:install && npm run build`
4. Set **Start Command**: `node server/server.js`
5. Click **Create Web Service**!

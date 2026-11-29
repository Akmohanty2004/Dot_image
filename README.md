# ✨ Just Vibes — Interactive 3D Dot Art

A 100% frontend interactive 3D dot-matrix & WebGL artwork experience built with **React**, **Vite**, and **Three.js**.

---

## 🌟 Features

1. **Exact 1:1 Responsive Dot-Matrix Canvas**:
   - Crisp monochrome stippled point-cloud artwork that fills 100% of your viewport with zero top or bottom margins.
   - Automatically switches and scales cleanly between **Desktop / Widescreen** (`1120×576`) and **Mobile / Portrait** (`576×1024`) layouts.
2. **Choreographed 4-Stream 3D Flight Intro**:
   - Dots stream gracefully into place from a parametric 3D heart halo, opposing galaxy ribbons, and a Fibonacci spiral tunnel with a subtle stardust glow.
3. **Realistic Cursor-Tracking Eyes & Natural Blinking**:
   - Eyes smoothly track cursor/touch coordinates in real time with resting micro-saccades, natural asymmetric blinking, chestnut iris coloring on reveal, and catchlight highlights.
4. **Interactive Cursor Dot Separation & Color Reveals**:
   - **Cursor / Touch Move**: Separates nearby dots into a rotating star-heart vortex while locally revealing vibrant RGB photo color before settling back to monochrome.
   - **Single Click / Tap**: Triggers a soft radial dot ripple.
   - **Double-Click / Double-Tap**: Smoothly blooms true colors in the specific clicked region and gently returns to monochrome.
   - **Triple-Click / Triple-Tap**: Sweeps full, vivid color across the entire dot artwork, holds cleanly, and transitions smoothly back into crisp black-and-white.

---

## 🚀 Running Locally

```bash
# 1. Install dependencies
npm install

# 2. Start the local dev server
npm run dev
```

Open your browser at:
👉 **`http://localhost:5173`**

---

## 🌐 Deployment (Render)

### Option 1: Render Blueprint (Automatic via `render.yaml`)
1. Go to **[dashboard.render.com](https://dashboard.render.com)** and click **New +** -> **Blueprint**.
2. Connect the **`Akmohanty2004/Dot_image`** GitHub repository (`main` branch).
3. Render automatically reads [`render.yaml`](./render.yaml) and deploys it as a free global CDN **Static Site** with SPA rewrites and immutable asset caching.

### Option 2: Render Static Site (Manual Setup)
1. Click **New +** -> **Static Site** on **[dashboard.render.com](https://dashboard.render.com)** and select your repository.
2. Use these settings:
   - **Build Command**: `npm install && npm run build`
   - **Publish Directory**: `dist`
3. Under **Redirects/Rewrites**, add a **Rewrite** rule:
   - **Source**: `/*`
   - **Destination**: `/index.html`
4. Click **Create Static Site**!

### Option 3: Vercel / Netlify
- **Vercel**: Import the GitHub repository on **[vercel.com](https://vercel.com)** with default Vite settings (`dist`).
- **Netlify**: Run `npm run build` and drag the `dist` folder onto **[app.netlify.com/drop](https://app.netlify.com/drop)**.

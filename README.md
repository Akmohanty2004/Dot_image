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

## 🌐 Deployment (Vercel / Netlify)

### Option 1: Vercel
1. Push this repository to GitHub:
   ```bash
   git add .
   git commit -m "Update 3D dot art"
   git push
   ```
2. Go to **[vercel.com](https://vercel.com)** and click **"Add New Project"**.
3. Import this repository and click **Deploy** (standard Vite defaults work out of the box, giving a live URL such as `https://dot-image.vercel.app`).

### Option 2: Netlify
1. Run `npm run build`.
2. Drag and drop the generated `dist` folder onto **[app.netlify.com/drop](https://app.netlify.com/drop)**.

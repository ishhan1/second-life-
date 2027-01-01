# Second Life Nepal

A mobile-first, installable Progressive Web App (PWA) for Nepal that keeps useful things — and dangerous waste — out of the bin. Sellers open their phone camera live, answer three quick questions, get an AI condition grade and deterministic fair price in Nepali rupees (`Rs`), and publish in under 60 seconds.

## Quick Setup (After Unzipping)

> Requires **Node.js 22.5+** (for built-in `node:sqlite`). Do not double-click `index.html` directly — start the server below and open `http://localhost:3000`.

1. **Install dependencies**
   ```bash
   npm install
   ```

2. **Configure environment variables** (optional — copy `.env.example` to `.env`)
   - `GEMINI_API_KEY`: Free-tier primary AI key (called only from the Express backend) for photo grading, repair advice, smart search, and pickup SMS drafting.
   - `ANTHROPIC_API_KEY`: Optional fallback vision model (`claude-sonnet-4-5`) if `GEMINI_API_KEY` is blank.
   - API keys are never exposed to the frontend bundle.

3. **Run in development**
   ```bash
   npm run dev
   ```
   Opens on `http://localhost:3000`. SQLite data is stored automatically at `./data/secondlife.db` and seeded on first run.

4. **Build and run in production**
   ```bash
   npm run build
   npm start
   ```
   `npm start` serves the compiled `dist/` frontend and backend API together on `http://localhost:3000` (works on Windows, macOS, Linux, and from any working directory).

5. **Run automated pricing & seed checks**
   ```bash
   npx tsx tests/pricing.test.ts
   ```

6. **Swap real Nepali demo photos (no code changes needed)**
   Drop real `.jpg` / `.png` / `.webp` photos into `demo-images/` matching the filenames in `demo-images/image-map.json`. Live camera uploads are resized before being sent to `POST /api/analyze`.

## Two-Minute Demo Script

1. **0:00 — Home Screen & Pinned Paint Bucket**: Show the calm green-and-white phone layout with the `EN / नेपाली` toggle and bottom camera button. Point out the half-full **Asian Paints Wall Paint (4L Bucket)** pinned first with its red-orange **Hazardous** badge (`Rs 1,295`, well below half of `Rs 4,000` original) and open it to show the safety notice and score bar. Scroll down slightly to show a hazardous item unsold over 14 days displaying Kathmandu proper disposal points (Teku & Kalimati).
2. **0:40 — Dead Earbud Scrap Minimum**: Tap the **Dead Wireless Earbuds** listing priced at the **Rs 50 minimum** (scrap rule: not working, no reusable parts). Then filter by **Parts** to show **Redmi Note 11 — Parts Only** priced far higher by its working battery, speaker, and camera for repair shops.
3. **1:10 — Live Camera Sell Flow**: Tap the round green camera button in the center of the bottom bar. Point at any household object (or upload a backup photo), answer **Does it work?**, pick original price & fill %, and tap **Grade with AI**. Highlight that unclear photos below 60% confidence are rejected with **Please retake the photo**, and prices respect hard caps (`≤ 10%` scrap, `≤ 40%` partly working, never below `Rs 50`).
4. **1:45 — Easy 2-Tap Buy & Green Credits**: Tap **Buy** on a Rs 200+ item, toggle **Use my credits** (starts off; capped at 10% off — max Rs 20 off on a Rs 200 item even with 40 credits), enter name & phone, and tap **Confirm**. Open **Profile** to show the updated Green Credits balance, impact counts, and **Add to Home Screen** install prompt.

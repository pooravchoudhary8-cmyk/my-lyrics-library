# My Lyrics Library

A sleek, responsive, zero-framework Hindi song lyrics library and singing-practice tracker built with **HTML5**, **CSS3**, and **Vanilla JavaScript**, designed for static hosting on **Vercel**.

## Features

- **Progress Dashboard**: Live statistics for Total Songs, Completed Songs, Pending Songs, completion percentage, and an animated progress bar.
- **Song Catalogue**: Structured table with automatic serial numbering (`S.No.`), Song Name, Artist, interactive Status checkbox (green tick when Done, empty when Pending), and quick Action button.
- **Search, Filter & Sort**: Instant search by song name, filter pills (`All`, `Completed`, `Pending`), and sorting (`Default Order`, `A → Z`, `Z → A`).
- **Dedicated Lyrics Viewer**: Clean reading modal preserving original line breaks, song title, artist, Back button, Mark as Done / Mark as Pending toggle, Copy Lyrics button, and Previous / Next song navigation (plus keyboard shortcuts `Esc`, `←`, `→`).
- **Persistent Progress**: Saved automatically per unique song ID in `localStorage`, with a Reset Progress confirmation modal.
- **Responsive Design**: Dark charcoal & deep navy palette with warm champagne-gold accents across desktop, laptop, tablet, and mobile screens.

## Project Structure

```text
/
├── index.html   # Semantic application structure & modals
├── style.css    # Responsive dark-navy & champagne-gold styling
├── script.js    # Interactive rendering, filtering, lyrics viewer & localStorage state
├── songs.js     # Structured song data (id, title, artist, lyrics, completed)
├── vercel.json  # Vercel static hosting configuration & security headers
└── README.md    # Project documentation & deployment guide
```

## Updating Lyrics in `songs.js`

Each entry in `songs.js` follows:

```js
{
  id: 1,
  title: "Agar Tum Saath Ho",
  artist: "Alka Yagnik & Arijit Singh",
  lyrics: "Line 1\nLine 2...",
  completed: false,
  needsCompletion: false
}
```

Songs flagged with `needsCompletion: true` are highlighted in the UI for manual completion. Once full lyrics from your original ChatGPT export are pasted into `lyrics` (and `artist` updated), set `needsCompletion: false`.

## Local Preview

Since this is a pure static website, open `index.html` directly in your browser or serve the directory with any static HTTP server:

```bash
npx serve .
```

## Deploying to Vercel

### Option 1: Via GitHub + Vercel Dashboard (Recommended)
1. Create a GitHub repository named `my-lyrics-library` and push the `main` branch:
   ```bash
   git add .
   git commit -m "Initial commit: My Lyrics Library"
   git branch -M main
   git remote add origin https://github.com/<your-username>/my-lyrics-library.git
   git push -u origin main
   ```
2. Sign in to [vercel.com](https://vercel.com) and click **Add New → Project**.
3. Import the `my-lyrics-library` GitHub repository.
4. Keep the **Framework Preset** as **Other** (no build command or output directory override needed — static root `/` is served automatically via `vercel.json`).
5. Click **Deploy**.

### Option 2: Via Vercel CLI
1. Install and authenticate the Vercel CLI:
   ```bash
   npm i -g vercel
   vercel login
   ```
2. Deploy to production from the project root:
   ```bash
   vercel --prod
   ```

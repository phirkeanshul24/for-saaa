# Birthday Keepsake Website

A warm, romantic editorial birthday website built with pure HTML, CSS, and Vanilla JavaScript—no build tools or servers required.

## Quick Preview

1. Double-click `index.html` to open it directly in your browser, **or**
2. Run a local server from this folder:
   ```bash
   python -m http.server 8080
   ```
   and visit `http://localhost:8080`.

## Personalize Everything in One File

Open `config.js` to customize:
- **Her name, nickname, birthday date, and optional anniversary counter**
- **Polaroid photos, dates, locations, and hidden "behind the photo" notes** (`assets/photos/`)
- **Your openable love letter** (`letter.paragraphs`, salutation, signature)
- **"Reasons I Love You" keepsake notes** (`reasons.items`)
- **Birthday cake candle count & wish message** (`cake`)
- **Soundtrack**:
  - `mode: "synth"` (default): Plays a gentle built-in music box melody.
  - `mode: "audio"`: Drop an `.mp3` into `assets/music/our-song.mp3` (falls back to `"synth"` if missing).
  - `mode: "embed"`: Paste a Spotify or YouTube embed URL in `music.embedUrl`.

## Share It With Her Online (Free & Fast)

- **Netlify Drop**: Drag and drop the entire `birthday-gift` folder onto [app.netlify.com/drop](https://app.netlify.com/drop) for an instant private link.
- **GitHub Pages**: Push this folder to a GitHub repository and enable **Settings → Pages**.
- **Vercel**: Run `npx vercel` inside this folder.

## Heart-Shaped QR Studio (`qr.html`)

Open `qr.html` (or `http://localhost:8080/qr.html`) to generate a scannable heart-shaped QR code or printable keepsake card once your site is deployed to a live `https://...` link!

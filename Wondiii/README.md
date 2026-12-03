# Wonderful-Grace's Birthday Gift

**To use it:** upload `dist/index.html` to any static host (Netlify, Vercel, GitHub Pages, Cloudflare Pages), or open it in a browser.
The photos are inside the file, but the videos are in the `media` folder next to it, so upload both. Only the two fonts load from Google Fonts; without internet, fallback fonts are used.

**To edit:** change `src/config.js` (name, date, letter, card messages, wishes), then run `npm install && npm run build`.

**Photos:** they are in `src/photos/`. Captions are set in `src/photos.js`.

**Videos:** the files are in `media/` (copied to `dist/media/`). Frames and order are set in `src/videos.js`. Upload `index.html` together with the `media` folder, keeping them side by side.

**Date:** there is no countdown. On or before the birthday the page says "Today is the day", and afterwards it says the good wishes are still hers. The year is set in `src/config.js` and is never changed automatically.

**Built with:** React 19 and esbuild. The 3D (`src/engine.js`, `src/scenes.js`) is custom WebGL2, animations are CSS and canvas,
icons are Lucide (through `react-icons`, plus one Font Awesome kiss face), and the "Happy Birthday to You" music and effects are generated with Web Audio (`src/audio.js`).
Three.js, React Three Fiber and Framer Motion are not used.

Add `#no3d` to the end of a local file address to preview the version for devices without 3D support.

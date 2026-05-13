# photobooth.world

Spider-Verse sketchy photobooth — pick a country style, choose a frame, snap a selfie, download.

## Full step-by-step to go live (see roadmap below)

### Run locally
```bash
npm install
npm run dev
```
Open http://localhost:5173

### Deploy to GitHub Pages
```bash
npm run deploy
```

## Adding a new style
In `src/App.jsx`, add to the `STYLES` array:
```js
{
  id: "morocco",
  name: "Morocco",
  desc: "warm terracotta dust",
  emoji: "🕌",
  bg: "#c4622d",
  filter: "sepia(0.5) saturate(1.4) brightness(1.0) hue-rotate(-15deg) contrast(1.1)",
  tags: ["warm", "earthy", "spiced", "rich"],
  rotate: "0.6deg",
}
```

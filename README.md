# Naomika Rohra — portfolio

A hand-built static site in plain HTML, CSS and JavaScript with no build step and no framework.

The hero is a 3D universe of shooting stars drawn entirely in tiny gold and pink ASCII characters.


### Handy star settings (`js/stars.js` → `CONFIG`)

- `seed`: change the number for a different arrangement of stars.
- `palette`: the seven colours.
- `spawnEvery`: seconds between new shooting stars, as `[shortest, longest]`.
- `clearCentre`: how much the stars fade behind your name. `0` means no fading and `1` means the middle is empty.
- `desktop` / `mobile`: character size and how many stars, trail particles and background sparkles to draw.

The animation pauses when the hero scrolls out of view. People whose device asks for reduced motion see a still sky instead.

## Folder structure

```
naomika-portfolio/
├── index.html          ← all the words live here
├── css/style.css       ← colours + fonts at the top, then each section
├── js/
│   ├── stars.js        ← the ASCII shooting-star hero
│   ├── filmroll.js     ← film strip dragging + photo viewer
│   ├── theme.js        ← light / dark switch
│   └── main.js         ← nav menu, active link, footer year
├── assets/
│   ├── images/         ← favicon + project images
│   └── gallery/        ← film roll photos
└── README.md
```

## Preview locally

```bash
cd naomika-portfolio
python3 -m http.server 8000     # then open http://localhost:8000
```

## Deploy (free)

- **GitHub Pages:** go to the repo's **Settings → Pages**. Choose **Deploy from a branch**, then **main** and **/ (root)**, and click **Save**. The site goes live at `https://naomika123.github.io/naomika-portfolio/`.
- **Vercel:** go to https://vercel.com/new, import the repo, choose the **Other** preset and click Deploy.
- **Netlify:** go to https://app.netlify.com/start and import the repo. Leave the build command empty, set the publish directory to `.` and deploy.

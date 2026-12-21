# Naomika Rohra — portfolio

A hand-built static site: plain HTML, CSS and JavaScript. There's no build step and no framework, so editing a file and refreshing the page is all it takes.

The hero is a 3D universe of shooting stars drawn entirely in tiny gold and pink characters. Further down there's a film roll photo gallery you can drag. The site has a light and a dark mode.

## Which file controls what

| I want to change… | Open this file | Where in it |
|---|---|---|
| Any words: name, about me, jobs, projects, links, email | `index.html` | Each section starts with a comment like `<!-- ================= ABOUT ================= -->` |
| Colours (light mode) | `css/style.css` | The `:root { … }` block at the very top |
| Colours (dark mode) | `css/style.css` | The `:root[data-theme="dark"] { … }` block right after it |
| Fonts | `css/style.css` (`--serif`, `--sans`) and the Google Fonts `<link>` in `index.html` | Top of each file |
| Look of one section (spacing, sizes) | `css/style.css` | Sections are in page order, each under a comment heading like `/* ---------- Hero ---------- */` |
| Phone layout | `css/style.css` | The `@media` blocks near the bottom |
| The shooting stars (speed, colours, how many, how clear the middle is) | `js/stars.js` | The `CONFIG` block at the top |
| The film roll and photo viewer | `js/filmroll.js` | Photos and captions are in `index.html` |
| Light / dark switch | `js/theme.js` | |
| Little stars next to section titles | `js/ascii-stars.js` | The `CLUSTERS` list at the top |
| Gold highlighted words | `index.html` | Wrap words in `<span class="gold">…</span>` |
| Nav menu, active link, footer year | `js/main.js` | |
| Film roll photos | `assets/gallery/` | Swap the files, then update `src`, `alt` and `data-caption` in `index.html` |
| Project images, favicon | `assets/images/` | |
| Project cards and their pop-ups | `index.html` | Under `<!-- PROJECTS -->`: the card shows the picture, name and first line; everything in `project__details` shows in the pop-up |
| Project pop-up | `js/projects.js` | |

### Handy star settings (`js/stars.js` → `CONFIG`)

- `seed`: change the number for a different arrangement of stars.
- `palette`: the seven colours.
- `spawnEvery`: seconds between new shooting stars, as `[shortest, longest]`.
- `clearCentre`: how much the stars fade behind your name. `0` means no fading and `1` means the middle is empty.
- `desktop` / `mobile`: character size and how many stars, trail particles and background sparkles to draw.

The animation pauses when the hero scrolls out of view. People whose device asks for reduced motion see a still sky instead.

## Editing it yourself

- **Quickest, in the browser:** on the repo page on GitHub, press the `.` key. That opens the code in an editor (github.dev). Change files, then use the Source Control tab on the left to commit.
- **Single file:** open the file on GitHub, click the pencil icon, edit, then click **Commit changes**.
- **On your computer:** clone the repo, open the folder in VS Code, and preview with the command below. Push when you're happy.

If the site is on GitHub Pages, every commit to `main` goes live in a minute or two.

## Make it yours (checklist)

1. **Words:** edit `index.html` (search for "Your Role", "Company", "Project", "you@example.com", "your-handle").
2. **Film roll photos:** put photos in `assets/gallery/` and update each `<img src>`, `alt` and `data-caption`. JPG around 1600px on the long side works best (portrait photos get cropped to the frame, but open in full when clicked). Add or remove `<li class="frame">` items freely.
3. **Project images:** replace `assets/images/project-1.svg` etc.
4. **Resume:** add `assets/resume.pdf` (the contact section links to it).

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

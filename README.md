# Naomi Rohra — portfolio (scrapbook edition)

A hand-built static site: plain HTML, CSS and JavaScript. There's no build step and no framework, so editing a file and refreshing the page is all it takes.

## Which file controls what

| I want to change… | Open this file | Where in it |
|---|---|---|
| Any words: name, about me, jobs, projects, links, email | `index.html` | Each section starts with a comment like `<!-- ======== ABOUT ======== -->` |
| Where a sticker sits when the page loads | `index.html` | `data-x` / `data-y` (percent across / down the section), `data-r` (tilt). `data-mx` / `data-my` = spot on phones |
| How big a sticker is | `index.html` | `style="--w: 250px"` on the sticker |
| Colours (light mode) | `css/style.css` | The `:root { … }` block at the very top |
| Colours (dark mode) | `css/style.css` | The `:root[data-theme="dark"] { … }` block right after it |
| Fonts | `css/style.css` (`--serif`, `--sans`, `--type`, `--hand`) and the Google Fonts `<link>` in `index.html` | Top of each file |
| Look of one section (spacing, layout, paper effects) | `css/style.css` | Sections are in page order, each with a comment heading like `/* ---------- About ---------- */` |
| Phone layout | `css/style.css` | The `@media (max-width: 720px)` block near the bottom |
| Dragging stickers, "tidy up" | `js/stickers.js` | |
| The masking-tape ticker (speed, fling) | `js/ticker.js` | Words for it are in `index.html` |
| The film roll and photo viewer | `js/filmroll.js` | Photos and captions are in `index.html` |
| Light / dark switch | `js/theme.js` | |
| Nav menu, active link, footer year | `js/main.js` | |
| Sticker photos (cassette, CD, keycap…) | `assets/objects/` | Transparent WebP or PNG |
| Film roll photos | `assets/gallery/` | Swap the files, then update `src`, `alt` and `data-caption` in `index.html` |
| Project images, favicon | `assets/images/` | |

## Editing it yourself

- **Quickest, in the browser:** on the repo page on GitHub, press the `.` key. That opens the code in an editor (github.dev). Change files, then use the Source Control tab on the left to commit.
- **Single file:** open the file on GitHub, click the pencil icon, edit, then **Commit changes**.
- **On your computer:** clone the repo, open the folder in VS Code, and preview with the command under "Preview locally". Push when you're happy.

If the site is on GitHub Pages, every commit to `main` goes live in a minute or two.

## The idea

- **The idea:** the page is a scrapbook. Grey paper, cut-out headings, ticket stubs, tape, pink keycaps, a CD, a polaroid, and a film roll for the photos.
- **Interactive bits:**
  - **Stickers:** anything with a shadow in the hero, about, projects and contact sections can be dragged with the mouse or a finger. They tilt while you carry them and settle when you drop them. The browser remembers where you left them, and **tidy up** puts them back.
  - **Tape ticker:** the strip of masking tape scrolls by itself. You can grab it and fling it.
  - **Film roll:** drag the strip sideways and it keeps gliding. Click a frame and it opens as a print. Arrow keys, Esc and swipe all work.
  - **Entrance:** the first time a section scrolls into view, its stickers get slapped on one after another.
  - **Reduced motion:** if a visitor's system asks for reduced motion, the site skips the animations.

## Palette & type

| name | light | dark | used for |
|---|---|---|---|
| desk | `#ecebe7` | `#191816` | page background |
| ink | `#141414` | `#eeebe4` | text |
| sheet | `#fbfaf6` | `#e6e1d6` | notes, cards, envelope |
| box | `#121212` | `#eeebe4` | box behind the first letter |
| cobalt | `#2d43c8` | `#5a6ff0` | handwriting, blue tickets |
| pink | `#f2a7c6` | | keycaps, stamp, headings |
| tomato | `#d8402d` | | ticket print |
| butter | `#f3d46a` | | sticky notes, film canister |

Fonts (Google Fonts): **Instrument Serif** for the name and headings (with a boxed first letter), **Manrope** for body text, **Special Elite** for typed labels and **Reenie Beanie** for handwriting.

**Light and dark mode:** the button in the top-right corner switches between them. The site remembers the choice, and a first-time visitor gets their device's setting.

**Objects:** the cassette, CD, keycap, ticket, locket, flower, film canister and notebook page are cut-out photos in `assets/objects/` (WebP with transparent backgrounds). To use your own, swap in any transparent PNG or WebP.

## Folder structure

```
naomika-portfolio/
├── index.html          ← all the words and stickers live here
├── css/style.css       ← palette + fonts at the top (:root), then each section
├── js/
│   ├── theme.js        ← light / dark switch
│   ├── stickers.js     ← drag, remember, tidy up, slap-on entrance
│   ├── ticker.js       ← the masking-tape ticker
│   ├── filmroll.js     ← film strip dragging + photo viewer
│   └── main.js         ← nav menu, active link, footer year
├── assets/
│   ├── objects/        ← cut-out photos of the stickers
│   ├── images/         ← favicon + project images
│   ├── gallery/        ← film roll photos
│   └── resume.pdf      ← add yours (the contact section links to it)
└── README.md
```

## Make it yours (checklist)

1. **Words:** edit `index.html` (search for "Your Role", "Company", "Project", "you@example.com", "your-handle").
2. **Film roll photos:** put photos in `assets/gallery/` and update each `<img src>`, `alt` and `data-caption` in the film roll. Landscape JPG or WebP around 1200px wide works best. Add or remove `<li class="frame">` items freely.
3. **Polaroid:** swap the `img` inside `.polaroid` in the hero for a photo of you.
4. **Project images:** replace `assets/images/project-1.svg` etc.
5. **Move a sticker's starting spot:** see the table at the top. If you've already dragged stickers around in your browser, click **tidy up** to see the new starting spots.
6. **Add a sticker:** copy any element with `data-sticker` into a section with the `board` class.
7. **Colours:** change the variables at the top of `css/style.css`.

## Preview locally

```bash
cd portfolio-site
python3 -m http.server 8000     # then open http://localhost:8000
```

## Upload to GitHub

**In the browser:** create a repo at https://github.com/new. Click **uploading an existing file** and drag in everything *inside* `portfolio-site/`, so `index.html` is at the top level. Then click **Commit changes**.

**With git:**
```bash
cd portfolio-site
git init && git add . && git commit -m "Scrapbook portfolio"
git branch -M main
git remote add origin https://github.com/YOUR-USERNAME/YOUR-REPO.git
git push -u origin main
```

## Deploy (free)

- **GitHub Pages:** go to the repo's **Settings → Pages**. Choose **Deploy from a branch**, then **main** and **/ (root)**, and click **Save**. The site goes live at `https://YOUR-USERNAME.github.io/YOUR-REPO/`. If you name the repo `YOUR-USERNAME.github.io`, the site sits at the root URL instead.
- **Vercel:** go to https://vercel.com/new, import the repo, choose the **Other** preset and click Deploy.
- **Netlify:** go to https://app.netlify.com/start and import the repo. Leave the build command empty, set the publish directory to `.` and deploy.

To use a custom domain, buy one and add it in your host's domain settings.

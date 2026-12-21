# Naomika Rohra — portfolio
*not the repo that gets deployed 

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

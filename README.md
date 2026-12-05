# darrenzhao.me

The source of [darrenzhao.me](https://darrenzhao.me). React, TypeScript and Motion, built by Vite into static files and deployed to GitHub Pages.

## Run it locally

Needs Node 22.

```bash
npm install
npm run dev        # http://localhost:5173, live reload
npm run build      # the production build in dist/
npm run preview    # serve that build at http://localhost:4173
```

## Edit the words

All copy, links and projects live in **`src/content.ts`**. Components never hold text of their own, so you shouldn't need to open any other file to change what the site says.

- **Opening line, intro:** `opening.line`, `intro` (one string per sentence).
- **Currently:** add rows to `currently`, in the order you want them:
  ```ts
  { label: "reading", value: "…" },
  ```
- **Contact:** `contact.links` for Instagram/GitHub, `contact.email` for the address (kept in two parts on purpose, see Privacy below).

Commit and push to `main`, and the site redeploys in about a minute.

## Add a project

Add an object to `projects` in `src/content.ts`. Rows appear in the order listed.

```ts
{
  slug: "new-thing",                 // lowercase, no spaces
  title: "new thing",
  year: "2027",
  summary: "one line for the index.",
  body: ["A paragraph shown when the row is opened.", "Another, if needed."],
  facts: [{ label: "built with", value: "…" }],               // optional
  links: [{ label: "repo", href: "https://github.com/…" }],    // optional
  image: { src: "/images/new-thing.webp", alt: "…", width: 2000, height: 1250 }, // optional
},
```

## Add or swap images

Images are never committed as originals, because originals carry EXIF data (camera, time, often GPS).

1. Put the originals in `assets-src/`. This folder is gitignored.
2. Run `npm run images`. It writes AVIF and WebP copies to `public/images/` with all metadata removed, and prints the `image: { … }` line, with the correct width and height, to paste into `content.ts`.
3. Write real alt text: what the image shows, in a sentence.

Every build (locally and on GitHub) runs `scripts/check-exif.mjs`, which fails if any image in `public/` carries EXIF, GPS, XMP or IPTC data.

## Connect the custom domain

The repo is named `zhaoholdings.github.io`, so the site serves from the root path both at `zhaoholdings.github.io` and at the custom domain. No code change is needed to switch.

**1. Namecheap DNS** (Domain List → Manage → Advanced DNS). Remove any parking records, then add:

| Type | Host | Value |
|---|---|---|
| A | `@` | `185.199.108.153` |
| A | `@` | `185.199.109.153` |
| A | `@` | `185.199.110.153` |
| A | `@` | `185.199.111.153` |
| CNAME | `www` | `zhaoholdings.github.io.` |

Optionally, add AAAA records for IPv6 on `@`: `2606:50c0:8000::153`, `2606:50c0:8001::153`, `2606:50c0:8002::153`, `2606:50c0:8003::153`.

**Email forwarding** uses MX records on the same domain, so set up Namecheap's email forwarding as well. It doesn't conflict with the records above.

**2. GitHub** (repo → Settings → Pages):
- **Build and deployment → Source:** GitHub Actions.
- **Custom domain:** `darrenzhao.me` → Save. GitHub checks the DNS. That can take from a few minutes to a few hours after the Namecheap change.
- Once the check passes and the certificate is issued, tick **Enforce HTTPS**.

**3. Recommended:** verify the domain for your account (GitHub → Settings → Pages → Add a domain). This stops anyone else from claiming it on GitHub Pages.

`public/CNAME` records the domain too, but with Actions deployment, the Settings field is what GitHub actually uses.

**If the domain changes** (e.g. to `darrendzhao.me`): update `site.url` in `src/content.ts`, `public/CNAME`, the two URLs in `public/robots.txt` and `public/sitemap.xml`, and the custom domain in Settings → Pages.

## Privacy

This is a personal site of a minor. Keep it that way:
- No age, birthday, address, school schedule, practice times, or anything that says where you'll be and when. Location stays at "Northern Virginia".
- The email address is assembled in the browser, so it never appears whole in the HTML.
- No analytics, cookies, trackers, embeds or third-party requests. Fonts are self-hosted.
- Images go through `npm run images` (see above), never committed straight from a camera or phone.

## How it's put together

| Path | What |
|---|---|
| `src/content.ts` | All copy, links, projects |
| `src/styles.css` | Design tokens (colour, type scale, spacing, easing) and shared styles |
| `src/motion.ts` | Easing and duration tokens for every animation |
| `src/components/Opening.tsx` | The opening: the name docks into the header as you scroll |
| `src/components/Project.tsx` | A work row that opens in place |
| `src/three/` | The 3D object: `timeline.ts` (the choreography), `Scene.tsx` (rendering), `environment.ts` (the lighting) |
| `src/components/Backdrop.tsx` | Decides whether the 3D scene runs, and turns scroll into its timeline |
| `src/components/FilmStrip.tsx` | The photo strip (hidden until `photos` in `content.ts` has items). Photos develop from a negative as they come into view; tap to see one larger |
| `scripts/prerender.mjs` | Renders the pages to static HTML at build time |
| `scripts/fonts.py`, `icons.py`, `icons.mjs`, `og.mjs`, `poster.mjs` | One-off asset generators (fonts subset, favicon, share image, the 3D still) |
| `.github/workflows/deploy.yml` | Build and deploy on every push to `main` |

**Fonts:** Newsreader and Instrument Sans, both under the SIL Open Font License (licences in `public/fonts/`).

## How the 3D scene works

Think of it as a tiny film set that the page's scroll position directs.

- **Scene.** One object: 18 thin rounded slabs of metal stacked into a column. They're drawn as one batch (an "instanced mesh"), so the phone draws the whole thing in a single step.
- **Camera.** A virtual camera that circles the object. Scrolling moves it around; how far away it stands decides how big the object looks.
- **Lighting.** Chrome has no colour of its own. It only reflects its surroundings. So the code builds a small dark "studio" out of glowing panels and one faint warm strip (the safelight), then bakes it into a reflection map on the device. No image is downloaded. Turning that studio is what makes the bright bands roll across the metal.
- **Material.** Fully metallic and nearly smooth (`metalness 1`, `roughness 0.12`). That's what makes it read as liquid chrome.
- **Scroll.** `src/three/timeline.ts` lists five poses: opening, intro, work, currently and contact. Each pose has a position, size, twist, how far the slabs fly apart, the camera angle and the brightness. Scroll position picks a point between two poses and blends them. Because it's driven by position rather than by playing an animation, scrolling back up plays it in reverse. Phones get their own set of poses so the object stays clear of the text. On desktop the cursor tilts it slightly.

**Physics.**
- Each brick also has a body in a small physics world: Rapier, through `@react-three/rapier`.
- While a brick is home, its body is moved along with the choreography. A knocked brick switches to being moved by physics: gravity, collisions, friction. It lands on an invisible floor just below the sculpture.
- After 4 seconds without a touch, the scene switches loose bricks back and glides them home.
- The physics only runs while something is loose. At most 6 bricks (phones) or 10 (desktop) are loose at once.
- The engine is a separate `.wasm` file (~590 KB compressed). It is fetched only after the live scene is running, and never on the still-image path. `src/three/rapier-shim.ts` explains why it's a separate file.
- Code: `src/three/bricks.ts` (behaviour), `src/three/Physics.tsx` (the bodies), `useBrickHands` in `Scene.tsx` (clicks, taps, dragging).

**Staying light.**
- The scene's code (about 245 KB compressed) loads only after the page has finished loading.
- It draws a new frame only when something changes, and stops when nothing moves.
- It caps sharpness on high-density screens.
- If the device can't keep up (under ~24 fps), it switches to the still image for good.
- The still image (`public/poster.avif` / `.webp`) is also shown in three cases:
  - with reduced motion turned on
  - without WebGL
  - with software-only graphics

**Regenerating the still** after changing the object or the first pose:

```bash
npm run build && npm run preview
```

then, in a second terminal:

```bash
NODE_PATH="$(npm root -g)" npm run poster
```

Add `?3d` to the URL to force the live scene on, for testing.

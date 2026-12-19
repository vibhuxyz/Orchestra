# Landing page

The marketing site lives in `apps/landing`. It uses the Next.js App Router,
Tailwind CSS, shadcn/ui components backed by Radix UI, Framer Motion, and
Lucide icons. The page and interactive demos are in `app/page.jsx`, demo data
is in `app/data.js`, and shared styles are in `app/globals.css`.

From the repository root, install dependencies and start the site:

```bash
bun install
bun run landing
```

Open `http://localhost:3128`. Build and run the production version with:

```bash
bun run build:landing
bun run --filter @weave/landing start
```

The production build uses Next.js with Webpack. The desktop app has its own
development command, `bun dev`.

## Mac download

Before development and production builds, `prepare.mjs` checks for the root
`Weave.app`. On macOS, it packages that app into
`apps/landing/public/Weave.zip` using `ditto`. The archive is generated locally
and excluded from Git. The current app bundle targets Apple silicon.

On other platforms, or when the app bundle is absent, provide an existing
`apps/landing/public/Weave.zip` before starting or building the site. If no
archive is available, the download dialog links to the project README for build
instructions. The availability of the archive is determined when Next.js loads
its configuration, so restart the server or rebuild after adding it.

The local app bundle is ad-hoc signed. Prepare a properly signed and notarized
release before distributing it publicly.

## Content and publishing

The GitHub and Talk links point to the Orchestra repository and its issues page.
The changelog cards and demo conversations are maintained in the page source.
Update them when the product or repository changes. The sky and orchestra
images in `public/` came from the Conductor reference site. Clear their usage
rights or replace them before publishing.

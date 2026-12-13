# Study with Alan

A personal learning blog built with Astro and deployed to GitHub Pages.

## 1. Already set up (daily use)

```bash
cd study_with_alan
git pull                 # get the latest changes
npm install              # only if package.json changed
npm run dev              # start the dev server
```

Open http://localhost:4321/study_with_alan/ in your browser.

Other commands:

| Command           | What it does                              |
| ----------------- | ----------------------------------------- |
| `npm run build`   | Build the production site into `dist/`    |
| `npm run preview` | Serve the built `dist/` folder locally    |

To publish, push to `main`. GitHub Actions builds and deploys the site to
https://npthong96.github.io/study_with_alan/.

## 2. First-time setup

1. Install Git and [Node.js](https://nodejs.org/) 22 (the version used in CI).
   `npm` comes with Node.js.

   **macOS** (with [Homebrew](https://brew.sh/)):

   ```bash
   brew install git node@22
   brew link --overwrite --force node@22
   ```

   **Ubuntu** (with the NodeSource repository):

   ```bash
   sudo apt update
   sudo apt install -y git curl
   curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
   sudo apt install -y nodejs
   ```

   Check that it works:

   ```bash
   node -v   # should print v22.x
   npm -v
   ```

2. Clone the repo and install packages:

   ```bash
   git clone https://github.com/npthong96/study_with_alan.git
   cd study_with_alan
   npm install
   ```

3. Start the dev server and open http://localhost:4321/study_with_alan/:

   ```bash
   npm run dev
   ```

4. Check that the production build works:

   ```bash
   npm run build
   ```

5. (One time, on GitHub) Go to **Settings → Pages → Source** and select
   **GitHub Actions**, so pushes to `main` deploy automatically.

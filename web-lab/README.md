# Web Lab

Two independent websites. Each one deploys on its own to Vercel (or any static host).

| Folder | What it is | Tech |
|---|---|---|
| `resume-website/` | Personal resume / portfolio site | HTML, CSS, JavaScript (static) |
| `job-application-form/` | Job application form with a server-side API | HTML, CSS, JavaScript + Vercel serverless function (`api/apply.js`) |

---

## 1. Resume website (`resume-website/`)

**Features:** sticky nav with active-section highlight, mobile menu, dark/light mode (remembered), scroll animations, animated stats and skill bars, project filter, timeline, "Download PDF" (clean print layout), and a validated contact form that opens the visitor's email app.

**Make it yours:** edit the text in `index.html` (name, contact details, about, skills, experience, projects, education). Change `OWNER_EMAIL` at the top of the contact-form section in `script.js` to your email. The sample person "Aanya Sen" is placeholder content.

**Run locally:** just open `index.html` in a browser, or `npx serve resume-website`.

## 2. Job application form (`job-application-form/`)

**Features:**
- 5 sections: personal details, position, education & skills, resume & cover letter, declaration
- Text, email, tel, date, number, URL, select, radio, checkbox and textarea inputs
- Live validation with messages (age 18+, start date not in the past, phone/email/URL formats, min lengths, at least one skill, consent)
- Progress bar, character counter, draft autosave in the browser, "Clear form"
- Honeypot field against spam bots
- `POST /api/apply` validates everything again on the server and returns a reference number
- Success page with a summary and "Print / save copy"
- Optional: saves applications to a Supabase table
- If the API can't be reached (e.g. you opened `index.html` as a file), it saves the application in the browser so the demo still works

**Run locally (with the API):**
```bash
cd web-lab/job-application-form
node server.js      # needs Node 18+, no npm install required
# open http://localhost:3001
```

**Save applications to a database (optional):**
1. In Supabase > SQL Editor, run `job-application-form/schema.sql`.
2. In Vercel, add environment variables `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` (server-only, never put it in the HTML/JS).
3. Redeploy. Applications then appear in Supabase > Table Editor > `job_applications`.

Without these variables the form still works: applications are validated and accepted, and show up in Vercel > Project > Logs.

---

## Deploying to Vercel

Do this **twice**, once per site:

1. Push this repo to GitHub.
2. Go to https://vercel.com/new and import the repository.
3. Set **Root Directory** to `web-lab/resume-website` (first project) or `web-lab/job-application-form` (second project).
4. Framework preset: **Other**. Leave build command and output directory empty.
5. Click **Deploy**. You get a URL like `https://your-resume.vercel.app`.

Or with the CLI:
```bash
npm i -g vercel
cd web-lab/resume-website && vercel --prod
cd ../job-application-form && vercel --prod
```

Other hosts: the resume site works anywhere static (Netlify, GitHub Pages). The job form's API needs Vercel (or Netlify Functions with a small change); on a pure static host it falls back to saving in the browser.

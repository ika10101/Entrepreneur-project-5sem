// Vercel serverless function: POST /api/apply
// Validates a job application on the server and, if Supabase is configured,
// saves it to the `job_applications` table.
//
// Environment variables (set in Vercel > Project > Settings > Environment Variables):
//   SUPABASE_URL               e.g. https://xxxx.supabase.co
//   SUPABASE_SERVICE_ROLE_KEY  server-only key (never expose it in the browser)
// Without them the API still validates and accepts applications (logged only).

const POSITIONS = [
  "Front-end Developer",
  "Back-end Developer",
  "Full-stack Developer",
  "UI/UX Designer",
  "Data Analyst",
  "Digital Marketing Executive",
];
const EMPLOYMENT = ["Full-time", "Part-time", "Internship", "Contract"];
const WORK_MODES = ["On-site", "Remote", "Hybrid"];

const str = (v, max = 500) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const isUrl = (v) => {
  try {
    return /^https?:$/.test(new URL(v).protocol);
  } catch {
    return false;
  }
};

export function validate(body) {
  const d = {
    firstName: str(body.firstName, 50),
    lastName: str(body.lastName, 50),
    email: str(body.email, 120).toLowerCase(),
    phone: str(body.phone, 20),
    dob: str(body.dob, 10),
    city: str(body.city, 60),
    gender: str(body.gender, 30),
    position: str(body.position, 60),
    startDate: str(body.startDate, 10),
    experience: Number(body.experience),
    salary: body.salary === "" || body.salary == null ? null : Number(body.salary),
    employmentType: str(body.employmentType, 30),
    workMode: str(body.workMode, 30),
    education: str(body.education, 60),
    institution: str(body.institution, 120),
    skills: Array.isArray(body.skills) ? body.skills.map((s) => str(s, 40)).filter(Boolean).slice(0, 20) : [],
    resumeUrl: str(body.resumeUrl, 500),
    portfolio: str(body.portfolio, 500),
    coverLetter: str(body.coverLetter, 2000),
    source: str(body.source, 60),
    consent: body.consent === true,
  };

  const f = {};
  if (d.firstName.length < 2) f.firstName = "First name is required.";
  if (!d.lastName) f.lastName = "Last name is required.";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(d.email)) f.email = "Enter a valid email address.";
  if (!/^\+?[0-9\s-]{10,15}$/.test(d.phone)) f.phone = "Enter a valid phone number.";
  if (d.city.length < 2) f.city = "City is required.";

  const dob = new Date(d.dob);
  const adult = new Date();
  adult.setFullYear(adult.getFullYear() - 18);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(d.dob) || isNaN(dob) || dob > adult) f.dob = "You must be at least 18 years old.";

  if (!POSITIONS.includes(d.position)) f.position = "Choose a valid position.";
  const todayStr = new Date().toISOString().slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(d.startDate) || d.startDate < todayStr) f.startDate = "Start date cannot be in the past.";
  if (!Number.isFinite(d.experience) || d.experience < 0 || d.experience > 50) f.experience = "Experience must be 0–50 years.";
  if (d.salary !== null && (!Number.isFinite(d.salary) || d.salary < 0)) f.salary = "Salary must be a positive number.";
  if (!EMPLOYMENT.includes(d.employmentType)) f.employmentType = "Choose an employment type.";
  if (!WORK_MODES.includes(d.workMode)) f.workMode = "Choose a work mode.";
  if (!d.education) f.education = "Highest qualification is required.";
  if (d.institution.length < 2) f.institution = "College / University is required.";
  if (d.skills.length === 0) f.skills = "Choose at least one skill.";
  if (!isUrl(d.resumeUrl)) f.resumeUrl = "Enter a valid resume link.";
  if (d.portfolio && !isUrl(d.portfolio)) f.portfolio = "Enter a valid link.";
  if (d.coverLetter.length < 50) f.coverLetter = "Please write at least 50 characters.";
  if (!d.consent) f.consent = "You must accept the declaration.";

  return { data: d, fields: f };
}

function makeRef() {
  return "APP-" + Date.now().toString(36).toUpperCase() + "-" + Math.random().toString(36).slice(2, 6).toUpperCase();
}

export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Method not allowed." });
  }

  let body = req.body;
  if (typeof body === "string") {
    try {
      body = JSON.parse(body);
    } catch {
      return res.status(400).json({ error: "Invalid JSON." });
    }
  }
  body = body || {};

  // Honeypot: bots fill hidden fields. Pretend success, store nothing.
  if (body.website) return res.status(200).json({ ok: true, reference: makeRef(), stored: "none" });

  const { data, fields } = validate(body);
  if (Object.keys(fields).length) {
    return res.status(422).json({ error: "Please fix the highlighted fields.", fields });
  }

  const reference = makeRef();
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !key) {
    console.log("Application received (no database configured):", reference, data.email, data.position);
    return res.status(200).json({ ok: true, reference, stored: "log" });
  }

  try {
    const r = await fetch(`${url.replace(/\/$/, "")}/rest/v1/job_applications`, {
      method: "POST",
      headers: {
        apikey: key,
        Authorization: `Bearer ${key}`,
        "Content-Type": "application/json",
        Prefer: "return=minimal",
      },
      body: JSON.stringify({
        reference,
        first_name: data.firstName,
        last_name: data.lastName,
        email: data.email,
        phone: data.phone,
        dob: data.dob,
        city: data.city,
        gender: data.gender,
        position: data.position,
        start_date: data.startDate,
        experience_years: data.experience,
        expected_salary: data.salary,
        employment_type: data.employmentType,
        work_mode: data.workMode,
        education: data.education,
        institution: data.institution,
        skills: data.skills,
        resume_url: data.resumeUrl,
        portfolio_url: data.portfolio || null,
        cover_letter: data.coverLetter,
        source: data.source || null,
      }),
    });
    if (!r.ok) {
      console.error("Supabase insert failed:", r.status, await r.text());
      return res.status(502).json({ error: "Could not save your application. Please try again later." });
    }
    return res.status(200).json({ ok: true, reference, stored: "database" });
  } catch (err) {
    console.error("Supabase request error:", err);
    return res.status(502).json({ error: "Could not save your application. Please try again later." });
  }
}

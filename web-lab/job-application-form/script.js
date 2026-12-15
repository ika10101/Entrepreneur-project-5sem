const form = document.getElementById("application-form");
const statusEl = document.getElementById("form-status");
const submitBtn = document.getElementById("submit-btn");
const DRAFT_KEY = "job-application-draft";

document.getElementById("year").textContent = new Date().getFullYear();

// ---------- Date limits ----------
const today = new Date();
const iso = (d) => d.toISOString().slice(0, 10);
const dob = document.getElementById("dob");
const maxDob = new Date(today.getFullYear() - 18, today.getMonth(), today.getDate());
dob.max = iso(maxDob);
dob.min = "1950-01-01";
document.getElementById("startDate").min = iso(today);

// ---------- Validation ----------
function errorElFor(el) {
  const field = el.closest(".field");
  return field ? field.querySelector(".error") : null;
}

function setError(el, msg) {
  const err = errorElFor(el);
  if (err) err.textContent = msg || "";
  if (el.matches("input:not([type=radio]):not([type=checkbox]), select, textarea")) {
    el.classList.toggle("invalid", Boolean(msg));
    el.classList.toggle("valid", !msg && el.value.trim() !== "");
  }
  return !msg;
}

function messageFor(el) {
  const v = el.value.trim();
  const label = (el.labels && el.labels[0] ? el.labels[0].textContent : el.name).replace("*", "").trim();

  if (el.type === "checkbox") return el.required && !el.checked ? "You must accept this to continue." : "";
  if (el.required && !v) return `${label} is required.`;
  if (!v) return "";

  if (el.minLength > 0 && v.length < el.minLength) return `Please enter at least ${el.minLength} characters.`;
  if (el.type === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) return "Enter a valid email address.";
  if (el.type === "tel" && !/^\+?[0-9\s-]{10,15}$/.test(v)) return "Enter a valid phone number (10–15 digits).";
  if (el.type === "url") {
    try {
      const u = new URL(v);
      if (!/^https?:$/.test(u.protocol)) throw new Error();
    } catch {
      return "Enter a full link starting with https://";
    }
  }
  if (el.type === "number") {
    const n = Number(v);
    if (Number.isNaN(n)) return "Enter a number.";
    if (el.min !== "" && n < Number(el.min)) return `Must be at least ${el.min}.`;
    if (el.max !== "" && n > Number(el.max)) return `Must be at most ${el.max}.`;
  }
  if (el.type === "date") {
    if (el.min && v < el.min) return el.id === "startDate" ? "Start date cannot be in the past." : "Please check this date.";
    if (el.max && v > el.max) return el.id === "dob" ? "You must be at least 18 years old." : "Please check this date.";
  }
  return "";
}

function validateField(el) {
  return setError(el, messageFor(el));
}

function validateGroup(name, message) {
  const group = form.querySelector(`[data-group="${name}"]`);
  const ok = [...form.elements[name]].some((i) => i.checked);
  group.parentElement.querySelector(".error").textContent = ok ? "" : message;
  return ok;
}

const singleFields = [...form.querySelectorAll("input:not([type=radio]):not([name=skills]):not(#website), select, textarea")];
const groups = [
  ["employmentType", "Please choose an employment type."],
  ["workMode", "Please choose a work mode."],
  ["skills", "Please choose at least one skill."],
];

function validateAll() {
  let firstBad = null;
  singleFields.forEach((el) => {
    if (!validateField(el) && !firstBad) firstBad = el;
  });
  groups.forEach(([name, msg]) => {
    if (!validateGroup(name, msg) && !firstBad) firstBad = form.elements[name][0];
  });
  if (firstBad) firstBad.focus();
  return !firstBad;
}

singleFields.forEach((el) => {
  el.addEventListener("blur", () => validateField(el));
  el.addEventListener("input", () => {
    if (el.classList.contains("invalid")) validateField(el);
  });
});
groups.forEach(([name, msg]) =>
  [...form.elements[name]].forEach((i) => i.addEventListener("change", () => validateGroup(name, msg)))
);

// ---------- Character counter ----------
const cover = document.getElementById("coverLetter");
const coverCount = document.getElementById("cover-count");
const updateCount = () => (coverCount.textContent = cover.value.length);
cover.addEventListener("input", updateCount);

// ---------- Progress bar ----------
function updateProgress() {
  const required = singleFields.filter((el) => el.required);
  let done = required.filter((el) => (el.type === "checkbox" ? el.checked : el.value.trim() && !messageFor(el))).length;
  groups.forEach(([name]) => {
    if ([...form.elements[name]].some((i) => i.checked)) done++;
  });
  const pct = Math.round((done / (required.length + groups.length)) * 100);
  document.getElementById("progress-bar").style.width = pct + "%";
  document.getElementById("progress-text").textContent = pct + "% complete";
}

// ---------- Collect data ----------
function collect() {
  const fd = new FormData(form);
  const data = {};
  for (const [k, v] of fd.entries()) {
    if (k === "skills") (data.skills = data.skills || []).push(v);
    else data[k] = typeof v === "string" ? v.trim() : v;
  }
  data.skills = data.skills || [];
  data.consent = document.getElementById("consent").checked;
  return data;
}

// ---------- Draft autosave ----------
function saveDraft() {
  const d = collect();
  delete d.website;
  localStorage.setItem(DRAFT_KEY, JSON.stringify(d));
}

function loadDraft() {
  let d;
  try {
    d = JSON.parse(localStorage.getItem(DRAFT_KEY) || "null");
  } catch {
    d = null;
  }
  if (!d) return;
  Object.entries(d).forEach(([k, v]) => {
    const el = form.elements[k];
    if (!el) return;
    if (k === "skills") [...el].forEach((c) => (c.checked = v.includes(c.value)));
    else if (k === "consent") el.checked = Boolean(v);
    else if (el instanceof RadioNodeList) [...el].forEach((r) => (r.checked = r.value === v));
    else el.value = v;
  });
}

form.addEventListener("input", () => {
  saveDraft();
  updateProgress();
});
form.addEventListener("change", updateProgress);

let skipResetConfirm = false;
form.addEventListener("reset", (e) => {
  if (!skipResetConfirm && !confirm("Clear everything you have entered?")) {
    e.preventDefault();
    return;
  }
  skipResetConfirm = false;
  localStorage.removeItem(DRAFT_KEY);
  setTimeout(() => {
    form.querySelectorAll(".error").forEach((x) => (x.textContent = ""));
    form.querySelectorAll(".invalid, .valid").forEach((x) => x.classList.remove("invalid", "valid"));
    statusEl.textContent = "";
    updateCount();
    updateProgress();
  });
});

// ---------- Submit ----------
function makeRef() {
  return "APP-" + Date.now().toString(36).toUpperCase() + "-" + Math.random().toString(36).slice(2, 6).toUpperCase();
}

async function send(data) {
  // On Vercel (or `node server.js`) this posts to the serverless API.
  const res = await fetch("/api/apply", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(body.error || "Submission failed.");
    err.fields = body.fields;
    err.server = true;
    throw err;
  }
  return body;
}

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  statusEl.textContent = "";
  statusEl.className = "form-status";
  if (!validateAll()) {
    statusEl.textContent = "Please fix the highlighted fields.";
    statusEl.classList.add("err");
    return;
  }

  const data = collect();
  submitBtn.disabled = true;
  submitBtn.textContent = "Submitting…";

  let result;
  try {
    result = await send(data);
  } catch (err) {
    if (err.server) {
      statusEl.textContent = err.message;
      statusEl.classList.add("err");
      if (err.fields) {
        Object.entries(err.fields).forEach(([name, msg]) => {
          const el = form.elements[name];
          if (el && !(el instanceof RadioNodeList)) setError(el, msg);
        });
      }
      submitBtn.disabled = false;
      submitBtn.textContent = "Submit application";
      return;
    }
    // No API available (e.g. file opened directly): keep a local copy so the demo still works.
    const saved = JSON.parse(localStorage.getItem("job-applications") || "[]");
    const reference = makeRef();
    saved.push({ reference, submittedAt: new Date().toISOString(), ...data });
    localStorage.setItem("job-applications", JSON.stringify(saved));
    result = { reference, stored: "browser" };
  }

  localStorage.removeItem(DRAFT_KEY);
  showSuccess(data, result);
});

function showSuccess(data, result) {
  document.getElementById("s-name").textContent = `${data.firstName} ${data.lastName}`;
  document.getElementById("s-ref").textContent = result.reference;
  document.getElementById("s-note").textContent =
    result.stored === "database"
      ? `A confirmation has been recorded. We will contact you at ${data.email}.`
      : result.stored === "browser"
      ? "Demo mode: the server API was not reachable, so this application was saved in this browser only."
      : `Your application was received. We will contact you at ${data.email}.`;

  const rows = [
    ["Name", `${data.firstName} ${data.lastName}`],
    ["Email", data.email],
    ["Phone", data.phone],
    ["City", data.city],
    ["Position", data.position],
    ["Type / mode", `${data.employmentType} · ${data.workMode}`],
    ["Start date", data.startDate],
    ["Experience", `${data.experience} year(s)`],
    ["Expected salary", data.salary ? `₹${Number(data.salary).toLocaleString("en-IN")}` : "—"],
    ["Education", `${data.education}, ${data.institution}`],
    ["Skills", data.skills.join(", ")],
    ["Resume", data.resumeUrl],
  ];
  const dl = document.getElementById("summary");
  dl.innerHTML = "";
  rows.forEach(([k, v]) => {
    const dt = document.createElement("dt");
    const dd = document.createElement("dd");
    dt.textContent = k;
    dd.textContent = v;
    dl.append(dt, dd);
  });

  form.hidden = true;
  document.querySelector(".progress").hidden = true;
  document.getElementById("progress-text").hidden = true;
  document.getElementById("success").hidden = false;
  window.scrollTo({ top: 0, behavior: "smooth" });
}

document.getElementById("new-app").addEventListener("click", () => {
  skipResetConfirm = true;
  form.reset();
  form.querySelectorAll(".valid").forEach((x) => x.classList.remove("valid"));
  submitBtn.disabled = false;
  submitBtn.textContent = "Submit application";
  form.hidden = false;
  document.querySelector(".progress").hidden = false;
  document.getElementById("progress-text").hidden = false;
  document.getElementById("success").hidden = true;
  updateCount();
  updateProgress();
});

// ---------- Init ----------
loadDraft();
updateCount();
updateProgress();

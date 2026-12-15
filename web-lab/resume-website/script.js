// Footer year
document.getElementById("year").textContent = new Date().getFullYear();

// Mobile menu
const toggle = document.querySelector(".nav-toggle");
const links = document.getElementById("nav-links");
toggle.addEventListener("click", () => {
  const open = links.classList.toggle("open");
  toggle.setAttribute("aria-expanded", String(open));
});
links.querySelectorAll("a").forEach((a) =>
  a.addEventListener("click", () => {
    links.classList.remove("open");
    toggle.setAttribute("aria-expanded", "false");
  })
);

// Dark / light theme
const themeBtn = document.getElementById("theme-toggle");
function setThemeIcon() {
  const dark = document.documentElement.getAttribute("data-theme") === "dark";
  themeBtn.innerHTML = dark ? "&#9728;" : "&#9790;";
}
themeBtn.addEventListener("click", () => {
  const dark = document.documentElement.getAttribute("data-theme") === "dark";
  if (dark) document.documentElement.removeAttribute("data-theme");
  else document.documentElement.setAttribute("data-theme", "dark");
  localStorage.setItem("theme", dark ? "light" : "dark");
  setThemeIcon();
});
setThemeIcon();

// Download as PDF (uses the browser's "Save as PDF")
document.getElementById("print-btn").addEventListener("click", () => window.print());

// Count-up numbers
function countUp(el) {
  const target = parseFloat(el.dataset.count);
  const decimals = parseInt(el.dataset.decimals || "0", 10);
  const start = performance.now();
  const duration = 1200;
  function step(now) {
    const p = Math.min((now - start) / duration, 1);
    el.textContent = (target * p).toFixed(decimals);
    if (p < 1) requestAnimationFrame(step);
  }
  requestAnimationFrame(step);
}

// Reveal sections on scroll (and run counters / skill bars)
const observer = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add("visible");
      entry.target.querySelectorAll("[data-count]").forEach(countUp);
      observer.unobserve(entry.target);
    });
  },
  { threshold: 0.15 }
);
document.querySelectorAll(".reveal").forEach((s) => observer.observe(s));

// Highlight current section in the nav
const navAnchors = [...links.querySelectorAll("a")];
const sectionObserver = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        navAnchors.forEach((a) =>
          a.classList.toggle("active", a.getAttribute("href") === "#" + entry.target.id)
        );
      }
    });
  },
  { rootMargin: "-45% 0px -50% 0px" }
);
document.querySelectorAll("section[id]").forEach((s) => sectionObserver.observe(s));

// Project filter
const chips = document.querySelectorAll(".chip");
chips.forEach((chip) =>
  chip.addEventListener("click", () => {
    chips.forEach((c) => c.classList.remove("active"));
    chip.classList.add("active");
    const f = chip.dataset.filter;
    document.querySelectorAll(".project").forEach((p) => {
      p.classList.toggle("hidden", f !== "all" && !p.dataset.tags.split(" ").includes(f));
    });
  })
);

// Contact form: validate, then open the visitor's email app
const form = document.getElementById("contact-form");
const OWNER_EMAIL = "aanya.sen@example.com";

function showError(input, message) {
  const err = input.parentElement.querySelector(".error");
  err.textContent = message;
  input.classList.toggle("invalid", Boolean(message));
}

function validate(input) {
  const v = input.value.trim();
  if (!v) return showError(input, "This field is required."), false;
  if (input.type === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v))
    return showError(input, "Enter a valid email address."), false;
  if (input.minLength > 0 && v.length < input.minLength)
    return showError(input, `Please enter at least ${input.minLength} characters.`), false;
  showError(input, "");
  return true;
}

form.querySelectorAll("input, textarea").forEach((i) =>
  i.addEventListener("input", () => validate(i))
);

form.addEventListener("submit", (e) => {
  e.preventDefault();
  const fields = [...form.querySelectorAll("input, textarea")];
  const ok = fields.map(validate).every(Boolean);
  if (!ok) return;
  const { name, email, message } = Object.fromEntries(new FormData(form));
  const subject = encodeURIComponent(`Message from ${name} via resume website`);
  const body = encodeURIComponent(`${message}\n\nFrom: ${name} <${email}>`);
  window.location.href = `mailto:${OWNER_EMAIL}?subject=${subject}&body=${body}`;
  document.getElementById("contact-status").textContent =
    "Thanks! Your email app should open with the message ready to send.";
  form.reset();
});

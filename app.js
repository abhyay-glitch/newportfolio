(() => {
  "use strict";

  const $ = (sel, scope = document) => scope.querySelector(sel);
  const $$ = (sel, scope = document) => [...scope.querySelectorAll(sel)];
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const root = document.documentElement;
  root.classList.add("js");

  /* ---------- Theme toggle (remembered) ---------- */
  try {
    const saved = localStorage.getItem("pf-theme");
    if (saved === "light" || saved === "dark") root.dataset.theme = saved;
  } catch (_) { /* storage blocked: keep system default */ }

  $("#theme").addEventListener("click", () => {
    const isDark = root.dataset.theme === "dark" ||
      (!root.dataset.theme && matchMedia("(prefers-color-scheme: dark)").matches);
    root.dataset.theme = isDark ? "light" : "dark";
    try { localStorage.setItem("pf-theme", root.dataset.theme); } catch (_) {}
  });

  /* ---------- Tool logos (names used across the page) ---------- */
  // [simple-icons slug or "", fallback color, fallback letter]
  const TOOLS = {
    "Wave Accounting": ["", "#1c6dd0", "W"],
    "Excel": ["", "#107c41", "X"],
    "Microsoft Office": ["", "#d83b01", "O"],
    "Google Workspace": ["googleworkspace", "#4285f4", "G"],
    "Canva": ["canva", "#00c4cc", "C"],
    "Facebook Marketplace": ["facebook", "#1877f2", "f"],
    "GitHub": ["github", "#181717", "G"],
    "Supabase": ["supabase", "#3ecf8e", "S"],
    "Cloudflare": ["cloudflare", "#f38020", "C"],
    "Cloudflare Turnstile": ["cloudflare", "#f38020", "T"],
    "HTML5": ["html5", "#e34f26", "H"],
    "CSS3": ["css3", "#1572b6", "C"],
    "JavaScript": ["javascript", "#c9a400", "J"],
  };

  function toolChip(name) {
    const [slug, color, letter] = TOOLS[name] || ["", "#888", name[0]];
    const wrap = document.createElement("span");
    wrap.className = "tool";
    const logo = document.createElement("span");
    logo.className = "lg";
    const useLetter = () => { logo.style.background = color; logo.textContent = letter; };
    if (slug) {
      logo.style.background = "#fff";
      const img = new Image(16, 16);
      img.alt = "";
      img.loading = "lazy";
      img.addEventListener("error", () => { img.remove(); useLetter(); });
      img.src = `https://cdn.simpleicons.org/${slug}`;
      logo.append(img);
    } else {
      useLetter();
    }
    wrap.append(logo, document.createTextNode(name));
    return wrap;
  }

  // Scrolling marquee (two copies so the loop is seamless)
  const roll = $("#roll");
  if (roll) {
    const names = ["Wave Accounting", "Excel", "Microsoft Office", "Google Workspace", "Canva", "Facebook Marketplace", "GitHub", "Supabase", "Cloudflare"];
    const frag = document.createDocumentFragment();
    [...names, ...names].forEach(n => frag.append(toolChip(n)));
    roll.append(frag);
  }

  // Fill chip groups marked with data-tools="A,B,C"
  $$("[data-tools]").forEach(el => {
    el.dataset.tools.split(",").map(s => s.trim()).forEach(n => el.append(toolChip(n)));
  });

  /* ---------- Websites I've built ----------
     EDIT HERE. Add one object per website, copy an existing block and change it.
       name        : shown as the card title
       url         : live site link (must start with https://). Leave "" to show "Link coming soon"
       github      : optional GitHub repo link (https://github.com/...). Leave "" to hide the button
       image       : optional screenshot path, e.g. "sites/marketplace.png" (put it in the site folder). Leave "" for the gradient
       description : one or two sentences about what it does
       tags        : short tech/skill names shown as chips
  */
  const SITES = [
    {
      name: "Portfolio",
      url: "https://myportfolio-3yc.pages.dev/",
      github: "",
      image: "",
      description: "This portfolio. A static site with a protected resume flow, built on Cloudflare Pages with Supabase and Turnstile.",
      tags: ["Cloudflare Pages", "Supabase", "Turnstile", "JavaScript"],
    },
    {
      name: "Marketplace website",
      url: "",
      github: "",
      image: "",
      description: "A small marketplace with listings stored in Supabase and a fast static front end.",
      tags: ["HTML", "CSS", "Supabase", "Cloudflare", "GitHub"],
    },
  ];

  const el = (tag, cls = "", text = "") => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text) n.textContent = text;
    return n;
  };
  const safeHttps = (u) => (typeof u === "string" && /^https:\/\/[^\s]+$/.test(u) ? u : "");
  const hostOf = (u) => { try { return new URL(u).host; } catch (_) { return ""; } };
  const initialsOf = (name) => name.split(/\s+/).map(w => w[0]).join("").slice(0, 2).toUpperCase();

  function siteCard(s) {
    const url = safeHttps(s.url);
    const github = safeHttps(s.github);
    const card = el("article", "site spot rv");

    const frame = el("div", "site-frame");
    const bar = el("div", "site-bar");
    bar.append(el("i"), el("i"), el("i"), el("span", "", url ? hostOf(url) : "coming soon"));
    const shot = el("div", "site-shot");
    if (s.image) {
      const img = new Image();
      img.alt = `Screenshot of ${s.name}`;
      img.loading = "lazy";
      img.addEventListener("error", () => { img.remove(); shot.append(el("span", "", initialsOf(s.name))); });
      img.src = s.image;
      shot.append(img);
    } else {
      shot.append(el("span", "", initialsOf(s.name)));
    }
    frame.append(bar, shot);

    const body = el("div", "site-body");
    body.append(el("h3", "", s.name), el("p", "", s.description));
    if (s.tags && s.tags.length) {
      const chips = el("div", "chips");
      s.tags.forEach(t => chips.append(el("span", "", t)));
      body.append(chips);
    }

    const actions = el("div", "site-actions");
    if (url) {
      const a = el("a", "btn sm", "Visit site ↗");
      a.href = url; a.target = "_blank"; a.rel = "noopener noreferrer";
      actions.append(a);
    } else {
      const soon = el("span", "btn sm o soon", "Link coming soon");
      soon.setAttribute("aria-disabled", "true");
      actions.append(soon);
    }
    if (github) {
      const g = el("a", "btn sm o", "GitHub ↗");
      g.href = github; g.target = "_blank"; g.rel = "noopener noreferrer";
      actions.append(g);
    }
    body.append(actions);

    card.append(frame, body);
    return card;
  }

  const sitesGrid = $("#sites-grid");
  if (sitesGrid) SITES.forEach(s => sitesGrid.append(siteCard(s)));

  /* ---------- Typing effect in the hero ---------- */
  const tw = $("#tw");
  if (tw && !reduceMotion) {
    const words = ["Work that gets finished.", "Numbers you can trust.", "Customers who get answers."];
    let w = 0, n = words[0].length, dir = -1;
    const tick = () => {
      const s = words[w];
      n += dir;
      tw.textContent = s.slice(0, n);
      let delay = dir < 0 ? 38 : 72;
      if (dir > 0 && n === s.length) { dir = -1; delay = 2200; }
      else if (dir < 0 && n === 0) { w = (w + 1) % words.length; dir = 1; delay = 350; }
      setTimeout(tick, delay);
    };
    setTimeout(tick, 2200);
  }

  /* ---------- Count-up stats ---------- */
  const counters = $$("[data-count]");
  counters.forEach(el => { if (!reduceMotion) el.textContent = "0"; });
  const countIO = new IntersectionObserver(entries => entries.forEach(e => {
    if (!e.isIntersecting) return;
    countIO.unobserve(e.target);
    const el = e.target;
    const end = Number(el.dataset.count);
    if (reduceMotion) { el.textContent = end; return; }
    const start = performance.now(), dur = 900;
    const step = now => {
      const p = Math.min((now - start) / dur, 1);
      el.textContent = Math.round(end * (1 - Math.pow(1 - p, 3)));
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }), { threshold: 0.6 });
  counters.forEach(el => countIO.observe(el));

  /* ---------- Reveal on scroll ---------- */
  const revealIO = new IntersectionObserver(entries => entries.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add("in"); revealIO.unobserve(e.target); }
  }), { threshold: 0.08 });
  $$(".rv").forEach(el => revealIO.observe(el));

  /* ---------- Cursor spotlight on cards ---------- */
  $$(".spot").forEach(el => el.addEventListener("pointermove", e => {
    const r = el.getBoundingClientRect();
    el.style.setProperty("--mx", `${e.clientX - r.left}px`);
    el.style.setProperty("--my", `${e.clientY - r.top}px`);
  }));

  /* ---------- Active nav link + progress bar ---------- */
  const links = $$("#nav a");
  const linkFor = new Map(links.map(a => [a.hash.slice(1), a]));
  const navIO = new IntersectionObserver(entries => entries.forEach(e => {
    if (!e.isIntersecting) return;
    links.forEach(a => a.classList.toggle("on", a === linkFor.get(e.target.id)));
  }), { rootMargin: "-35% 0px -60% 0px" });
  linkFor.forEach((_, id) => { const s = document.getElementById(id); if (s) navIO.observe(s); });

  const bar = $("#bar");
  const updateBar = () => {
    const h = document.documentElement;
    const max = (h.scrollHeight - h.clientHeight) || 1;
    bar.style.transform = `scaleX(${h.scrollTop / max})`;
  };
  addEventListener("scroll", updateBar, { passive: true });

  /* ---------- Turnstile (explicit render, so it works inside the dialog) ---------- */
  const TS_SITEKEY = "0x4AAAAAAGyVyazsd-D3s3Fy";
  const widgets = { contact: null, resume: null };

  function whenTurnstile(cb, tries = 0) {
    if (window.turnstile) return cb();
    if (tries > 60) return; // give up after ~15s; the form still shows, server will reject if needed
    setTimeout(() => whenTurnstile(cb, tries + 1), 250);
  }

  whenTurnstile(() => {
    if (!widgets.contact && $("#ts-contact")) {
      widgets.contact = turnstile.render("#ts-contact", { sitekey: TS_SITEKEY, theme: "auto" });
    }
  });

  function ensureResumeWidget() {
    whenTurnstile(() => {
      if (!widgets.resume && $("#ts-resume")) {
        widgets.resume = turnstile.render("#ts-resume", { sitekey: TS_SITEKEY, theme: "auto" });
      }
    });
  }

  /* ---------- Shared POST helper ---------- */
  async function postForm(url, form, widgetId, msgEl, btn) {
    btn.disabled = true;
    msgEl.textContent = "Sending...";
    const fd = new FormData(form);
    if (widgetId != null && window.turnstile) {
      fd.set("cf-turnstile-response", turnstile.getResponse(widgetId) || "");
    }
    try {
      const r = await fetch(url, { method: "POST", body: fd });
      return await r.json().catch(() => ({ ok: false, error: "The form is not available right now. Please try again later." }));
    } catch (_) {
      return { ok: false, error: "Network error. Please try again." };
    } finally {
      btn.disabled = false;
    }
  }

  /* ---------- Contact form ---------- */
  const cf = $("#cf");
  cf.addEventListener("submit", async e => {
    e.preventDefault();
    const msg = $("#cfmsg");
    const d = await postForm("/api/contact", cf, widgets.contact, msg, cf.querySelector("button"));
    msg.textContent = d.ok ? "Message sent. I will reply soon." : (d.error || "Something went wrong.");
    if (d.ok) cf.reset();
    if (window.turnstile && widgets.contact != null) turnstile.reset(widgets.contact);
  });

  /* ---------- Resume request dialog ---------- */
  const dlg = $("#rq");
  const rf = $("#rq-form");

  $$("[data-open-resume]").forEach(btn => btn.addEventListener("click", () => {
    if (typeof dlg.showModal === "function") dlg.showModal();
    else dlg.setAttribute("open", "");
    $("#rq-msg").textContent = "";
    ensureResumeWidget();
    setTimeout(() => rf.querySelector("input[name=name]").focus(), 50);
  }));

  $$("[data-close]", dlg).forEach(b => b.addEventListener("click", () => dlg.close()));
  dlg.addEventListener("click", e => { if (e.target === dlg) dlg.close(); });

  rf.addEventListener("submit", async e => {
    e.preventDefault();
    const msg = $("#rq-msg");
    const d = await postForm("/api/resume/request", rf, widgets.resume, msg, rf.querySelector("button[type=submit]"));
    if (d.ok) {
      msg.textContent = d.message || "Request sent. If it is approved, you will get an email with a secure download link.";
      rf.reset();
    } else {
      msg.textContent = d.error || "Something went wrong.";
    }
    if (window.turnstile && widgets.resume != null) turnstile.reset(widgets.resume);
  });
})();

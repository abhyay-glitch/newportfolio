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
     EDIT HERE. One object per website.
       title   : card title, numbered like "05. My Site"
       status  : badge text. Words containing "Development" use the amber style
       url     : live link (must start with https://). "" shows "Live link coming soon"
       github  : GitHub link. "" hides the GitHub button
       preview : page loaded in the preview box (the homepage). "" shows "Preview coming soon"
       image   : optional screenshot used instead of the live preview. "" to skip
       logo    : logo path (e.g. "sites/logos/x.png") or https URL. "" shows initials
       stack   : tech line under the title
       summary : one or two sentences
       points  : bullets. Wrap text in **double asterisks** to make it bold
  */
  const SITES = [
    {
      title: "01. Learning Hub (3D Virtual Labs & Analytics) & Integrated Marketplace",
      status: "Live & Operational",
      url: "https://learn.studyhub-ph.workers.dev/",
      github: "",
      preview: "https://learn.studyhub-ph.workers.dev/",
      image: "",
      logo: "https://learn.studyhub-ph.workers.dev/logo-mark.svg",
      stack: "HTML • CSS • JS (3D Labs) • Supabase • Resend • GitHub • Cloudflare",
      summary: "A working dual-purpose platform combining an educational portal with a live online marketplace and built-in customer chat.",
      points: [
        "Built interactive **3D TLE virtual laboratories** (Hand Spa, Dressmaking), digital quizzes, and games.",
        "Engineered **Supabase student score tracking** that automatically saves assessment data and class records.",
        "Connected a **real-time customer chat system**, Resend email alerts, and Cloudflare global hosting.",
      ],
    },
    {
      title: "02. LaunchMate AI — Business & AI Solutions",
      status: "Live",
      url: "https://launchmateai.pages.dev",
      github: "",
      preview: "https://launchmateai.pages.dev",
      image: "",
      logo: "sites/logos/launchmate.png",
      stack: "HTML • CSS • JavaScript • Supabase • Resend • GitHub • Cloudflare",
      summary: "A live business web platform built to showcase AI-driven tools and digital services.",
      points: [
        "Coded responsive front-end layouts and interactive user flows for desktop and mobile.",
        "Connected **Supabase backend storage** and **Resend email notifications** for client inquiries.",
        "Managed CI/CD deployments through **GitHub and Cloudflare Pages**.",
      ],
    },
    {
      title: "03. Plaza Buyer — International Digital Marketplace",
      status: "In Development",
      url: "https://marketplace-listing.pages.dev/",
      github: "",
      preview: "https://marketplace-listing.pages.dev/",
      image: "",
      logo: "sites/logos/marketplace-listing.png",
      stack: "HTML • CSS • JavaScript • Supabase • Resend • GitHub • Cloudflare",
      summary: "A cross-border e-commerce marketplace engineered to connect international buyers and sellers.",
      points: [
        "Architecting **Postgres database schemas and user authentication** in Supabase.",
        "Integrating **Resend transactional email** workflows for order and account alerts.",
        "Configured domain routing, SSL security, and edge hosting on **Cloudflare**.",
      ],
    },
    {
      title: "04. Personal Portfolio — Full-Stack Developer & VA",
      status: "Live",
      url: "https://myportfolio-3yc.pages.dev/",
      github: "https://github.com/abhyay-glitch/newportfolio",
      preview: "https://myportfolio-3yc.pages.dev/",
      image: "",
      logo: "logo.svg",
      stack: "HTML • CSS • JS • Cloudflare Functions • Supabase • Turnstile • GSC",
      summary: "A fast, edge-hosted portfolio showcasing web applications, operations case studies, and security architecture.",
      points: [
        "Built a static front end with serverless **Pages Functions**, **Supabase RLS**, and **Turnstile** bot checks.",
        "Contact form messages are stored in Supabase, and the XML sitemap is verified in Google Search Console.",
      ],
    },
  ];

  const framed = window.top !== window.self; // true when this page is shown inside another page
  const PREVIEW_W = 1280, PREVIEW_H = 800;

  const el = (tag, cls = "", text = "") => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text) n.textContent = text;
    return n;
  };
  const https = (u) => (typeof u === "string" && /^https:\/\/[^\s]+$/.test(u) ? u : "");
  const hostOf = (u) => { try { return new URL(u).host; } catch (_) { return ""; } };
  const initialsOf = (title) => (title.match(/[A-Za-z]+/g) || ["?"]).slice(0, 2).map(w => w[0]).join("").toUpperCase();
  const parseBold = (text) => text.split(/(\*\*[^*]+\*\*)/).filter(Boolean)
    .map(p => (p.startsWith("**") ? el("strong", "", p.slice(2, -2)) : document.createTextNode(p)));

  // Load preview iframes only when they are near the screen
  const lazyIO = new IntersectionObserver(entries => entries.forEach(e => {
    if (!e.isIntersecting) return;
    e.target.src = e.target.dataset.src;
    lazyIO.unobserve(e.target);
  }), { rootMargin: "200px" });

  // Scale each 1280px preview to fit its box
  const scaleRO = new ResizeObserver(entries => entries.forEach(e => {
    const f = e.target.querySelector("iframe");
    if (f) f.style.transform = `scale(${e.target.clientWidth / PREVIEW_W})`;
  }));

  function siteCard(s) {
    const url = https(s.url), github = https(s.github), preview = https(s.preview);
    const isDev = /development/i.test(s.status || "");

    const slot = el("div", "site-slot");
    const card = el("article", "site rv");

    // Header: logo, title, status
    const head = el("div", "site-head");
    const logoBox = el("div", "site-logo");
    const mono = el("span", "", initialsOf(s.title));
    if (s.logo) {
      const img = new Image();
      img.alt = "";
      img.loading = "lazy";
      img.addEventListener("error", () => { img.remove(); logoBox.append(mono); });
      img.src = s.logo;
      logoBox.append(img);
    } else {
      logoBox.append(mono);
    }
    const titles = el("div", "site-titles");
    titles.append(el("h3", "", s.title), el("span", "site-status" + (isDev ? " dev" : ""), s.status));
    head.append(logoBox, titles);

    // Preview of the homepage
    const pv = el("div", "site-preview");
    const bar = el("div", "site-bar");
    bar.append(el("i"), el("i"), el("i"), el("span", "", url ? hostOf(url) : "coming soon"));
    const view = el("div", "site-view");
    if (s.image) {
      const img = new Image();
      img.alt = `${s.title} screenshot`;
      img.loading = "lazy";
      img.addEventListener("error", () => { img.remove(); view.append(el("span", "site-empty", "Preview coming soon")); });
      img.src = s.image;
      view.append(img);
    } else if (preview && !framed) {
      const f = el("iframe");
      f.title = `${s.title} homepage preview`;
      f.setAttribute("sandbox", "allow-scripts allow-same-origin allow-popups");
      f.setAttribute("referrerpolicy", "no-referrer");
      f.setAttribute("tabindex", "-1");
      f.dataset.src = preview;
      view.append(f);
      lazyIO.observe(f);
      scaleRO.observe(view);
    } else {
      view.append(el("span", "site-empty", framed ? "Preview shows on the live portfolio" : "Preview coming soon"));
    }
    if (url) {
      const cover = el("a", "site-cover");
      cover.href = url;
      cover.target = "_blank";
      cover.rel = "noopener noreferrer";
      cover.setAttribute("aria-label", `Open ${s.title}`);
      view.append(cover);
    }
    pv.append(bar, view);

    // Body: stack, summary, bullets, links
    const body = el("div", "site-body");
    body.append(el("p", "site-stack", s.stack));
    body.append(el("p", "site-summary", s.summary));
    const ul = el("ul", "site-points");
    (s.points || []).forEach(t => {
      const li = el("li");
      parseBold(t).forEach(n => li.append(n));
      ul.append(li);
    });
    body.append(ul);

    const links = el("div", "site-links");
    if (url) {
      const a = el("a", "", isDev ? "Preview Build →" : "Live Site →");
      a.href = url; a.target = "_blank"; a.rel = "noopener noreferrer";
      links.append(a);
    } else {
      links.append(el("span", "site-soon", "Live link coming soon"));
    }
    if (github) {
      const g = el("a", "", "GitHub Code →");
      g.href = github; g.target = "_blank"; g.rel = "noopener noreferrer";
      links.append(g);
    }
    body.append(links);

    card.append(head, pv, body);
    slot.append(card);
    return slot;
  }

  const sitesGrid = $("#sites-grid");
  if (sitesGrid) {
    SITES.forEach(s => sitesGrid.append(siteCard(s)));
    // Tilt toward the cursor, unless the visitor prefers reduced motion
    if (!reduceMotion) {
      $$(".site-slot").forEach(slot => {
        slot.addEventListener("pointermove", e => {
          const r = slot.getBoundingClientRect();
          const x = (e.clientX - r.left) / r.width - 0.5;
          const y = (e.clientY - r.top) / r.height - 0.5;
          slot.style.setProperty("--rx", `${(-y * 6).toFixed(2)}deg`);
          slot.style.setProperty("--ry", `${(x * 8).toFixed(2)}deg`);
        });
        slot.addEventListener("pointerleave", () => {
          slot.style.setProperty("--rx", "0deg");
          slot.style.setProperty("--ry", "0deg");
        });
      });
    }
  }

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
  const widgets = { contact: null };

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

})();

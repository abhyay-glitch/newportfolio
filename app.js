(() => {
  "use strict";

  const $ = (sel, scope = document) => scope.querySelector(sel);
  const $$ = (sel, scope = document) => [...scope.querySelectorAll(sel)];
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const root = document.documentElement;
  root.classList.add("js");

  /* ---------- Theme toggle (remembered) ---------- */
  try {
    const saved = localStorage.getItem("jdc-theme");
    if (saved === "light" || saved === "dark") root.dataset.theme = saved;
  } catch (_) {}

  $("#theme").addEventListener("click", () => {
    const isDark = root.dataset.theme === "dark" ||
      (!root.dataset.theme && matchMedia("(prefers-color-scheme: dark)").matches);
    root.dataset.theme = isDark ? "light" : "dark";
    try { localStorage.setItem("jdc-theme", root.dataset.theme); } catch (_) {}
  });

  /* ---------- Progress bar ---------- */
  const bar = $("#bar");
  addEventListener("scroll", () => {
    const h = document.documentElement;
    const max = (h.scrollHeight - h.clientHeight) || 1;
    bar.style.transform = `scaleX(${h.scrollTop / max})`;
  }, { passive: true });

  /* ---------- Reveal on scroll ---------- */
  const revealIO = new IntersectionObserver(entries => entries.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add("in"); revealIO.unobserve(e.target); }
  }), { threshold: 0.08 });

  /* ---------- Count-up numbers (overview) ---------- */
  const countIO = new IntersectionObserver(entries => entries.forEach(e => {
    if (!e.isIntersecting) return;
    countIO.unobserve(e.target);
    const el = e.target;
    const end = Number(el.dataset.count);
    if (reduceMotion) { el.textContent = end; return; }
    el.textContent = "0";
    const start = performance.now(), dur = 900;
    const step = now => {
      const p = Math.min((now - start) / dur, 1);
      el.textContent = Math.round(end * (1 - Math.pow(1 - p, 3)));
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }), { threshold: 0.6 });
  $$("[data-count]").forEach(el => countIO.observe(el));

  /* ---------- Views: a section is shown only when its nav item is opened ---------- */
  const VIEWS = ["overview", "about", "experience", "websites", "hands-on", "certifications", "contact"];
  const navLinks = $$("#nav a");

  function showView() {
    const wanted = (location.hash || "#overview").slice(1);
    const id = VIEWS.includes(wanted) ? wanted : "overview";
    $$(".view").forEach(v => { v.hidden = v.dataset.view !== id; });
    navLinks.forEach(a => {
      if (a.dataset.view === id) a.setAttribute("aria-current", "page");
      else a.removeAttribute("aria-current");
    });
    // Browser tab title, top bar label, and address follow the open page
    const LABELS = {
      overview: "Home", about: "About", experience: "Work Experience", websites: "Websites",
      "hands-on": "Hands-on Builds", certifications: "Certifications", contact: "Contact",
    };
    const label = LABELS[id];
    document.title = `${label} · Juan dela Cruz`;

    $$(`#view-${id} .rv`).forEach(el => revealIO.observe(el));
    if (id === "contact") ensureContactWidget();
    $$(`#view-${id} [data-count]`).forEach(el => countIO.observe(el));
    window.scrollTo({ top: 0, behavior: "auto" });
  }
  addEventListener("hashchange", showView);

  /* ---------- Websites I've built ----------
     EDIT HERE. One object per website.
       title   : card title, numbered
       status  : badge text. Text with "Development" uses the amber style
       url     : live link (must start with https://). "" shows "Live link coming soon"
       github  : GitHub link. "" hides the GitHub button
       preview : homepage URL shown as a live preview. "" shows "Preview coming soon"
       logo    : logo path (e.g. "sites/logos/x.png") or https URL. "" shows initials
       stack   : tech line under the title
       summary : one or two sentences
       points  : bullets. Wrap text in **double asterisks** to make it bold
  */
  const SITES = [
    {
      title: "01. LaunchMate AI — Business & AI Solutions Platform",
      status: "Live",
      url: "https://launchmateai.pages.dev",
      github: "",
      preview: "https://launchmateai.pages.dev",
      logo: "sites/logos/launchmate.png",
      stack: "HTML · CSS · JavaScript · GitHub · Supabase · Cloudflare · Resend",
      summary: "A live business web platform designed to showcase AI-driven tools and digital services.",
      points: [
        "Coded a responsive front-end interface for desktop and mobile.",
        "Connected **Supabase** for backend data handling and **Resend** for automated client email inquiries.",
        "Deployed globally on **Cloudflare Pages**.",
      ],
    },
    {
      title: "02. Learning Hub — Educational Web Platform",
      status: "Live",
      url: "https://learn.studyhub-ph.workers.dev/",
      github: "",
      preview: "https://learn.studyhub-ph.workers.dev/",
      logo: "https://learn.studyhub-ph.workers.dev/logo-mark.svg",
      stack: "HTML · CSS · JavaScript · GitHub · Supabase · Cloudflare · Resend",
      summary: "An interactive educational platform built to organize learning modules and student resources.",
      points: [
        "Engineered an accessible layout for students and educators.",
        "Configured **Supabase storage** for structured records and **Resend** for user notifications.",
        "Automated deployments via **GitHub and Cloudflare**.",
      ],
    },
    {
      title: "03. Plaza Buyer — International Digital Marketplace",
      status: "In Development",
      url: "https://marketplace-listing.pages.dev/",
      github: "",
      preview: "https://marketplace-listing.pages.dev/",
      logo: "sites/logos/marketplace-listing.png",
      stack: "HTML · CSS · JavaScript · GitHub · Supabase · Cloudflare · Resend",
      summary: "A cross-border e-commerce marketplace engineered to connect international buyers and sellers.",
      points: [
        "Architecting scalable **Postgres schemas and authentication** in Supabase.",
        "Integrating **Resend transactional email**, custom domain routing, and SSL security on Cloudflare.",
      ],
    },
    {
      title: "04. Personal Portfolio — Full-Stack Developer & VA Showcase",
      status: "Live",
      url: "https://myportfolio-3yc.pages.dev/",
      github: "https://github.com/abhyay-glitch/newportfolio",
      preview: "https://myportfolio-3yc.pages.dev/",
      logo: "brand-mark.png",
      stack: "HTML · CSS · JavaScript · Cloudflare Pages/Functions · Supabase · Turnstile · Google Search Console",
      summary: "A fast, edge-hosted portfolio showcasing web applications, operations case studies, and system architecture.",
      points: [
        "Built the front end with serverless **Pages Functions**, **Row Level Security** in Supabase, and **Turnstile** anti-spam verification.",
        "Contact messages are stored in Supabase, and the XML sitemap is indexed through Google Search Console.",
      ],
    },
  ];

  const framed = window.top !== window.self; // avoid nested previews
  const PREVIEW_W = 1280;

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

  // Load each preview only when it is near the screen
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

    // Live homepage preview
    const pv = el("div", "site-preview");
    const bar = el("div", "site-bar");
    bar.append(el("i"), el("i"), el("i"), el("span", "", url ? hostOf(url) : "coming soon"));
    const view = el("div", "site-view");
    if (preview && !framed) {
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
      const a = el("a", "", isDev ? "Preview build →" : "Live site →");
      a.href = url; a.target = "_blank"; a.rel = "noopener noreferrer";
      links.append(a);
    } else {
      links.append(el("span", "site-soon", "Live link coming soon"));
    }
    if (github) {
      const g = el("a", "", "GitHub code →");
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

  /* ---------- Avatar photo: shows only when profile.jpg exists ---------- */
  const avatarImg = $(".avatar img");
  if (avatarImg) {
    const show = () => { if (avatarImg.naturalWidth > 0) avatarImg.hidden = false; };
    avatarImg.addEventListener("load", show);
    if (avatarImg.complete) show();
  }

  /* ---------- Certificates: missing images show a placeholder; click opens a viewer ---------- */
  $$(".cert-img img").forEach(img => {
    const mark = () => img.setAttribute("data-missing", "");
    img.addEventListener("error", mark);
    if (img.complete && img.naturalWidth === 0) mark();
  });

  const lb = $("#lb");
  const lbImg = $("#lb-img");
  const lbCap = $("#lb-cap");
  $$(".cert-img").forEach(btn => btn.addEventListener("click", () => {
    const img = $("img", btn);
    if (img.hasAttribute("data-missing")) return; // nothing to show yet
    lbImg.src = btn.dataset.src;
    lbImg.alt = btn.dataset.cap;
    lbCap.textContent = btn.dataset.cap;
    if (typeof lb.showModal === "function") lb.showModal();
    else lb.setAttribute("open", "");
  }));
  $$("[data-close]", lb).forEach(b => b.addEventListener("click", () => lb.close()));
  lb.addEventListener("click", e => { if (e.target === lb) lb.close(); });

  /* ---------- Turnstile (explicit render) ---------- */
  const TS_SITEKEY = "0x4AAAAAAGyVyazsd-D3s3Fy";
  let contactWidget = null;
  function whenTurnstile(cb, tries = 0) {
    if (window.turnstile) return cb();
    if (tries > 60) return;
    setTimeout(() => whenTurnstile(cb, tries + 1), 250);
  }
  function ensureContactWidget() {
    whenTurnstile(() => {
      if (contactWidget == null && $("#ts-contact")) {
        contactWidget = turnstile.render("#ts-contact", { sitekey: TS_SITEKEY, theme: "auto" });
      }
    });
  }

  /* ---------- Contact form ---------- */
  const cf = $("#cf");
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
  cf.addEventListener("submit", async e => {
    e.preventDefault();
    const msg = $("#cfmsg");
    if (contactWidget == null) {
      ensureContactWidget();
      msg.textContent = "The security check is still loading. Please wait a moment and try again.";
      return;
    }
    const d = await postForm("/api/contact", cf, contactWidget, msg, cf.querySelector("button"));
    msg.textContent = d.ok ? "Message sent. I will reply soon." : (d.error || "Something went wrong.");
    if (d.ok) cf.reset();
    if (window.turnstile && contactWidget != null) turnstile.reset(contactWidget);
  });

  /* ---------- Daily drivers: tools ticker with logos ---------- */
  const TOOLS = {
    "Wave Accounting": ["", "#1c6dd0", "W"],
    "Excel": ["", "#107c41", "X"],
    "Microsoft Office": ["", "#d83b01", "O"],
    "Google Workspace": ["googleworkspace", "#4285f4", "G"],
    "Google Search Console": ["googlesearchconsole", "#4285f4", "S"],
    "Canva": ["canva", "#00c4cc", "C"],
    "Facebook Marketplace": ["facebook", "#1877f2", "f"],
    "GitHub": ["github", "#181717", "G"],
    "Supabase": ["supabase", "#3ecf8e", "S"],
    "Cloudflare": ["cloudflare", "#f38020", "C"],
    "Cloudflare Turnstile": ["", "#f38020", "T"],
    "Resend": ["resend", "#000000", "R"],
    "HTML5": ["html5", "#e34f26", "H"],
    "CSS3": ["css3", "#1572b6", "C"],
    "JavaScript": ["javascript", "#c9a400", "J"],
  };
  function toolChip(name) {
    const [slug, color, letter] = TOOLS[name] || ["", "#888", name[0]];
    const wrap = el("span", "tool");
    const logo = el("span", "lg");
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
  const roll = $("#roll");
  if (roll) {
    const names = ["Wave Accounting", "Excel", "Microsoft Office", "Google Workspace", "Google Search Console",
      "Canva", "Facebook Marketplace", "GitHub", "Supabase", "Cloudflare", "Cloudflare Turnstile", "Resend",
      "HTML5", "CSS3", "JavaScript"];
    const frag = document.createDocumentFragment();
    [...names, ...names].forEach(n => frag.append(toolChip(n)));
    roll.append(frag);
  }

  /* ---------- Start ---------- */
  showView();
})();

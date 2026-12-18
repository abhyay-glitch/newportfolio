// Routes (all under /api/resume/):
//   POST /request    visitor asks for access (Turnstile checked, owner emailed)
//   GET  /decide     owner opens the signed review link (shows approve/deny buttons)
//   POST /decide     owner submits approve/deny (signature checked, one decision only)
//   GET  /download   visitor opens the emailed link, PDF is streamed from private storage
//
// Env vars: SUPABASE_URL, SUPABASE_SERVICE_KEY, TURNSTILE_SECRET, RESEND_API_KEY,
//           MAIL_FROM, OWNER_EMAIL, APP_SECRET, SITE_URL
// Supabase: table resume_requests (see setup steps), private bucket "resumes" with resume.pdf

const RESUME_OBJECT = "resumes/resume.pdf";
const REVIEW_WINDOW_MS = 7 * 24 * 60 * 60 * 1000; // owner review links last 7 days
const ACCESS_WINDOW_MS = 72 * 60 * 60 * 1000;     // requester download links last 72 hours
const MAX_DOWNLOADS = 3;

const enc = new TextEncoder();

/* ---------- small helpers ---------- */

const json = (data, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
  });

const esc = (s) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

const clean = (v, max) => String(v ?? "").trim().slice(0, max);
const validEmail = (s) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s) && s.length <= 200;
const validUuid = (s) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(s);

const toHex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");

async function hmacHex(secret, message) {
  const key = await crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return toHex(await crypto.subtle.sign("HMAC", key, enc.encode(message)));
}

async function sha256Hex(text) {
  return toHex(await crypto.subtle.digest("SHA-256", enc.encode(text)));
}

// Constant-time string comparison
function safeEqual(a, b) {
  if (typeof a !== "string" || typeof b !== "string" || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

function randomToken() {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  let bin = "";
  bytes.forEach((b) => (bin += String.fromCharCode(b)));
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

const configured = (env) =>
  ["SUPABASE_URL", "SUPABASE_SERVICE_KEY", "TURNSTILE_SECRET", "RESEND_API_KEY", "MAIL_FROM", "OWNER_EMAIL", "APP_SECRET", "SITE_URL"]
    .every((k) => env[k]);

const siteBase = (env) => env.SITE_URL.replace(/\/+$/, "");

function sb(env, path, init = {}) {
  return fetch(`${env.SUPABASE_URL}${path}`, {
    ...init,
    headers: {
      apikey: env.SUPABASE_SERVICE_KEY,
      Authorization: `Bearer ${env.SUPABASE_SERVICE_KEY}`,
      "Content-Type": "application/json",
      ...(init.headers || {}),
    },
  });
}

async function sendEmail(env, to, subject, html) {
  const r = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: env.MAIL_FROM, to: [to], subject, html }),
  }).catch(() => null);
  return !!(r && r.ok);
}

async function verifyTurnstile(env, form, request) {
  const ts = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
    method: "POST",
    body: new URLSearchParams({
      secret: env.TURNSTILE_SECRET,
      response: String(form.get("cf-turnstile-response") || ""),
      remoteip: request.headers.get("CF-Connecting-IP") || "",
    }),
  })
    .then((r) => r.json())
    .catch(() => ({ success: false }));
  return !!ts.success;
}

// Small HTML page for the owner / visitor (no scripts, locked-down CSP)
function page(title, body, status = 200) {
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex">
<title>${esc(title)}</title>
<style>
body{font:16px/1.6 system-ui,-apple-system,sans-serif;max-width:560px;margin:64px auto;padding:0 20px;color:#0f1a2e;background:#f4f6fb}
.card{background:#fff;border:1px solid #e2e7f0;border-radius:20px;padding:28px}
h1{font-size:22px;margin:0 0 10px}.muted{color:#4f5b72;font-size:14px}
dl{display:grid;grid-template-columns:90px 1fr;gap:6px 12px;font-size:14px}dt{color:#4f5b72}dd{margin:0;word-break:break-word}
.btns{display:flex;gap:10px;margin-top:20px;flex-wrap:wrap}
button{border:0;border-radius:999px;padding:12px 22px;font:700 15px system-ui,sans-serif;cursor:pointer;color:#fff;background:#2456d6}
button.deny{background:#fff;color:#0f1a2e;box-shadow:inset 0 0 0 1.5px #e2e7f0}
</style></head><body><div class="card">${body}</div></body></html>`;
  return new Response(html, {
    status,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Robots-Tag": "noindex",
      "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'",
    },
  });
}

/* ---------- Route handlers ---------- */

export async function onRequestPost(ctx) {
  const action = ctx.params.action;
  try {
    if (action === "request") return await handleRequest(ctx);
    if (action === "decide") return await handleDecision(ctx);
    return json({ ok: false, error: "Not found." }, 404);
  } catch {
    return json({ ok: false, error: "Something went wrong. Please try again." }, 500);
  }
}

export async function onRequestGet(ctx) {
  const action = ctx.params.action;
  try {
    if (action === "decide") return await showDecision(ctx);
    if (action === "download") return await handleDownload(ctx);
    return page("Not found", `<h1>Page not found</h1>`, 404);
  } catch {
    return page("Something went wrong", `<h1>Something went wrong</h1><p class="muted">Please try again later.</p>`, 500);
  }
}

/* 1) Visitor requests access */
async function handleRequest({ request, env }) {
  if (!configured(env)) return json({ ok: false, error: "Resume requests are not set up yet. Please try again later." }, 500);

  let form;
  try {
    form = await request.formData();
  } catch {
    return json({ ok: false, error: "Invalid request." }, 400);
  }

  if (form.get("website")) return json({ ok: true }); // honeypot

  const name = clean(form.get("name"), 100);
  const email = clean(form.get("email"), 200).toLowerCase();
  const reason = clean(form.get("reason"), 500);

  if (!name || !validEmail(email)) {
    return json({ ok: false, error: "Please enter your name and a valid email." }, 400);
  }

  if (!(await verifyTurnstile(env, form, request))) {
    return json({ ok: false, error: "Verification failed. Please try again." }, 400);
  }

  // Only one open request per email in 24 hours
  const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
  const existing = await sb(
    env,
    `/rest/v1/resume_requests?select=id&email=eq.${encodeURIComponent(email)}&status=eq.pending&created_at=gte.${encodeURIComponent(since)}&limit=1`
  );
  if (!existing.ok) return json({ ok: false, error: "Could not process the request. Please try again." }, 500);
  if ((await existing.json()).length) {
    return json({ ok: true, message: "You already have a pending request. You will hear back by email once it is reviewed." });
  }

  const insert = await sb(env, "/rest/v1/resume_requests?select=id", {
    method: "POST",
    headers: { Prefer: "return=representation" },
    body: JSON.stringify({ name, email, reason }),
  });
  if (!insert.ok) return json({ ok: false, error: "Could not process the request. Please try again." }, 500);
  const [row] = await insert.json();

  // Signed review link for the owner (expires in 7 days)
  const exp = Date.now() + REVIEW_WINDOW_MS;
  const sig = await hmacHex(env.APP_SECRET, `${row.id}|${exp}`);
  const reviewUrl = `${siteBase(env)}/api/resume/decide?id=${row.id}&exp=${exp}&sig=${sig}`;

  const sent = await sendEmail(
    env,
    env.OWNER_EMAIL,
    `Resume request from ${name}`,
    `<div style="font-family:system-ui,sans-serif;font-size:15px;line-height:1.6;color:#0f1a2e">
      <p><strong>${esc(name)}</strong> asked for access to your resume.</p>
      <p>Email: ${esc(email)}<br>Reason: ${esc(reason || "(not given)")}</p>
      <p><a href="${esc(reviewUrl)}" style="display:inline-block;background:#2456d6;color:#fff;padding:12px 22px;border-radius:999px;text-decoration:none;font-weight:700">Review request</a></p>
      <p style="color:#4f5b72;font-size:13px">This link works for 7 days and only once. Approve only people you want to share your resume with.</p>
    </div>`
  );

  if (!sent) {
    // Roll back so the visitor can try again later
    await sb(env, `/rest/v1/resume_requests?id=eq.${row.id}`, { method: "DELETE" });
    return json({ ok: false, error: "Could not send the request right now. Please try again later." }, 500);
  }

  return json({ ok: true });
}

/* 2a) Owner opens the review link: show details + buttons (no action taken yet) */
async function showDecision({ request, env }) {
  if (!configured(env)) return page("Not set up", `<h1>Not set up yet</h1>`, 500);

  const url = new URL(request.url);
  const id = url.searchParams.get("id") || "";
  const exp = Number(url.searchParams.get("exp"));
  const sig = url.searchParams.get("sig") || "";

  if (!validUuid(id) || !Number.isFinite(exp) || !safeEqual(await hmacHex(env.APP_SECRET, `${id}|${exp}`), sig)) {
    return page("Link not valid", `<h1>This link is not valid</h1><p class="muted">Check the link in your email again.</p>`, 400);
  }
  if (Date.now() > exp) {
    return page("Link expired", `<h1>This review link has expired</h1><p class="muted">Ask the visitor to send a new request.</p>`, 410);
  }

  const res = await sb(env, `/rest/v1/resume_requests?select=name,email,reason,status&id=eq.${id}&limit=1`);
  const [row] = res.ok ? await res.json() : [];
  if (!row) return page("Not found", `<h1>Request not found</h1>`, 404);
  if (row.status !== "pending") {
    return page("Already handled", `<h1>This request was already ${esc(row.status)}</h1>`);
  }

  return page(
    "Review resume request",
    `<h1>Resume request</h1>
    <dl><dt>Name</dt><dd>${esc(row.name)}</dd><dt>Email</dt><dd>${esc(row.email)}</dd><dt>Reason</dt><dd>${esc(row.reason || "(not given)")}</dd></dl>
    <form method="post" action="/api/resume/decide">
      <input type="hidden" name="id" value="${esc(id)}">
      <input type="hidden" name="exp" value="${esc(String(exp))}">
      <input type="hidden" name="sig" value="${esc(sig)}">
      <div class="btns">
        <button type="submit" name="decision" value="approve">Approve and send link</button>
        <button type="submit" name="decision" value="deny" class="deny">Deny</button>
      </div>
    </form>`
  );
}

/* 2b) Owner submits the decision */
async function handleDecision({ request, env }) {
  if (!configured(env)) return page("Not set up", `<h1>Not set up yet</h1>`, 500);

  let form;
  try {
    form = await request.formData();
  } catch {
    return page("Invalid request", `<h1>Invalid request</h1>`, 400);
  }

  const id = String(form.get("id") || "");
  const exp = Number(form.get("exp"));
  const sig = String(form.get("sig") || "");
  const decision = String(form.get("decision") || "");

  if (!validUuid(id) || !Number.isFinite(exp) || !safeEqual(await hmacHex(env.APP_SECRET, `${id}|${exp}`), sig)) {
    return page("Link not valid", `<h1>This link is not valid</h1>`, 400);
  }
  if (Date.now() > exp) return page("Link expired", `<h1>This review link has expired</h1>`, 410);
  if (decision !== "approve" && decision !== "deny") return page("Invalid request", `<h1>Invalid request</h1>`, 400);

  const approve = decision === "approve";
  const patch = { status: approve ? "approved" : "denied", decided_at: new Date().toISOString() };
  let token = null;

  if (approve) {
    token = randomToken();
    patch.access_token_hash = await sha256Hex(token); // only the hash is stored
    patch.access_expires_at = new Date(Date.now() + ACCESS_WINDOW_MS).toISOString();
    patch.downloads = 0;
    patch.max_downloads = MAX_DOWNLOADS;
  }

  // Only changes a request that is still pending, so a decision can be made once
  const upd = await sb(env, `/rest/v1/resume_requests?id=eq.${id}&status=eq.pending&select=name,email`, {
    method: "PATCH",
    headers: { Prefer: "return=representation" },
    body: JSON.stringify(patch),
  });
  const rows = upd.ok ? await upd.json() : [];
  if (!rows.length) return page("Already handled", `<h1>This request was already handled</h1>`);

  const { name, email } = rows[0];

  if (approve) {
    const link = `${siteBase(env)}/api/resume/download?t=${token}`;
    await sendEmail(
      env,
      email,
      "Your resume download link",
      `<div style="font-family:system-ui,sans-serif;font-size:15px;line-height:1.6;color:#0f1a2e">
        <p>Hi ${esc(name)},</p>
        <p>Thanks for your interest. Here is the resume:</p>
        <p><a href="${esc(link)}" style="display:inline-block;background:#2456d6;color:#fff;padding:12px 22px;border-radius:999px;text-decoration:none;font-weight:700">Download resume (PDF)</a></p>
        <p style="color:#4f5b72;font-size:13px">This link expires in 72 hours and works up to ${MAX_DOWNLOADS} times. Please do not forward it.</p>
      </div>`
    );
    return page("Approved", `<h1>Approved</h1><p class="muted">${esc(name)} got a secure download link by email.</p>`);
  }

  await sendEmail(
    env,
    email,
    "About your resume request",
    `<div style="font-family:system-ui,sans-serif;font-size:15px;line-height:1.6;color:#0f1a2e">
      <p>Hi ${esc(name)},</p>
      <p>Thanks for reaching out. I am not able to share the resume with you right now. If you would like to talk about work, you can reply through the contact form on the portfolio.</p>
    </div>`
  );
  return page("Denied", `<h1>Denied</h1><p class="muted">${esc(name)} was told the request was not approved.</p>`);
}

/* 3) Visitor opens the download link */
async function handleDownload({ request, env }) {
  if (!configured(env)) return page("Not set up", `<h1>Not available</h1>`, 500);

  const t = new URL(request.url).searchParams.get("t") || "";
  if (!/^[A-Za-z0-9_-]{32,100}$/.test(t)) return page("Link not valid", `<h1>This link is not valid</h1>`, 400);

  const hash = await sha256Hex(t);
  const res = await sb(
    env,
    `/rest/v1/resume_requests?select=id,status,downloads,max_downloads,access_expires_at&access_token_hash=eq.${hash}&limit=1`
  );
  const [row] = res.ok ? await res.json() : [];

  const expired =
    !row ||
    row.status !== "approved" ||
    new Date(row.access_expires_at).getTime() < Date.now() ||
    row.downloads >= row.max_downloads;

  if (expired) {
    return page(
      "Link expired",
      `<h1>This download link has expired</h1><p class="muted">Links work for 72 hours and up to ${MAX_DOWNLOADS} downloads. Send a new request on the portfolio if you still need the resume.</p>`,
      403
    );
  }

  // Count the download only if the counter is still what we read (guards against double-clicks)
  const inc = await sb(env, `/rest/v1/resume_requests?id=eq.${row.id}&downloads=eq.${row.downloads}&select=id`, {
    method: "PATCH",
    headers: { Prefer: "return=representation" },
    body: JSON.stringify({ downloads: row.downloads + 1 }),
  });
  const incRows = inc.ok ? await inc.json() : [];
  if (!incRows.length) return page("Please try again", `<h1>Please try the link again</h1>`, 409);

  const file = await sb(env, `/storage/v1/object/${RESUME_OBJECT}`);
  if (!file.ok) return page("Not available", `<h1>The resume is not available right now</h1>`, 500);

  return new Response(file.body, {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": 'attachment; filename="Resume.pdf"',
      "Cache-Control": "private, no-store",
      "X-Robots-Tag": "noindex",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

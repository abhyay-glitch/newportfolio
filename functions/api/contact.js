// Route: POST /api/contact
// Requires env vars: SUPABASE_URL, SUPABASE_SERVICE_KEY, TURNSTILE_SECRET

const json = (data, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
  });

const clean = (v, max) => String(v ?? "").trim().slice(0, max);
const validEmail = (s) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s);

export async function onRequestPost({ request, env }) {
  try {
    if (!env.SUPABASE_URL || !env.SUPABASE_SERVICE_KEY || !env.TURNSTILE_SECRET) {
      return json({ ok: false, error: "The form is not set up yet. Please try again later." }, 500);
    }

    let form;
    try {
      form = await request.formData();
    } catch {
      return json({ ok: false, error: "Invalid request." }, 400);
    }

    // Honeypot: pretend it worked so bots move on
    if (form.get("website")) return json({ ok: true });

    const name = clean(form.get("name"), 100);
    const email = clean(form.get("email"), 200);
    const message = clean(form.get("message"), 3000);

    if (!name || !message || !validEmail(email)) {
      return json({ ok: false, error: "Please fill in all fields correctly." }, 400);
    }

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

    if (!ts.success) {
      console.log("contact: turnstile failed", JSON.stringify(ts["error-codes"] || ts));
      return json({ ok: false, error: "Verification failed. Please refresh the page and try again." }, 400);
    }

    const res = await fetch(`${env.SUPABASE_URL}/rest/v1/messages`, {
      method: "POST",
      headers: {
        apikey: env.SUPABASE_SERVICE_KEY,
        Authorization: `Bearer ${env.SUPABASE_SERVICE_KEY}`,
        "Content-Type": "application/json",
        Prefer: "return=minimal",
      },
      body: JSON.stringify({ name, email, message }),
    });

    if (!res.ok) {
      console.log("contact: supabase insert failed", res.status, await res.text());
      return json({ ok: false, error: "Could not send. Please try again." }, 500);
    }
    return json({ ok: true });
  } catch {
    return json({ ok: false, error: "Something went wrong. Please try again." }, 500);
  }
}

export const onRequest = () => json({ ok: false, error: "Method not allowed." }, 405);

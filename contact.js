const json = (data, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { "Content-Type": "application/json" } });

export async function onRequestPost({ request, env }) {
  try {
    if (!env.SUPABASE_URL || !env.SUPABASE_SERVICE_KEY || !env.TURNSTILE_SECRET) {
      return json({ ok: false, error: "The form is not set up yet. Please try again later." }, 500);
    }

    let form;
    try { form = await request.formData(); } catch { return json({ ok: false, error: "Invalid request." }, 400); }

    // Honeypot: silently accept so bots think it worked
    if (form.get("website")) return json({ ok: true });

    const name = String(form.get("name") || "").trim().slice(0, 100);
    const email = String(form.get("email") || "").trim().slice(0, 200);
    const message = String(form.get("message") || "").trim().slice(0, 3000);

    if (!name || !message || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return json({ ok: false, error: "Please fill in all fields correctly." }, 400);
    }

    // Verify Turnstile on the server
    const ts = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      body: new URLSearchParams({
        secret: env.TURNSTILE_SECRET,
        response: String(form.get("cf-turnstile-response") || ""),
        remoteip: request.headers.get("CF-Connecting-IP") || "",
      }),
    }).then((r) => r.json()).catch(() => ({ success: false }));

    if (!ts.success) return json({ ok: false, error: "Verification failed. Please try again." }, 400);

    // Save to Supabase with the service key (server-side only)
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

    if (!res.ok) return json({ ok: false, error: "Could not send. Please try again." }, 500);
    return json({ ok: true });
  } catch {
    return json({ ok: false, error: "Something went wrong. Please try again." }, 500);
  }
}

// Any other method (e.g. opening the URL in a browser)
export const onRequest = () => json({ ok: false, error: "Method not allowed." }, 405);

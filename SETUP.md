# Setup checklist

1. Edit portfolio-site/index.html and replace:
   - Your Name / YN  (sidebar, resume header, og:title)
   - your@email.com
   - YOURDOMAIN  (og:image)
   - YOUR_SITE_KEY  (Turnstile site key)
   Also edit favicon.svg and og.png if you change your initials.
2. Supabase: run supabase-schema.sql in the SQL Editor.
3. Turnstile: create a widget in Cloudflare, copy site key + secret key.
4. GitHub: push the CONTENTS of portfolio-site/ to the repo root
   (index.html, _headers, favicon.svg, og.png, functions/). Do not upload
   supabase-schema.sql or this file. Turn on 2FA.
5. Cloudflare Pages: connect the repo, no build command, output dir blank or "/".
6. Pages -> Settings -> Variables and Secrets (encrypted):
   SUPABASE_URL, SUPABASE_SERVICE_KEY, TURNSTILE_SECRET
7. Redeploy, send a test message, check Supabase -> Table Editor -> messages.

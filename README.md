# MakeItQR

For photo edits, enter a prompt such as “Remove the background”. Generate with AI sends the full frame, resized to a maximum of 1024 pixels, with your edit instructions.

Create codes for websites, text, email, Wi-Fi, vCard contacts, phone calls, SMS, WhatsApp, locations, calendar events, Google reviews and social profiles. Static generation and export run on the device. Only optional AI generation requires a server and API key.

Use an international number for WhatsApp. Event times follow the scanning device's local clock. Reviews needs a Google review link. Social accepts a profile URL or a username. For company pages, use the full URL.

## Use offline

Open QR-Studio.html after building. Type a value to replace the sample, choose colours and an optional PNG, WebP or JPEG logo, then download a PNG or SVG. In Designer, choose Plain to upload a logo and apply its palette. Frame labels and individual corner styles also work with motifs. Test the result with a phone before printing, especially when adding a logo. Anyone with a Wi-Fi QR code can read the password it contains.

## Illustrated frames

In Designer, open Illustrated frame and choose a theme. Christmas, Animals, Cars, Sport, Nature, Space, Food and Party each have ten original vector illustrations. Changing the theme previews its first frame. Select a thumbnail or choose No frame to keep just the QR. Inside the QR controls the pattern independently. Pick Plain for a logo. All frames work offline and export to PNG or SVG with transparency around the illustration.

## AI QR

Enter the destination in the content field and describe the design and QR location in the prompt. The app renders the encoded content locally on the illustration. An existing QR image keeps its original destination. Changing the link, selecting a supported QR style and exporting do not call the image API.

Designer and AI QR share the current preview. Switching tabs preserves the frame and QR style. Editing a pattern or colour in Designer applies the Designer QR inside the same frame. Choosing another illustration or No frame replaces the AI frame. For photo designs, open Adjust QR to compare the four rendering methods locally. AI history saves successful generated artwork in IndexedDB for this browser and origin. Restoring an image uses the current QR content. The content field and original reference file are not saved in history. Select a thumbnail below Preview to reuse the artwork. The active thumbnail keeps the current position and scale when tapped again. Use the × on a thumbnail to delete its history entry. Clearing site data removes local history. When storage is unavailable, keep the tab open and download a copy.

## Development

Use Node.js 22.12+ or Node.js 24.

- `npm ci` installs locked dependencies.
- `npm run dev` runs Vite locally.
- `npm test` runs the Node tests.
- `npm run build` creates the hosted site in `dist/` and a standalone `QR-Studio.html` in the project root.
- `npm run preview` serves the production build locally.

Netlify settings are in netlify.toml. The build outputs are ignored by Git.

For a combined brief, use a separate sentence such as “A fox holding a sign. Style the QR with a purple butterfly.” Recognised QR motifs and colours are applied locally in the style selector. Unsupported motifs may require a separate artwork generation.

## AI QR and local photos

AI QR accepts up to 320 UTF-8 bytes of QR content. Choose a JPG or PNG up to 8 MB to make a photo QR instantly, offline. The browser centre-crops the image, combines it with a high error correction symbol and checks the encoded data against the pixel centres before offering a PNG. During PNG export, jsQR checks the composition at 896 px and again at 512 px with slight blur. If necessary the app tries a bolder rendering locally and only uses it if the scan score improves. Check scan means that at least one test failed. Test the final print with a phone.

On Windows, run Start-QR-AI.cmd after building. Paste your OpenAI API key at the masked prompt. The launcher uses it for this session only. Leave the console open while using the local server. Closing it stops the server.

Alternatively, set OPENAI_API_KEY in the server environment, run `npm run studio` and open http://127.0.0.1:4178/#art. Node 24 is recommended. The Vite development server alone does not run the image endpoint.

Generate with AI makes one billable Images API request for the prompt and optional resized reference photo. The QR payload is not included. Colour, Bold and Mono reuse the same artwork without new requests. QR_IMAGE_MODEL optionally overrides the default gpt-image-2.5-flare model.

## Hosted AI credits

Classic, Designer, photo tools and exports stay free. Hosted generation uses one credit for each successful image response. The single Stripe Checkout pack adds 20 non-expiring credits for £1.99. The loopback launcher remains for the owner and uses a personal API key.

1. Import the GitHub branch test/ai-credits into a separate Netlify test site. Use npm run build, publish dist, and keep the default netlify/functions directory. Copy the site's HTTPS origin.
2. In a separate Supabase test project run [credits.sql](supabase/credits.sql) in the SQL editor. Enable email sign-in. Put {{ .Token }} in both the Magic Link and Confirm sign up templates. Test with a project team email or configure SMTP. Google is optional. To enable it configure the Google provider, allow https://YOUR-DOMAIN/?login=return#art and set QR_GOOGLE_LOGIN=true.
3. In the Stripe sandbox register https://YOUR-DOMAIN/.netlify/functions/stripe-webhook for checkout.session.completed. No separate product is needed. Add these six values in the test site's Netlify environment with Functions access and redeploy.

   | Variable | Value |
   | --- | --- |
   | QR_SITE_URL | HTTPS site origin without a trailing slash |
   | SUPABASE_URL | Project URL |
   | SUPABASE_PUBLISHABLE_KEY | Public key starting with sb_publishable_ |
   | SUPABASE_SECRET_KEY | Server-only Supabase secret |
   | STRIPE_SECRET_KEY | Sandbox secret starting with sk_test_ |
   | STRIPE_WEBHOOK_SECRET | Signing secret for that sandbox endpoint |

4. Open /#credits and sign in by email. Test cancellation first, then pay using the Stripe test card 4242 4242 4242 4242, a future expiry and three test CVC digits. Expect 20 test credits. In AI QR enter a URL and a frame prompt and generate. Expect a sample marked TEST and 19 credits. No OpenAI key is used in sandbox mode. Never enter a real card. If the balance stays unchanged check the Stripe delivery status before retrying.
5. Checkout and Google open separately. The original tab retains the draft in memory until closed or reloaded. Only signed paid checkout events grant credits. Failed server generations release the hold. An interrupted worker's pending hold expires on the next wallet operation after five minutes. Lost delivery after a successful server response, refunds and disputes need manual reconciliation. Monitor spend and configure provider limits before launch. Live checkout requires a separate production setup with QR_LIVE_PAYMENTS=true, live Stripe credentials, OPENAI_API_KEY, and a verified host timeout. Keep those disabled on the test site.


## Designer

Choose a shape, corner markers, frame and solid or gradient fill. Automatic uses the encoder's preferred mask. Next pattern cycles through eight valid QR masks without changing the encoded content. Both PNG and SVG work offline. Designer uses byte encoding and high error correction. Try the final printed code on a phone, especially with a logo or unusual colours.

### Picture patterns

![Heart, paw and star QR patterns](QR-patterns.png)

Choose Designer and pick one of eleven motifs. Drag the preview or use arrow keys to move the motif. Scale changes its size and Centre restores its position. Each example encodes https://example.com/ using the same bit layout. The pattern changes the coverage of each cell while preserving its centre. Choose Plain to restore the module shapes and logo controls.

### AI QR dot shaping

Clear photo fills the QR square by default. Drag to change the crop, or select Fit entire photo to keep all edges visible at 100%. Dot size sets the diameter as a percentage of the grid spacing. Clear photo uses high error correction. Bold switches to larger square modules for easier scanning. Photo + corner QR keeps the main image clear and places a separate QR in your chosen corner. The pixel test reads an aligned image. Supported browsers also try a native barcode scan. Check with a phone before printing.

Choose AI QR and Shape the QR dots. Upload a graphic offline. Drag and scale it in the preview. Generate with AI uses a prompt and optional reference to request a high-contrast subject. The browser compares eight QR masks against the image and renders the subject through cell colours and dot sizes. Adjust detail, density, inversion and style without generating again. The QR grid remains square. Prefer bold designs with a clean background and verify on a phone.

![Designer motifs](Designer-patterns.png)
## Dynamic website codes

### Per-account write limits

After the validation migration, deploy the client with PT429 handling first. Test
supabase/dynamic-limits.sql once in an isolated Supabase project before production.
Verify that 11 simultaneous creates from one fresh account allow 10 and reject one,
that the Data API returns HTTP 429 with code PT429 and retry seconds in details,
and that active and suspended scans still behave correctly. The local PGlite suite
tests batch writes and rollback, but does not model concurrent database sessions.

The trigger counts successful dynamic inserts (10/60s and 100/24h) and actual
destination changes (15/60s and 200/24h) separately. It checks rolling windows
per owner and counts each row. Failed batches roll back together. No backfill.
Deletes do not refund writes. Static saves, scans and moderation do not consume
these limits. Failed requests, multiple accounts and API traffic volume need
separate controls. A limiter error stops the write. Scans do not query counters.
Timestamps older than 24h are discarded on the next successful write for that
operation. Inactive rows persist until account deletion or administrative cleanup.

Only a database administrator should adjust overrides after checking the owner ID
and expected workload. Keep qr_limits outside exposed schemas. Example for a
reviewed single account using a UUID parameter, with edit limits left unchanged:

```sql
insert into qr_limits.overrides(owner_id,create_minute,create_day)
values ($1,30,500) on conflict (owner_id) do update
set create_minute=excluded.create_minute, create_day=excluded.create_day;
```

Delete the corresponding override to return to defaults. History still counts.
For emergency rollback disable only the limit_dynamic_writes trigger on
public.qr_projects. This pauses enforcement and accounting. Keep validation,
ownership and moderation enabled. Recheck scans and writes before re-enabling.

### Initial setup

For installations with moderation enabled, apply supabase/validate-destination.sql once after
supabase/moderation.sql. It checks new destinations, edits and restorations without rewriting
existing rows. Test on a separate database first. Keep scan-time validation enabled for legacy
rows. A rejected destination needs a valid replacement before restoration. To roll back only
this migration, drop trigger validate_qr_destination on public.qr_projects, then drop function
public.validate_qr_destination(). This removes the additional database checks.

1. With the existing projects schema installed, run `supabase/dynamic.sql` once in the project's Supabase SQL editor. This additive migration leaves static rows unchanged. Do not rerun projects.sql. Check that anon cannot select qr_projects and only the intended anonymous lookup returns a destination.
2. Set `QR_DYNAMIC_LINKS=true` for Netlify Functions in the intended deploy context and deploy the matching build. The existing Supabase URL and publishable key are sufficient. The flag controls management UI. Leave the scan function and schema in place to keep printed codes working even when hiding that UI.
3. On makeitqr.com, sign in, open My QR Codes, select Dynamic link, create a sample with a public HTTPS URL and choose Edit to download. Scan the same print before and after Change destination. Verify the production domain serves /r/:code before distributing codes. Preview builds also encode makeitqr.com. Check a different account cannot edit it and deleting the sample returns 404.

Dynamic codes expose their destination to anyone who knows the scan link. Each scan uses one Netlify function invocation and a Supabase lookup. Monitor usage and abuse reports. For an abusive link, an operator can block resolution by filtering its ID in resolve_dynamic_qr. There is no automated reputation screening. Avoid logging destinations or request bodies. Do not roll back the scan function after distributing codes.

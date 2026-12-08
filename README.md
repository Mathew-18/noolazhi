# NOOLAZHI · நூலாழி

A saree boutique website with a static GitHub Pages storefront and a separately deployable AI styling concierge. The ZIP includes the built site, editable source, original brand artwork and editorial images.

## Publish the website

1. Extract the ZIP. Upload the extracted repository contents to your GitHub repository. Place index.html beside the docs folder at the top level of the repository.
2. In **Settings → Pages**, choose **Deploy from a branch**, select your branch and choose **/(root)** (the **/docs** option also works). Save and open the published Pages URL when deployment finishes.
3. To preview locally, run `python -m http.server 8000 --directory docs` in the repository root and visit `http://localhost:8000`.

The prebuilt pages can be published immediately. Configure the two business integrations below for a full launch.

## Activate WhatsApp ordering

Set `whatsappNumber` in `docs/config.js` to the official business number, using country code and digits only. The header then opens WhatsApp directly. Each catalogue enquiry includes the look name and asks for current photos, pricing and availability. The buyer and boutique confirm the order in WhatsApp. With the number blank, the contact page directs buyers to the supplied Instagram profile.

## Activate the AI concierge

The included Worker calls the OpenAI API and keeps the API key on the server. You need a Cloudflare account, Node.js with npm and an OpenAI API key with billing and access to the configured chat model.

1. In `concierge/wrangler.json`, set `ALLOWED_ORIGIN` to the exact origin of the published site, such as `https://your-account.github.io`. Omit the repository path and trailing slash. Set a unique Worker name if needed and choose an unused rate-limit namespace ID in your account.
2. From `concierge/`, run `npx wrangler@4 login` followed by `npx wrangler@4 deploy`.
3. Run `npx wrangler@4 secret put OPENAI_API_KEY` and paste your key at the hidden prompt. Only public values belong in the repository.
4. In `docs/config.js`, set `chatEndpoint` to the deployed HTTPS Worker URL followed by `/chat`. Commit the configuration and allow Pages to redeploy.
5. Open the concierge on the published site and ask about draping. Confirm a reply with your own account. Monitor usage in the provider dashboard. The Worker limits requests per client IP at each edge location.

The blank endpoint displays the boutique contact option. Visitor chat history lives in browser memory for the current page. On submission, the Worker sends the current question and up to four earlier turns to OpenAI. The application has no chat database.

## Content and branding

- Adjust the announcement in `docs/config.js`. An empty string hides the bar.
- Edit copy and page templates in `build.py` and styles in `docs/assets/style.css`. Run `python build.py` from the repository root after changing templates or catalogue data. Commit the updated HTML and search index.
- Catalogue entries live in `data/catalogue.json`. The supplied records have `sample: true` and `newArrival: false`. For a confirmed product, provide accurate content and original product photography in both image sizes, then set the flags. The arrivals section requires both confirmed inventory and an explicit new-arrival designation. Update the concierge’s description of the collection when you change it.
- Set the environment variable `SITE_URL` to the full public base URL, including the repository path, before running the generator to add canonical links and a sitemap.
- The original square PNG contains a near-circular maroon seal above the English name, descriptor and italic tagline. The site uses a proportional, reduced-size copy. Maroon sampled from the seal is `#5B0C0F`, with multiple gold tones across the emblem. Ivory is a complementary site colour.
- Editorial photography and art direction are listed in `IMAGERY.md`. Filenames ending in `-sm.webp` serve smaller screens.

## Verification

Run `node --test tests/worker.test.mjs` with Node 22 or newer. Tests exercise origin handling, request validation, rate limiting, missing credentials and provider success/failure with a simulated provider. Live billing, WhatsApp delivery and the deployed provider connection require the business settings above.

[Cloudflare rate-limit binding](https://developers.cloudflare.com/workers/runtime-apis/bindings/rate-limit/) · [OpenAI Chat API](https://platform.openai.com/docs/api-reference/chat/create)


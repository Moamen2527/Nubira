# NUBIRA Cloudflare AI Worker

## What it does
- `POST /api/generate-product`: creates one unique product photo with Cloudflare Workers AI FLUX.1 schnell and stores it in R2. Existing photos are skipped.
- `GET /catalog/nubira-001.jpg`: serves saved catalog images.
- `POST /api/tryon`: securely proxies virtual try-on to Texel.Moda's RapidAPI endpoint.

## Setup (free-tier first)
1. Create a free Cloudflare account and install Node.js + Wrangler (`npm i -g wrangler`).
2. From this folder run `wrangler login`.
3. Create the R2 bucket: `wrangler r2 bucket create nubira-product-images`. R2 storage has its own free allowance/limits; check the dashboard before heavy use.
4. Set secrets: `wrangler secret put NUBIRA_ADMIN_TOKEN` (make a long random token), then `wrangler secret put RAPIDAPI_KEY` (your RapidAPI key).
5. Deploy: `wrangler deploy`.
6. In `nubira/js/config.js`, set `imageEndpoint` to `https://YOUR-WORKER.workers.dev/api/generate-product`, `generatedImageBaseUrl` to `https://YOUR-WORKER.workers.dev/catalog`, and `tryOnEndpoint` to `https://YOUR-WORKER.workers.dev/api/tryon`.
7. Open `image-studio.html`, paste the admin token, and start generation. The tool skips images already generated; rerun it after daily quota resets to finish the remaining products.

## Free quota reality
- Cloudflare Workers AI currently includes 10,000 free Neurons/day. FLUX.1 schnell is about 57.6 Neurons for a 1024×1024 image at four steps, so 150 images are approximately 8,640 Neurons by this estimate. Actual consumption can vary with image size/model pricing changes. This is a daily quota, not a promise of unlimited free service.
- Texel.Moda's Try-On Diffusion lists a free BASIC tier of 100 API requests/month through RapidAPI. Quota and availability can change; confirm the plan in your RapidAPI dashboard before production.
- Keep `RAPIDAPI_KEY` and `NUBIRA_ADMIN_TOKEN` only as Worker secrets. Never put them in `js/config.js` or browser code.

## Product image flow
The generated photos are individual images stored by product ID in R2. Once all 150 are generated, the storefront automatically prefers the unique generated image URL when `generatedImageBaseUrl` is configured. Until then, it falls back to the bundled local photo.

# Deploy Victoria Worker

This Worker is deployed separately from the Cloudflare Pages dashboard.

1. Deploy `worker/src/index.js` using `worker/wrangler.jsonc` to the existing `affiliate-ai-backend` Worker.
2. Ensure the Workers AI binding is named `AI`.
3. Set Worker secret `VICTORIA_API_TOKEN`. Use a strong random secret and store the same value as a Cloudflare Pages secret; never add it to Git.
4. Keep the existing Worker hostname used by Pages Functions. Do not change the Worker URL unless you also change `functions/_lib/worker-proxy.js`.
5. Verify GET `/` returns readiness status (without exposing secret values).
6. Verify POST `/api/ai`, `/voice`, and `/video` through the Pages Preview origin after setting the Pages secret.

## Safety

Do not deploy this Worker to a new hostname without updating the Pages proxy. Do not replace the existing live Worker until the backup/source and required bindings/secrets are confirmed. Video generation uses third-party Workers AI and is billable.

# Phase 18 — Secure menu image uploads

## Implemented in source
- Added a server-side signed-upload endpoint at `POST /api/menu/upload-signature`.
- Endpoint requires the existing `menu:write` permission and signs a restaurant-specific Cloudinary folder.
- Menu form supports JPG, PNG and WebP uploads up to 5 MB.
- Images upload directly to Cloudinary using a short-lived signature; the API secret is never sent to the browser.
- Existing menu items can have their photo replaced.
- Menu item update API now supports HTTPS `imageUrl` updates while preserving availability updates.
- Existing pasted HTTPS image URL workflow remains available.

## Configuration
Add these server environment variables:
- `CLOUDINARY_CLOUD_NAME`
- `CLOUDINARY_API_KEY`
- `CLOUDINARY_API_SECRET`

Get them from the Cloudinary console. Never expose `CLOUDINARY_API_SECRET` in a `NEXT_PUBLIC_` variable or browser code.

## Upload limits and behavior
- Accepted types: JPEG, PNG, WebP.
- Maximum file size: 5 MB.
- Cloudinary folder is scoped by restaurant ID.
- Upload credentials are generated only for users with `menu:write`.
- If Cloudinary is not configured, the upload endpoint returns 503 and URL-based image entry remains available.

## Still outstanding
- Third-party delivery provider integrations (Swiggy/Zomato/other providers need separate credentials, contracts and sandbox access).
- Automatic route/traffic-based ETA.
- Statutory payroll calculations and bank payouts.
- Advanced analytics/forecasting.
- This project does not claim a live third-party delivery integration.

## Verification status
Source changes only. Prisma validation, TypeScript check, unit/e2e tests, browser upload test and a real Cloudinary upload have NOT been run here. Configure test credentials and verify before production use.

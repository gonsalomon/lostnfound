# Design

## Context

The repository currently contains only OpenSpec configuration and no application code, backend, or existing capability specs. The product behavior is defined in `specs/lost-found-reports/spec.md`; this design selects a minimal browser client and Supabase-backed persistence without introducing a custom API server.

## Goals / Non-Goals

**Goals:**
- Keep map interaction, authentication, report data, and optional photo storage within a React client and Supabase.
- Enforce signed-in access in Supabase policies rather than relying on client-side route guards alone.
- Make the map style source configurable for deployment.

**Non-Goals:**
- Add a separately hosted backend service.
- Add report editing/deletion, messaging, moderation workflows, or location search.
- Guarantee a specific basemap provider or tile service.

## Decisions

### React client with MapLibre through react-map-gl

Use a Vite React application and `react-map-gl` configured for its MapLibre GL JS integration. The app owns the active report mode and selected map coordinate; selecting a point opens a form popup, and lost mode also renders an adjustable-radius circle. A configured map style URL supplies the basemap and can be changed without rebuilding map interaction logic.

This keeps the requested mapping stack and avoids coupling app behavior to a proprietary map SDK. A direct MapLibre-only UI would add custom React integration code; a hosted proprietary SDK would not meet the requested stack. The map style URL and any provider-specific token are deployment configuration, not checked-in secrets.

### Supabase is the application backend

Use the Supabase JavaScript client for Auth, Postgres, and Storage; do not add a custom API server. Provide email/password registration and sign-in for the initial auth flow. Keep only the Supabase project URL and publishable/anon key in client configuration. The service-role key must never be shipped to the browser.

### Report storage uses simple coordinates and an optional radius

Store report type, title, description, creator ID, latitude, longitude, optional `radius_m`, optional photo storage path, and timestamps in a reports table. Use numeric latitude/longitude columns because the required behavior is point display rather than spatial search; a spatial extension can be introduced later if requirements add proximity queries. A lost report requires a positive radius in meters; a found report has no radius. Validate required fields and coordinate/radius ranges in the client and enforce data integrity in the database where practical.

### Supabase policies protect report and photo access

Require an authenticated session for reading and inserting reports, matching the initial signed-in-only app scope. Restrict inserts to the current authenticated user by setting/checking the creator ID against `auth.uid()`. Store photos in a dedicated private bucket and allow authenticated users to read them so signed-in users can view report photos; constrain uploads to the authenticated user's own object path. The client uses short-lived signed URLs or authenticated object access to render private photos.

This is safer than a public bucket or a client-side-only sign-in gate. No update/delete policies are added because editing and deletion are outside this change.

### Photo upload and report insert are an ordered client workflow

When a photo is attached, upload it first, then insert the report referencing its storage path. If upload fails, do not insert the report. If the report insert fails after upload, attempt to remove the newly uploaded object and show an actionable error while keeping form values. A report without a photo inserts directly. This avoids claiming success when one half of a submission failed; a later server-side workflow is unnecessary for this MVP.

### Shared map access is authenticated, with no report ownership filter

All signed-in users can browse all reports and photos. The initial spec gates map access on authentication and does not define per-user visibility; this supports the map's purpose of connecting people who lost and found items. Creator IDs are retained for ownership and future moderation, but the client does not expose them as public profile information.

## Risks / Trade-offs

- [Supabase credentials may be misconfigured or absent] → Validate required public environment variables at startup and show a clear setup error; never substitute a privileged key.
- [A client-side upload and database insert cannot be fully atomic] → Upload before insert, clean up a newly uploaded object after insert failure, and preserve the form for retry.
- [Public map tiles may require attribution, rate limits, or provider credentials] → Configure the style URL and any public token per deployment, and preserve provider-required attribution.
- [Authenticated users can submit unsuitable content or large images] → Enforce allowed image types and size limits in the UI and storage policy; moderation remains out of scope.

## Migration Plan

1. Add the reports table, constraints, indexes, and row-level security policies through a versioned Supabase SQL migration.
2. Create the private photo bucket and its authenticated read and owner-scoped upload policies.
3. Configure Supabase and map-style environment variables for local development and deployment.
4. Deploy the frontend after the Supabase schema and policies are applied.

Rollback consists of reverting the frontend deployment. Since this is a new application with no existing reports to preserve, database objects can be removed only when intentionally discarding submitted data; otherwise leave the additive schema and bucket in place.

# Lost & Found Map

[Web is already online](https://lostnfound-iota.vercel.app/)

## Local setup

1. Create a Supabase project and copy its project URL and publishable key.
2. Copy `.env.example` to `.env.local` and set `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`, and `VITE_MAP_STYLE_URL`.
3. From this directory, run `npm install` and `npm run dev`.

The app validates these values at startup and displays the missing or invalid settings. Vite embeds `VITE_*` values in browser code, so only public configuration belongs here; never put a Supabase service-role key in this file.

The example uses OpenFreeMap's Liberty style, which includes street and place labels. The map shows its street basemap centered on Tandil at a neighborhood-friendly zoom; selecting another city recenters at the same zoom. You can zoom and pan freely. The default style requires an internet connection and displays OpenFreeMap/OpenStreetMap attribution; follow the selected tile provider's requirements if you change it.

The map opens centered on Tandil, Argentina. Signed-in users can search for another city in the map's "Go to a city" control; choosing a result recenters the map, but panning is not restricted to that city. City searches use the public Photon geocoding API and require an internet connection.

## Checks

- `npm run build` creates the production bundle.
- `npm run lint` runs Oxlint.
- `npm test` runs validation, authentication, report, and database migration tests.
- `npm run test:db` applies the SQL migrations to an embedded PostgreSQL test database and checks report constraints and access policies.

Apply the SQL files in the repository's `supabase/migrations` directory to your Supabase project before using the app.
The photo migration creates a private `report-photos` bucket that allows JPEG, PNG, and WebP files up to 5 MiB. Signed-in users can read report photos; uploads and cleanup deletes are restricted to a folder named for the signed-in user's ID.

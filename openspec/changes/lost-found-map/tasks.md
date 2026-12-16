# Tasks

## 1. Application foundation

- [x] 1.1 Scaffold the React/Vite application and development scripts; verify dependency installation and a production build succeed.
- [x] 1.2 Add validated configuration for Supabase URL, publishable key, and MapLibre style URL; document local setup and verify missing values produce a clear startup/configuration error.

## 2. Supabase persistence and authentication

- [x] 2.1 Add a versioned database migration for reports, field constraints, indexes, and authenticated read/creator-scoped insert policies; verify the migration applies and rejects invalid report data.
- [x] 2.2 Configure the private photo bucket and authenticated read/owner-scoped upload policies with image type and size restrictions; verify allowed and denied storage operations.
- [x] 2.3 Implement Supabase Auth registration, sign-in, session restoration, and sign-out; verify signed-out users cannot access the report map and valid sessions can.

## 3. Interactive report map

- [x] 3.1 Integrate `react-map-gl` with MapLibre and the configured style URL, including map attribution and loading/error states; verify the map renders in the app.
- [x] 3.2 Load persisted reports for signed-in users and render distinct lost/found markers plus lost-report radius circles and report-detail popups; verify coordinates, radius, and report details are displayed correctly.
- [x] 3.3 Add lost/found mode selection and map-point selection that opens the corresponding report form popup; verify lost mode displays an adjustable circle and found mode uses a point marker only.

## 4. Report submission

- [x] 4.1 Implement report forms with required title and description, optional image selection, and positive adjustable lost-radius validation; verify invalid or missing values prevent submission with visible validation messages.
- [x] 4.2 Persist report data and optional photos through Supabase, including cleanup after a failed report insert and preserving form values on failures; verify successful submissions appear on the map and failures are retryable.

## 5. End-to-end verification

- [x] 5.1 Verify the complete signed-in flow for creating and browsing both lost and found reports, including a lost-radius circle and an optional photo, using the project's available automated test or local Supabase environment.
- [x] 5.2 Run the production build and all focused tests; verify the deployed configuration requires no privileged key in the browser bundle.

# Tasks

## 1. Database and Storage Authorization

- [x] 1.1 Add a versioned Supabase migration that defines an administrator check for `salomongonzalo8@gmail.com`, grants authenticated report deletion, and creates an administrator-only report delete policy.
- [x] 1.2 Add an administrator storage delete policy for the `report-photos` bucket while preserving existing owner-scoped deletion.
- [x] 1.3 Verify database tests reject report deletion by regular users and permit deletion by the designated administrator.

## 2. Administrator Detection and Deletion UI

- [x] 2.1 Add a Supabase RPC or client helper that securely reports whether the authenticated session is the designated administrator.
- [x] 2.2 Show a Spanish `Eliminar reporte` action and confirmation only in report popups when the current session is administrator.
- [x] 2.3 Delete the report through Supabase, remove it from local state after success, and remove the associated photo through Storage when present.
- [x] 2.4 Show accessible Spanish success, cancellation, and failure states for the deletion flow.

## 3. Verification

- [x] 3.1 Add focused tests for administrator detection and report/photo deletion behavior.
- [x] 3.2 Run database tests, the web test suite, lint, and the production build.
- [x] 3.3 Confirm no service-role key or privileged credential is added to Vite environment variables or browser code.

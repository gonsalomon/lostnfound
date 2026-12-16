# Design

## Context

The current application uses Supabase Auth, a `public.reports` table, and a private `report-photos` storage bucket. All authenticated users can read reports, while insert and upload operations are restricted to each user's identity. The reports table and photo bucket do not currently have delete policies for administrators.

## Goals / Non-Goals

**Goals**

- Restrict report and photo deletion to `salomongonzalo8@gmail.com`.
- Enforce authorization with Supabase RLS and Storage policies.
- Show a Spanish deletion action only to the authorized administrator.
- Keep the browser free of service-role credentials.

**Non-Goals**

- General role management or multiple administrator accounts.
- Editing reports.
- User-account moderation.
- Auditing deleted reports.

## Decisions

### Email-based administrator claim

The designated account will be identified by the authenticated Supabase JWT email. A database helper such as `public.is_admin()` will compare `auth.jwt()->>'email'` against `salomongonzalo8@gmail.com`. The React client can call that helper to determine whether to render the delete action.

The email check is authorization-sensitive, so it is backed by RLS and Storage policies. Hiding the button in the client is not treated as security. Email login also remains changeable by the administrator from Supabase, but the allowed address must then be updated in the database migration/helper.

### Database delete policy

Add a delete policy on `public.reports` that permits only `public.is_admin()`. Keep the existing authenticated read and creator-scoped insert policies.

Grant `delete` on `public.reports` to `authenticated`. The policy prevents deletion by non-administrators even if they call Supabase directly.

### Storage delete policy

Add an administrator storage delete policy for objects in `report-photos`. Existing owner-scoped deletion remains available, and the administrator policy permits deletion of photos belonging to any report.

The UI may delete the report and its photo as two operations. Delete the report first, then attempt to remove its photo. If the database deletion succeeds but storage cleanup fails, report the partial cleanup failure because the visible report is already removed. This order avoids losing the photo first while the report remains visible.

### UI deletion flow

The report popup receives an `isAdmin` value from the authenticated session and renders a Spanish "Eliminar reporte" button only for administrators.

Before deletion, ask for confirmation in Spanish. On success, remove the report from local state and close the popup. On database failure, keep the report visible and show an accessible Spanish error. On storage cleanup failure after successful database deletion, close or refresh the report list and explain that the entry was removed but the photo cleanup failed.

## Risks / Trade-offs

- **Email-based authorization can become stale**: the JWT must reflect the account's current email. The migration/helper and Supabase account email must remain synchronized.
- **Database and Storage deletions are not one transaction**: the UI must handle partial failures explicitly and refresh or remove state according to the successful operation.
- **The user can inspect the frontend**: no privileged key or secret is included; enforcement remains in RLS and Storage policies.
- **Supabase migrations cannot create a photo cleanup transaction**: perform report deletion first and storage cleanup second in the browser as an administrator request.

# Report Moderation Delta

## ADDED Requirements

### Requirement: Only the designated administrator can delete reports

The system SHALL expose report deletion only to the user whose authenticated account is designated as administrator and SHALL enforce deletion authorization in Supabase.

#### Scenario: Administrator opens a report

- **WHEN** `salomongonzalo8@gmail.com` signs in and opens a report
- **THEN** the system shows a delete action for that report

#### Scenario: Regular user opens a report

- **WHEN** a signed-in user who is not the designated administrator opens a report
- **THEN** the system does not show a delete action

#### Scenario: Non-administrator attempts a database deletion

- **WHEN** a non-administrator bypasses the browser interface and attempts to delete a report through Supabase
- **THEN** Supabase rejects the delete operation

### Requirement: Administrator can remove a report

The system SHALL require confirmation before deleting a report and SHALL remove both the report and, if present, its associated photo.

#### Scenario: Administrator confirms deletion

- **WHEN** the designated administrator confirms deletion of a report
- **THEN** the system deletes the report and removes its attached photo when one exists

#### Scenario: Administrator cancels deletion

- **WHEN** the administrator declines the deletion confirmation
- **THEN** the report remains visible and no database or storage deletion occurs

#### Scenario: Deletion fails

- **WHEN** the report or photo cannot be deleted
- **THEN** the system shows an actionable Spanish error and leaves the report visible when the database deletion fails

### Requirement: Administrator authorization survives deployment

Administrator authorization SHALL be enforced from the authenticated session and database policies rather than from a browser-only email check or a privileged key in the Vite bundle.

#### Scenario: The app is deployed to Vercel

- **WHEN** the frontend is deployed with public Supabase configuration
- **THEN** administrator identification is determined by the authenticated Supabase identity and deletion remains protected by row-level security and storage policies

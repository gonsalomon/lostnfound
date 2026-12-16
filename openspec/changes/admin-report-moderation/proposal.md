# Proposal

## Why

The public map currently has no moderation mechanism, so unsuitable or intentionally erroneous reports remain visible to every signed-in user. An authorized administrator needs a secure way to remove incorrect entries before they disrupt the service.

## What Changes

- Grant administrative access to `salomongonzalo8@gmail.com`.
- Add an administrator-only report deletion action in the report detail popup.
- Add database and storage authorization so deletion is enforced by Supabase, not only by the browser interface.
- Remove an attached photo when its report is deleted, when storage cleanup succeeds.
- Preserve the existing signed-in report browsing and creation behavior for non-administrators.

## Capabilities

### New Capabilities

- `report-moderation`: Administrator authorization and deletion of inappropriate or incorrect reports and their associated photos.

### Modified Capabilities

- None.

## Impact

- React UI: administrator detection, deletion confirmation, error/status handling, and report removal from the local map state.
- Supabase database: delete authorization for reports.
- Supabase Storage: administrator authorization to remove report photos.
- Tests: administrator detection, delete behavior, failed deletion handling, and role enforcement.

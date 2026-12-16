# Proposal

## Why

People who lose or find an item need a shared, location-based way to record what happened and help others identify the item. This change introduces a map-centered web app where reports include useful item details and can be found by their location.

## What Changes

- Add a React web app using MapLibre GL JS through `react-map-gl` to browse lost and found reports.
- Let signed-in users create a lost report at an estimated location, represented by a marker and an adjustable-radius circle, or a found report at a point marker.
- Collect a title, description, and optional photo for each report, and persist report data and photos with Supabase.
- Add Supabase Auth sign-in and account creation; assume map/report access is limited to signed-in users for this initial scope.

## Capabilities

### New Capabilities
- `lost-found-reports`: Create and browse geolocated lost/found item reports with optional photos.

### Modified Capabilities

## Impact

- New React frontend, map UI, report forms, and authentication flow.
- Supabase Auth, database schema and access policies, and Storage for optional report photos.
- Map style/tile source configuration required by MapLibre.

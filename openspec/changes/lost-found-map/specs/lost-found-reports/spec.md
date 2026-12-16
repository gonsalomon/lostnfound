# Spec Delta

## Purpose

This capability lets signed-in users publish and browse lost and found item reports tied to map locations, so item details and location context can help reconnect people with their belongings.

## ADDED Requirements

### Requirement: Users authenticate before accessing reports
The system SHALL require a signed-in user before showing the report map or allowing report creation, and SHALL provide account registration and sign-in.

#### Scenario: Signed-out visitor opens the app
- **WHEN** a visitor without an active session opens the app
- **THEN** the system prompts them to register or sign in before showing reports

#### Scenario: User signs in
- **WHEN** a user submits valid Supabase Auth credentials
- **THEN** the system grants access to the report map

### Requirement: Signed-in users browse geolocated reports
The system SHALL show persisted lost and found reports on an interactive map, with lost-report uncertainty areas distinguishable from found locations.

#### Scenario: Map loads existing reports
- **WHEN** a signed-in user opens the map and report data is available
- **THEN** the system displays each report at its saved location and shows an uncertainty circle for a lost report with a configured radius

#### Scenario: User opens a report marker
- **WHEN** a signed-in user selects a report marker on the map
- **THEN** the system shows that report's type, title, description, and available photo

### Requirement: Users create a lost report with an estimated location
The system SHALL let a signed-in user select a presumed lost-item location, specify an uncertainty radius greater than zero, enter a title and description, optionally attach a photo, and submit the report.

#### Scenario: User chooses a lost-item location
- **WHEN** a signed-in user selects lost-report mode and chooses a point on the map
- **THEN** the system opens a report form at that point and represents the estimate with a marker and an adjustable-radius circle

#### Scenario: User submits a valid lost report
- **WHEN** a signed-in user submits a lost report with a location, positive radius, title, and description
- **THEN** the system persists the report and displays it on the map with its uncertainty circle

#### Scenario: Lost-report radius is invalid
- **WHEN** a user submits a lost report with a missing, zero, or negative uncertainty radius
- **THEN** the system explains that a positive radius is required and does not create the report

### Requirement: Users create a found report at a point location
The system SHALL let a signed-in user select where an item was found, enter a title and description, optionally attach a photo, and submit the report without an uncertainty circle.

#### Scenario: User chooses a found-item location
- **WHEN** a signed-in user selects found-report mode and chooses a point on the map
- **THEN** the system opens a report form at that point and shows a found marker

#### Scenario: User submits a valid found report
- **WHEN** a signed-in user submits a found report with a location, title, and description
- **THEN** the system persists the report and displays its point marker on the map without an uncertainty circle

### Requirement: Reports persist with optional photos
The system SHALL store each submitted report with its type, coordinates, required title and description, creator, and any lost-report radius, and SHALL associate an optional uploaded photo with the report.

#### Scenario: User submits a report with a photo
- **WHEN** a signed-in user submits a valid report with an image attached
- **THEN** the system stores the image and associates it with the persisted report

#### Scenario: Report submission fails
- **WHEN** report data or an attached photo cannot be saved
- **THEN** the system reports that submission failed and preserves the user's form values so they can retry

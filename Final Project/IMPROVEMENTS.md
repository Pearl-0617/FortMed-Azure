# FortMed Azure — Improvement Notes

## What's improved

- Guest room cards can be opened by clicking the card or its **View details** action.
- Room details show the selected season's nightly rate, guest capacity, number of in-service units, applicable stay inclusions, and booking action.
- Room management now has a details action for each physical room, showing its type, capacity, rate, description, and service status.
- Staff UI styling has been refined with cleaner spacing, clearer hierarchy, more consistent cards and tables, improved focus states, and responsive layouts.
- Login now handles non-ASCII credentials safely when creating the HTTP Basic header, clears the password field after success, and gives a clearer inactive-account error.
- Backend security headers have been strengthened and BCrypt work factor raised to 12.
- Database credentials are no longer hard-coded. Configure `DB_USER`, `DB_PASSWORD`, and optionally `DB_URL` in the environment.

## Important security note

The previous archive included a database password in `application.properties`. That value has been removed from this version. Rotate the old MySQL password before continuing to use the project, and do not commit credentials to source control.

## Authentication note

The existing authentication design is retained for compatibility: stateless HTTP Basic with BCrypt hashes. HTTP Basic must be used over HTTPS outside localhost. This update does not convert the application to JWT or add a login rate limiter.

## Build and run

See `README.md`. Dependencies are intentionally not bundled in this ZIP; run `npm install` inside `frontend` and use Maven to build/run `backend`.

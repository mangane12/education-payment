# Security Specification — Carnet de Suivi

## Authentication and sessions

- Registration and login accept email and password only.
- Passwords are stored as scrypt-derived hashes with a unique random salt.
- The server signs short-lived HS256 JWTs with `JWT_SECRET` and stores them in an `HttpOnly`, `SameSite=Lax` cookie. Production cookies require HTTPS.
- Every private data operation resolves the user from the signed session. Client-supplied user IDs are never used for authorization.

## Data isolation

- Each course belongs to one `app_users` row. Courses are queried and mutated with both their ID and the current owner ID.
- Students and payments carry the same owner and course IDs. Composite foreign keys prevent cross-owner or orphaned records.
- Deleting a course cascades to its students and payments; deleting a student cascades to their receipts.
- A receipt is unique per student and month. The backend provides create and delete operations, but no receipt update operation.
- Course and student input is validated on the server and constrained again in PostgreSQL.

## Operational requirements

- Set a high-entropy `JWT_SECRET` of at least 32 characters and keep it outside source control.
- Use TLS for production traffic and enable PostgreSQL TLS when required by the database provider.
- Configure rate limiting at the reverse proxy or hosting layer for registration and login endpoints.

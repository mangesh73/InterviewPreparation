# Deployment boundary

This build is for one person on loopback. The prod profile deliberately has no LocalUser bean and cannot start with anonymous access. Local credentials are generated at runtime or supplied by environment. The root Dockerfile packages Angular inside the Spring Boot JAR. Compose activates the local profile and publishes the app on loopback. PostgreSQL is accessible inside the Compose network. The init service exits after preparing the password volume.

## Local Compose upgrades

If you used the earlier database-only Compose setup, keep the same checkout, project name, `.env` credentials and database volume. Back up the database before upgrading. Stop the earlier host API and frontend to free the dashboard port. Run `docker compose up --build -d --wait` in the repository root. The app connects to PostgreSQL at `db:5432` on the internal network. The first run copies an existing `DB_PASSWORD` into the key volume or generates a random one. Changing `.env` later does not rotate the stored password.

## Deployment beyond localhost

Before deploying, replace local identity with authenticated Spring Security users, authorize every record and question, migrate the current single-user tables, restrict CORS, protect state changes, set secure cookies and HTTPS, limit file uploads, configure a secrets manager, disable public Swagger, limit Actuator exposure, redact logs and verify backup recovery. Only then configure server.address for a private service network and PORT for your host.

Use npm ci and npm run build. Serve frontend/dist/hub/browser with fallback to index.html and proxy /api to Spring before applying that fallback. For a separate API host change Workspace.base and proxy /api/v1 PDF and Excel links consistently. Use a private managed PostgreSQL 16+ endpoint with hostname verification and sslmode=verify-full. Use a trusted CA. Restore a custom pg_dump into an empty staging database with pg_restore --no-owner --no-acl, supply DB_URL, DB_USER and DB_PASSWORD from secrets and verify Flyway history, counts and an actual test snapshot. Validate health, profile isolation, backups, timeouts and shutdown before changing traffic.

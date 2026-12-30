# Project conventions

Run builds from backend and frontend. Use the native launcher or Compose instructions in README. Keep each user's local data private. Do not commit .local, real tracker workbooks, .env or profile data. Apply schema changes as a new Flyway migration. Keep question snapshots immutable and test owners explicit. Review docs/IMPLEMENTATION_STATUS.md before changing a workflow. Update it with actual build and test results. Use a separate database for test runs. The browser smoke scenario writes data.

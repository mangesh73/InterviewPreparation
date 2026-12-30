# Database and recovery

PostgreSQL 16. The Flyway migration under backend/src/main/resources/db/migration seeds the syllabus and four project names. A three-level node tree stores technologies, modules and topics. The question table has a unique public code and a unique normalized key within a scope. It uses a JPA version and JSONB fields for learning content, personal notes and source metadata. Archiving preserves attempts.

The owner-scoped record table holds drafts, approved posts, assessment metadata, projects and evaluations. Attempt rows point to an assessment and a question with a unique pair. Each stores the creation-time snapshot, answer version and review flag. One revision row per question holds the latest score, next due date and completion. Earlier feedback remains in evaluated tests. Revision intervals are 1, 2, 4, 7 and 15 days at cutoffs 40, 60, 80 and 90 percent.

## Native backup and recovery

Keep the application still while making a recovery copy. Run these commands from the root while the native server is up. Use a fresh name for every restore.

```bash
export PGPASSWORD="$(cat .local/key)"
pg_dump -h 127.0.0.1 -p 55439 -U prep -Fc prep -f .local/prep-backup.dump
createdb -h 127.0.0.1 -p 55439 -U prep prep_recovery
pg_restore --exit-on-error --no-owner -h 127.0.0.1 -p 55439 -U prep -d prep_recovery .local/prep-backup.dump
psql -h 127.0.0.1 -p 55439 -U prep prep_recovery -c 'select count(*) from question'
unset PGPASSWORD
```

For Compose use port 5432 with the .env username/password and the same pg_dump/createdb/pg_restore sequence. Store backups outside the checkout in private storage. A master workbook preserves study fields but cannot restore the full test engine. Snapshot the database before upgrades. Verify row counts and a submitted test in the recovery database before switching DB_URL.

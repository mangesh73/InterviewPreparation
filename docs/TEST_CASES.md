# Test cases

Run from the project root. Use a separate PostgreSQL 16 test database named prep_verify with the schema owned by your test user. The integration class checks the URL suffix and rolls back individual cases.

```bash
cd backend
mvn test
# To include PostgreSQL coverage supply the test password and URL
export DB_USER=prep
export DB_PASSWORD="$(cat ../.local/key)"
export DB_URL=jdbc:postgresql://127.0.0.1:55439/prep_verify
PGPASSWORD="$DB_PASSWORD" createdb -h 127.0.0.1 -p 55439 -U prep prep_verify
mvn test
cd ../frontend
npm test
npm run build
```

Create the verification database only once. The two source files must be present to exercise the full workbook suite. See WorkflowTest.java for checks on reimport, score preview, PDF, stale saves, expiry and immutable history. RulesTest checks normalization, extraction and date thresholds. Vitest checks filters, scheduling, JSON and autosave retries.

## Browser

Use a fresh disposable database for the smoke test. Start the backend with its own DB_URL and the frontend pointing to it. The test creates personal progress and a submitted assessment. From frontend run

```bash
npx playwright install chromium
HUB_URL=http://127.0.0.1:4200 npx playwright test
```

For a locally installed Chromium set CHROME_PATH to the executable. The test uploads the one-row sample, reveals an answer, updates progress, approves pasted questions, writes an answer, reloads after a successful autosave, submits, downloads a PDF and imports an assessment. Verify the upcoming revision. Test manually with a second browser tab for concurrent edits, a one-minute deadline and offline saves. Check narrow screens, keyboard access and both themes.

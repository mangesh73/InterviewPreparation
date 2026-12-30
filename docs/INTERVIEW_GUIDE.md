# Interview notes from this application

The Angular entry point is frontend/src/main.ts. Each screen has its own template and delegates actions to feature services under frontend/src/app/features. The API client uses /api/v1. See the [feature map](ARCHITECTURE.md) for a worked example. Java files below are under backend/src/main/java/com/interviewprep. Consult WorkflowTest and RulesTest in the corresponding test package for executable examples.

## Local startup and request ownership

A single developer needs a private practice store. Spring Boot uses classpath-driven auto-configuration to create Jackson, the connection pool, transaction manager and web server. The application context resolves the constructors for RecordStore, QuestionBank, InboxService and PracticeService. Hub.java defines the user through a profile. Without it, startup fails closed. A public version needs authenticated principals, data scoping and authorization tests. Flyway owns DDL. Setting Hibernate to validate catches mapping drift early. A container or a native server can run identical migrations.

Interview answer: “I started with one Spring application and a single database so generation, scoring and scheduling share transaction semantics. The most important scaling decision is how to isolate data before adding accounts.” Follow-up: How would you migrate local records to individual owners without losing snapshots?

## Roadmap, question filters and progress

A technology expands to modules and topics. In questions/QuestionBank.java a unique hierarchy and normalized question scope reject duplicate inserts even after two clients preview the same text. Normalization keeps meaningful punctuation inside questions. JPA loads an editable aggregate while the dashboard uses one read projection for progress and revisions. The join avoids one revision lookup per visible question. API pagination limits the result and allowlists sorting. Browser filters run across the cached collection. Question versions catch stale full edits. Bulk actions share a transaction. Archive protects old test references.

Interview answer: “I enforce the final uniqueness rule in PostgreSQL because two simultaneous inserts can both pass a read-before-write check.” Follow-up: How would you change the current dashboard query to return narrow pages when the bank reaches 100,000 entries? Check permission boundaries and stale edit responses when adding authentication.

## Workbook and pasted text

excel/WorkbookImportService.java reads worksheet headers using POI, connects tracker rows with answer banks by ID and normalizes status. Formula question cells are copied as inert text. No formula evaluator is involved. Row limits, multipart limits and POI compression checks restrict resource consumption. A batch records its mapping, issues and candidates. Confirmation locks the batch. A repeated workbook produces skipped rows. The master uses application codes for updates and retains progress and notes by default. A numbered LinkedIn post can become several candidates. Inspect the original, correct topics and approve only reviewed rows. The splitter uses deterministic delimiters and scoped equality.

Interview answer: “Preview separates parsing from mutation. I recheck collisions inside confirmation because the library may change between those requests.” Follow-up: What happens if an import fails at row 300? The transaction rolls back its changes. A chunked importer would also need resumable batch positions and per-row outcomes.

## Tests and answer recovery

practice/PracticeService.java stores selected IDs in a draft and makes a snapshot for each question. The active response uses an allowlist so rubrics and reference data stay hidden. PracticeService debounces changes for 750 ms. RxJS collapses successive keystrokes. The component awaits the pending HTTP write before navigation. A test row lock serializes competing operations. An identical retry returns the existing version. A different stale answer produces a conflict. The server determines expiry on access. Snapshot reads preserve past question wording even when the library changes.

Interview answer: “A timeout can happen after the database commits. My retry compares both the expected version and answer, so the same request can recover but an older editor cannot overwrite newer text.” Follow-up: Why can a transaction annotation fail on self-invocation? Spring normally intercepts the outer bean call. The transactional controller here encloses the internal state changes. Splitting out an application service would make the boundary reusable from scheduled jobs.

## Reporting and evaluation

practice/TestPdfService.pdf reads a closed test and streams paragraphs through OpenPDF. The rubric and identifiers are derived from the saved snapshot. Input is untrusted in both directions. The evaluator receives instructions to treat answers as data. The backend checks schema, owner, IDs, blank responses, arrays, maximums and completeness. The transaction discards earlier revision updates if a later question fails. Validate the preview and replay before accepting an evaluation. Exactly one evaluation is stored per test in this version.

Interview answer: “I calculate scores from validated question results, never from a supplied total. A repeated payload is safe to retry.” Follow-up: If evaluators disagree, how would you keep multiple rubric versions while preventing duplicate scheduling?

## Analytics and revision

The dashboard separates studying from test proficiency. The planner uses persisted dates and the latest normalized percentage. There is no timer process to maintain. Test history retains all old scores and feedback. A local date maps the server’s day boundary. The query for weak topics uses marked snapshots. Verify thresholds around 40, 60, 80 and 90. A production version should use explicit user zones and preserve independent reviewers' grades.

Interview answer: “I use one revision per question. The unique key handles races and a later evaluation can reset a previously completed revision.” Follow-up: Which evaluation should win if an older assessment is uploaded a week late?

## UI, projects and operations

The form fields and linked-question selector edit project notes without generating achievements. The browser handles form input, presentation state, hidden answers and manual theme preferences. Angular interpolation escapes external text. The view marks async updates for checking and uses stable record IDs for repeated elements. One app-lifetime subscription handles autosave. Feature-scoped listeners should use takeUntilDestroyed when these views are split. The development proxy gives the frontend one origin. A production build requires SPA fallback and separate API forwarding.

Interview answer: “I verify the complete path with Playwright, use real PostgreSQL for persistence and lock tests, and isolate time thresholds in fast unit tests.” Follow-up: How would you distinguish an application slowdown from a database connection bottleneck? Start with request latency, pool usage and actual execution plans before changing indexes.

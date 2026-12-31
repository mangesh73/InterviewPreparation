# Implementation status

The repository was empty at inspection. The tracker originals were under Downloads. Their copies and runtime state are ignored by Git. The milestones below record the files that deliver each workflow. Build and test results were collected across groups of phases.

|Phase|Delivered files and observed result|
|---|---|
|0 · inspection|AGENTS.md, README.md, .gitignore and scripts/local.sh. Java 21, Maven, Node 24 and PostgreSQL 16 were available. Docker daemon access was denied.|
|1 · foundation|backend/pom.xml, Maven wrapper, Hub.java, application.properties, V1__hub.sql, frontend/angular.json, package files, frontend/src/main.ts and proxy.json. Native PostgreSQL started and migrated, Swagger and dashboard responded.|
|2 · learning|Bank.java, workspace.ts, home.html, styles.scss. Checked desktop and mobile overview. Browser opened a question, revealed its answer and saved progress.|
|3 · Excel|Intake.java, question-bank/templates/Master.xlsx and sample-data/Example.xlsx. Actual frontend 436 and backend 142 imported. Verified 578 distinct codes and 578 nonempty short answers. Integration test reimported both.|
|4 · LinkedIn|Intake.java and the Inbox view. Browser extracted a numbered post and approved it.|
|5 · assessments|Exams.java, attempt table and active assessment view. Checked autosave, reload recovery, stale writes, locked submission and expiry.|
|6 · PDF and feedback|Exams.java, history and evaluation views. Checked PDF download, JSON preview and confirmation.|
|7 · practice analytics|Bank.java, Exams.java, dashboard, projects, revision queue. Browser saw a scheduled revision. The live library has no test fixtures or simulated scores.|
|8 · verification|RulesTest.java, WorkflowTest.java, workspace.spec.ts, practice.spec.ts, docs, Dockerfile and Compose. Maven package and Angular production build succeeded. Final database-backed Maven test run ran six cases with zero skips. Angular passed five tests. Chromium passed one end-to-end scenario using a disposable database. Test fixtures use the native PostgreSQL server. See TEST_CASES.md.|

## Remaining verification and deviations

- Native Ubuntu startup tested. Windows, cloud deployment, production authentication and live ChatGPT scoring have not been exercised. Manual JSON import was tested with a fixture.
- The Angular shell selects standalone feature components using hash navigation. Lazy loading and strict typing for all JSON fields remain open.
- The dashboard sends all active questions. Paging and filters are applied locally in the table. Some list APIs return whole lists. The physical schema uses JSONB aggregates and a shared taxonomy tree. Separate tables per section and multi-user support would need migrations.
- Duplicate detection covers normalized exact matches in context. It cannot infer semantic equivalence. Timer recovery uses the deadline and restores acknowledged answers. The last unsaved edit may be lost on a hard refresh. The UI warns on pending changes.
- No load test, live external evaluator, multi-browser concurrency stress run or exhaustive test of all edit paths. The browser test uses one Chromium instance. Separate service tests cover stale writes and deadline enforcement. Diagnostic coverage should next expand to conflicting imports, slow networks and simultaneous test submissions.

## Follow-up verification

Use an isolated copy of the native database. Check a filtered master export round trip with a renamed question, review the learning tree with the intended module names, then test multiple tabs with a timed paper. See TEST_CASES.md. Keep observed results separate from estimates.

## Roadmap and inbox update · 26 December 2026

- V2__learning_roadmap.sql adds 534 topic entries across the syllabus. It uses the existing hierarchy, adds 43 original question cards with answers and follow-ups and skips matching normalized records. The local bank grew from 578 to 621 active questions. All top-level modules have a topic. A topic marked + Question has an outline and room for material.
- roadmap.ts builds a searchable view of the stored tree. Additional tracker associations reference the same original Java and Spring questions by their original IDs. A completed question counts once per branch. The OOP, HLD, LLD, Atlassian and Google shortcuts also find the practice tracks. The company cases are original simulations based on public guidance, without claims about past interviews.
- Paste into LinkedIn Inbox, click Add, and use the Saved posts dropdowns or search after a refresh. Choose Review and import, assign a technology, module and topic and approve to include drafts in practice. The LinkedIn action inside each roadmap lesson preselects these fields.
- Verification uses a separate PostgreSQL instance database. The eight Spring and rule cases include curriculum validation, workbook replay, persisted inbox items and approval. Seven Angular checks cover filtering, progress and study state. The Chromium roadmap scenario checks single-topic question filtering, HLD, LLD, company tracks, scoped paste, persistence and approval.

## Topic completion · 26 December 2026

- Learning Roadmap checkboxes update the full topic membership in one request. Search and status filters narrow the displayed cards. Progress and undo use the original question IDs, including linked tracker entries. An empty topic can be completed independently. The module summary counts the displayed topics.
- LibraryApi stores an undo snapshot per local owner and topic in the existing record table. Checking skips completed and interview-ready questions. Unchecking restores just the statuses and study timestamps written by this action. An independent study update with a new timestamp takes precedence. Scores, notes and scheduled revisions are separate.
- Verification on a separate PostgreSQL database passed 9 backend tests. Vitest passed 9 tests and ng build succeeded. The Chromium roadmap test checked a topic, verified the completed count, reloaded and unchecked it, then completed the existing inbox flow. No progress was written to the live bank in browser tests.

## LinkedIn answer points

Saved posts and review rows use the same expandable answer editor. It stores one plain-text point per line in the linked post's JSON. Existing posts begin with a blank list. The local owner can update an individual answer after approval. The API checks that the question and last saved points match and locks the record before updating. Draft edits check the post version to catch concurrent edits. Import keeps these personal recall notes separate from the question bank.

Verification passed 10 backend tests on answer_prep_verify, 9 frontend unit tests, the production Angular build and the Chromium roadmap/inbox scenario. The latter verified per-question isolation, recall after reload, import, editing and saved-answer search. The live browser check expanded an existing answer panel without changing the post.

## LinkedIn post categories

The category is stored on the owner's LinkedIn record in JSONB. It is separate from each question's technology, module, topic, and answer points. Older records default to Uncategorized. Saved posts can be filtered and searched together. Review and imported posts support reclassification via PUT /api/v1/linkedin/inbox/{id}/category with a category string. The endpoint locks the current record, updates only its category and returns the normalized value.

The Maven package build passed 11 backend tests with categories_prep_verify. Ten frontend unit tests passed and the Angular production build succeeded. The Chromium test used a separate API and database, exercised Java Backend and System Design filters, moved an imported post to a custom category and verified its answer points after reload.

## Whole-post LinkedIn recall

Add preserves one complete post. Only Split for Question Bank requests extraction. Each saved post has one multiline answerText field and a version-checked PUT /api/v1/linkedin/inbox/{id}/answers operation. The payload uses version and text. Older per-item answers are combined in original order for display and before draft edits, with no destructive migration. Submitted tests and Question Bank answers are independent.

Verification used wholepost_prep_verify. Maven package passed 12 tests, Vitest passed 10, and the Angular production build succeeded. Both Playwright scenarios passed, covering explicit bank extraction and whole-post recall, editing, import, reload, category changes and search. A read-only 390px check of the live inbox verified one answer dropdown per saved post and no horizontal page overflow.

## LinkedIn Inbox · Single saved-post form

Saved posts contains one paste box, category (including custom labels), and Add. Adding keeps the full post together. Opening a saved entry shows its original text, one answer dropdown and category editing. The extra import screen, split action, duplicate-check button and manual row builder are removed. Valid intact entries can be sent to the Question Bank directly on request. Existing duplicate detection remains on the server. No data migration or reimport is required.

The production Angular build and 10 Vitest tests passed. Both Chromium scenarios passed against the isolated simpleinbox_prep_verify database. They checked the one-box flow, categorization, recall after reload and direct import. The live read-only check showed two saved posts, one visible paste box even after expanding a post, one answer dropdown for that post, and no horizontal overflow at 390px.

## Local Docker Compose startup

The root Dockerfile bundles the Angular production build into the Spring Boot JAR. Compose creates a password on first use, waits for PostgreSQL 16, and exposes the app on loopback. The health check uses Spring Boot Actuator.

Verified on Linux with an isolated Compose project and a fresh database. The dashboard loaded with 43 starter questions, the health endpoint returned UP and both Chrome scenarios passed against the container. The production Angular build and all 10 frontend tests passed. Against a separate PostgreSQL database, Maven reported 11 passing tests and one skipped workbook test because the private source trackers are excluded from the public repository.

## Feature-based refactor

Angular now uses standalone components, feature services, a shared dashboard snapshot and named navigation entries. Spring Boot groups controllers and transactional services by feature. Workflow tests use the extracted services, and InboxControllerTest checks binding the post ID, answer text and version through Spring MVC.

The Angular production build and all 10 frontend unit tests passed. The offline Maven package build against a separate PostgreSQL verification database ran 13 tests with 12 passing and the private tracker workbook case skipped. Both browser scenarios passed against a fresh disposable database. Compared the original and refactored routes and verified the same 57 HTTP method and path combinations. Existing Flyway migrations were preserved.

The refactored Docker image passed its health check and both Chrome scenarios. Spring's generated OpenAPI description exposed all 57 original method/path pairs. The local build ran all 13 backend tests successfully, including the tracker workbook case, against a separate database created from the native seed scripts.

## Saved answer display

The LinkedIn answer viewer renders Markdown and preserves plain-text line breaks. Editing uses the original source. All 13 Angular tests passed. Chrome verified the stored Java revision post renders a heading and 66 bullet points, and the editor retains all 125 original line breaks.

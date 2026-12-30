# Architecture

## Find a feature

Start in [frontend/src/app/features](../frontend/src/app/features) for a screen or [backend/src/main/java/com/interviewprep](../backend/src/main/java/com/interviewprep) for an API. Each folder groups files that change together.

| Workflow | Angular feature | Spring package and entry point |
| --- | --- | --- |
| Progress, scores and due questions | \`dashboard/\` | \`dashboard/DashboardController\` |
| Topic tree and completion | \`roadmap/\` | \`questions/RoadmapController\` |
| Search, edit, archive and restore | \`questions/\`, \`settings/\` | \`questions/QuestionController\` |
| Saved posts, categories and answer sheets | \`linkedin/\` | \`linkedin/InboxController\` |
| Test setup, answer drafts, submission and PDF | \`tests/\` | \`practice/PracticeController\`, \`practice/TestPdfController\` |
| Preview or import a score | \`evaluation/\` | \`practice/EvaluationController\` |
| Review dates and completion | \`revisions/\` | \`revisions/RevisionController\` |
| Project notes and linked practice | \`projects/\` | \`projects/ProjectController\` |
| Workbook preview, confirmation and downloads | \`excel/\` | \`excel/WorkbookImportController\`, \`excel/WorkbookExportController\` |

## Follow a saved answer

1. Expand a post and edit the whole answer sheet in [post-answers.component.html](../frontend/src/app/features/linkedin/post-answers.component.html). The component receives the selected post as an input.
2. [InboxService](../frontend/src/app/features/linkedin/inbox.service.ts) keeps drafts by post ID and sends the text with its observed version. [ApiService](../frontend/src/app/core/api.service.ts) adds the common API prefix.
3. [InboxController](../backend/src/main/java/com/interviewprep/linkedin/InboxController.java) binds \`PUT /api/v1/linkedin/inbox/{id}/answers\` to a post ID and an answer request.
4. [InboxService](../backend/src/main/java/com/interviewprep/linkedin/InboxService.java) checks the version and updates the saved post inside a transaction. [RecordStore](../backend/src/main/java/com/interviewprep/shared/RecordStore.java) scopes the record to the current user.
5. The frontend uses the returned text and version to update that post. A failed save keeps the draft available.

## Where to make changes

- **Layout and navigation.** Angular starts in \`frontend/src/main.ts\`. The app component handles startup, keyboard shortcuts and the page switch. \`core/pages.ts\` defines page names, icons and hash paths. The sidebar and top bar live under \`features/navigation/\`.
- **UI and state.** Each standalone component has its own HTML file. Feature services hold state across screen changes. \`StudyStoreService\` refreshes the server snapshot, and features derive their own filtered views and totals. Common question fields and filters live under \`shared/\`. The roadmap tree builder is a pure function with a nearby test.
- **HTTP and business rules.** Controllers bind requests and prepare downloads. Constructor-injected services own validation and transactions. The workbook and LinkedIn services share duplicate detection through \`imports/ImportReviewService\`. \`QuestionBank\` handles question normalization and persistence through the JPA repository. \`shared/\` contains common error mapping, validation, identity and record storage.
- **Data and tests.** Add future schema changes under \`backend/src/main/resources/db/migration/\`. Keep existing migrations intact. Run the [verification steps](TEST_CASES.md) against a disposable database before changing a study workflow.

## Test snapshots

A question can change after a test starts. The test reads a copy fixed at generation. Each answer has a version, distinct from the JPA version on its original question. Clock checks use persisted epoch milliseconds. Creating the PDF and entering evaluation require a terminal submission. The evaluation endpoint locks the test, checks the schema and every result, recomputes totals and upserts revisions in one transaction. Replaying identical JSON returns the saved result.

## Scale and boundaries

This is a single-user deployment. The dashboard loads a full working set for interactive filtering. The question list API supports paging. Larger banks should fetch slices and precompute summary counts. Local user identity exists only for local/test outside prod. Imports use Apache POI, PDF uses OpenPDF and JSON uses Jackson. No service credentials or external AI calls are needed.

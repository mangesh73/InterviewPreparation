# Architecture

Angular 21 serves one responsive workspace. The root component in frontend/src/main.ts owns keyboard shortcuts and layout. Workspace in frontend/src/app/workspace.ts manages HTTP, saved views and assessment state. The template selects the current feature. The component uses Angular forms, Material progress indicators, Lucide icons, local SCSS, debounced RxJS events and change detection. The API proxy keeps calls on the same origin.

The Java 21 modular monolith uses Spring Boot 3.5.0. Hub.java defines the local identity, JSON helpers and exception mapping. Bank.java owns the JPA question aggregate, taxonomy and projects. Intake.java handles untrusted workbook and text previews. Exams.java manages frozen assessment content, PDF reports, external feedback and revisions. Spring's transaction interceptor spans the request operations. JPA and JDBC use the same datasource. Flyway applies the schema before Hibernate validates it.

A question can change after a test starts. The test reads a copy fixed at generation. Each answer has a version, distinct from the JPA version on its original question. Clock checks use persisted epoch milliseconds. Creating the PDF and entering evaluation require a terminal submission. The evaluation endpoint locks the test, checks the schema and every result, recomputes totals and upserts revisions in one transaction. Replaying identical JSON returns the saved result.

## Scale and boundaries

This is a single-user deployment. The dashboard loads a full working set for interactive filtering. The question list API supports paging. Larger banks should fetch slices and precompute summary counts. Local user identity exists only for local/test outside prod. Imports use Apache POI, PDF uses OpenPDF and JSON uses Jackson. No service credentials or external AI calls are needed.

# REST contract

Use /api/v1. Explore the server's /swagger-ui/index.html and /v3/api-docs. Local API port 18088 with the native launcher, 8080 for the default profile. JSON unless indicated. Each path below is relative to the versioned prefix.

| Workflow | Requests |
| --- | --- |
| Hierarchy | GET/POST technologies, modules and topics. Pass a parent ID for a child. GET technologies/{id}/modules, modules/{id}/topics. PUT each resource by ID. |
| Study | GET dashboard, GET questions?page=0&size=15&sort=topic&search=proxy, POST questions, GET/PUT/DELETE questions/{id}, PATCH questions/{id}/progress, PUT questions/{id}/notes, POST questions/bulk-progress. |
| Intake | POST imports/excel/preview using multipart file, GET imports/{id}, POST imports/{id}/confirm. GET exports/excel or exports/template. POST linkedin/inbox, PUT linkedin/inbox/{id}/items, POST linkedin/inbox/{id}/approve. |
| Exams | POST tests, POST tests/{id}/start, GET tests/{id}, PUT tests/{id}/answers/{testQuestionId}, PATCH tests/{id}/questions/{testQuestionId}/review, POST tests/{id}/submit, GET tests/{id}/pdf. |
| Evaluation | POST tests/{id}/evaluation/preview then POST tests/{id}/evaluation with the same object. GET tests/{id}/evaluation. |
| Planning | GET revisions, PATCH revisions/{id}, POST revisions/{id}/complete, GET analytics/weak-topics, GET analytics/test-history. GET/POST projects. GET/PUT projects/{id}, POST projects/{id}/questions. |

Create a question with POST questions

```json
{"technology":"Angular","module":"Forms","topic":"Validation","question":"When does a validator run?","shortAnswer":"When its control value changes, subject to updateOn."}
```

The response adds id, code, version and progress defaults. PUT the full edited object with its version. For imports send {} to confirm additions. Use {"update":true,"notes":false} to update matching application IDs. An answer save sends {"version":0,"answer":"My response"} and returns {"version":1}. A stale write returns 409.

Create a test with {"title":"One question","ids":[1],"count":1,"marks":10,"minutes":0}. Replace 1 with an actual question ID. Use the exact IDs and maximum marks printed in the PDF. Example external assessment

```json
{"schemaVersion":1,"testId":"TEST-1","overallFeedback":"Add an example.","results":[{"testQuestionId":"1","score":7,"maxScore":10,"feedback":"Good definition.","missingConcepts":["Example"],"idealAnswer":"Connect the concept to a use case.","followUpQuestions":["How would you test it?"],"revisionRequired":true}]}
```

Errors include status, code, message, path and timestamp. Check current state on 409. Fix input on 400. An import preview writes a batch, confirmation applies its validated changes once.

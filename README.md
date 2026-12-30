# InterviewPrep Hub

Plan your interview prep, practise questions and track what you need to review. Each person runs a single-user workspace on their own computer. A fresh install includes a learning roadmap and 43 practice questions.

## Start with Docker Compose

Install Git and Docker with the Compose plugin. Start Docker, then run these commands in a terminal.

```sh
git clone https://github.com/mangesh73/InterviewPreparation.git
cd InterviewPreparation
docker compose up --build -d --wait
```

When the command finishes, open [InterviewPrep Hub](http://127.0.0.1:4200). The first build downloads dependencies and can take several minutes. Compose builds Angular and Spring Boot, starts PostgreSQL and creates a database password automatically.

| Task | Command |
| --- | --- |
| Start again | `docker compose up -d --wait` |
| Check readiness | `docker compose ps` |
| Read startup logs | `docker compose logs --tail=60 app db` |
| Stop and keep your progress | `docker compose down` |

**If port 4200 is busy**, create a file named `.env` beside `docker-compose.yml` with the line `APP_PORT=4300`. Run `docker compose up -d --wait` and open [port 4300](http://127.0.0.1:4300). Check [API health](http://127.0.0.1:4200/actuator/health) on the port you chose.

## Your first study session

1. Open **Learning Roadmap** and pick a topic such as OOP or system design. Tick a topic to mark its linked questions complete.
2. In **Question Bank**, reveal answers, add notes and rate your confidence. To import your own questions, open **Excel Import / Export** and preview the [example workbook](question-bank/sample-data/Example.xlsx) or fill in the [blank template](question-bank/templates/Master.xlsx).
3. In **LinkedIn Inbox**, paste a whole post, choose a category and click **Add**. Expand the saved post to add one answer sheet or reveal all answers together.
4. Choose **Take Test** to practise under a time limit. Open **Test History** to download the PDF. Import an assessment in **Evaluation Import** to schedule follow-up practice in **Revision Planner**.

## Where your progress lives

PostgreSQL keeps your questions, posts, answers and test history in the `question_data` Docker volume. The `db_key` volume holds the database password. Keep both volumes. **`docker compose down -v` deletes your saved data.** Browser preferences and filters are specific to the browser and address you use.

The app has no sign-in. Keep it on localhost. If you already use the Linux launcher, start it as usual to access your existing study history. Docker uses a separate database.

## Run directly on Linux

Install JDK 21, Maven 3.9, Node.js 24 with npm, PostgreSQL 16 server and client, curl and OpenSSL. Run `./scripts/local.sh` as a regular user from the project root. Open [the dashboard](http://127.0.0.1:4200) and use `./scripts/local.sh stop` to stop. Logs and database files live in `.local/`.

## Where to find the code

Start with the feature you want to change. For example, the LinkedIn answer editor and its save request live together in the [Angular inbox](frontend/src/app/features/linkedin). The [Spring inbox](backend/src/main/java/com/interviewprep/linkedin) handles that request and saves the post.

| Folder | What belongs here |
| --- | --- |
| [Frontend features](frontend/src/app/features) | Screens, templates, styles, feature services and their unit tests |
| [Frontend core](frontend/src/app/core) | Navigation, API requests, shared study data and notifications |
| [Backend features](backend/src/main/java/com/interviewprep) | Spring controllers, services and question persistence |
| [Database migrations](backend/src/main/resources/db/migration) | Versioned PostgreSQL schema and starter content |
| [Browser tests](frontend/e2e) and [Java tests](backend/src/test/java/com/interviewprep) | Workflows that verify the UI and backend together, plus service tests |

The [architecture guide](docs/ARCHITECTURE.md) maps each screen to its Java package and traces a save from the UI to the database.

[Backups](docs/DATABASE_DESIGN.md) · [Tests](docs/TEST_CASES.md) · [Architecture](docs/ARCHITECTURE.md) · [API](docs/API_DESIGN.md)

# InterviewPrep Hub

A local interview study app for one person. Track completed topics, save LinkedIn posts and answers, take timed tests and download PDF submissions. Spring Boot stores study data in PostgreSQL. Angular keeps preferences and saved filters in the browser.

Each person runs their own local copy. Keep the app on localhost because it has no sign-in.

## Clone the project

Install Git and run these commands in a folder where you want to keep the project.

```sh
git clone https://github.com/mangesh73/InterviewPreparation.git
cd InterviewPreparation
```

Choose one setup for everyday use. The Linux launcher and Docker Compose use separate PostgreSQL databases. Both serve the dashboard on port 4200.

## Quick start on Linux

Install JDK 21, Maven 3.9, Node.js 24 with npm, PostgreSQL 16 (server and client), curl and OpenSSL. The launcher looks for PostgreSQL tools in `/usr/lib/postgresql/16/bin` and on your PATH. Run as a regular user from the repository root.

```sh
./scripts/local.sh
```

The first run creates a database, installs frontend dependencies, builds the backend and starts all three services. When the terminal prints the dashboard URL, open [InterviewPrep Hub](http://127.0.0.1:4200/#/learning-roadmap). Check [API health](http://127.0.0.1:18088/actuator/health) or open [Swagger UI](http://127.0.0.1:18088/swagger-ui/index.html).

To stop the app and its database, run this from the repository root.

```sh
./scripts/local.sh stop
```

Run `./scripts/local.sh` again to restart after backend changes. If startup fails, check `.local/api.log`, `.local/ui.log` and `.local/postgres.log`. The launcher needs ports 4200, 18088 and 55439. Keep `.local/` private. It contains the database and its generated password.

## Start with Docker Compose on Linux or Windows

Install Docker with Compose, JDK 21 and Node.js 24 with npm. Compose starts PostgreSQL 16 on port 5432. Run the API and frontend in separate terminals. Use a new password made of random letters and digits for `DB_PASSWORD` in the steps below.

Linux, from the repository root:

```bash
cp -n .env.example .env
# Set DB_PASSWORD to a private random value in .env.
set -a
source .env
set +a
docker compose up -d --wait
cd backend
./mvnw spring-boot:run -Dspring-boot.run.profiles=local
```

Windows PowerShell, from the root:

```powershell
if (!(Test-Path .env)) {Copy-Item .env.example .env}
notepad .env
# Fill DB_PASSWORD, save and close.
Get-Content .env | Where-Object { $_ -match '^[A-Z_]+=' } | ForEach-Object { $k,$v = $_ -split '=',2; Set-Item "Env:$k" $v }
docker compose up -d --wait
cd backend
.\mvnw.cmd spring-boot:run "-Dspring-boot.run.profiles=local"
```

In a second terminal on either platform:

```sh
cd frontend
npm ci
npm start
```

Open http://localhost:4200. API http://localhost:8080/api/v1, Swagger http://localhost:8080/swagger-ui/index.html. Stop the two terminal processes with Ctrl+C. Run `docker compose stop` from the root. Keep the named data volume.

## Load your questions

A fresh database includes the roadmap and 43 practice questions. Your saved posts, study history and personal workbooks stay on your machine. Open **Excel Import / Export** to preview and confirm your own workbook. Start with the [empty template](question-bank/templates/Master.xlsx) or [example workbook](question-bank/sample-data/Example.xlsx).

For the Linux launcher, you can also place `Frontend_Interview_Tracker.xlsx` and `Spring_Boot_Interview_Tracker.xlsx` in `question-bank/imports/` and run `./scripts/local.sh import`. This previews and imports new rows and skips duplicates. For later edits, export the master workbook to keep application IDs. Select **Overwrite personal notes** only when you want to replace your notes.

## Daily use

- **Question Bank** searches your trackers by source ID, text, topic and notes. Set filters, name the view and save it. Open a row and press Space to reveal the answer. Save confidence, notes and status before navigating. Archive retains historical attempts. Restore through Settings.
- **LinkedIn Inbox** has one paste box under Saved posts. Pick the category and click Add. Use the saved post dropdown for answers and category changes.
- **Take Test** uses selected rows first. Clear selection to use the filters. Enter zero minutes for unlimited. Wait for Saved before closing the browser. Use Save & exit to leave a running test. Reload resumes a running test.
- **Test History** opens drafts, submitted answers and PDF downloads. Review the PDF before uploading it manually. In Evaluation Import, choose the matching test, paste the JSON object without Markdown fences, preview, and confirm. Each test accepts a single external assessment.
- **Revision Planner** shows the resulting schedule. Choose upcoming to see a newly evaluated test. Resume & Projects supports editable STAR notes, linked questions and project tests.

## Verification and maintenance

See [test instructions](docs/TEST_CASES.md), [verification status](docs/IMPLEMENTATION_STATUS.md), [database and backups](docs/DATABASE_DESIGN.md), [architecture](docs/ARCHITECTURE.md), [REST](docs/API_DESIGN.md), [interview guide](docs/INTERVIEW_GUIDE.md), [deployment](docs/DEPLOYMENT.md) and [AI roadmap](docs/AI_ROADMAP.md).


## Studying by topic

Open **Learning Roadmap** and select **OOP**, **HLD**, **LLD**, **Atlassian** or **Google**. Search accepts module names, topic names and question text. Select a topic with questions to open its filtered bank, reveal an answer and record progress. Start a practice test from the module to use just that set. Empty topics have an Add question action. Select Reset to see the full tree.

Use the LinkedIn icon next to any topic to start a paste with its path filled in. **Add** saves the whole post. Expand **Saved posts** to read it later or add an answer sheet. The app processes pasted text locally.

The company tracks use original exercises based on the [Atlassian engineering interview guide](https://www.atlassian.com/company/careers/resources/interviewing/engineering) and [Google SRE design workbook](https://sre.google/workbook/non-abstract-design/). Practice each first with a diagram, then revisit one decision after a requirement changes.

### Complete a topic

On **Learning Roadmap**, expand a module and check the box beside a topic. This completes all linked questions, including any hidden by the current search or status filter. A dash means some are already done. Clicking the topic name still opens the questions. Uncheck to reverse changes made by that checkbox. Existing completed and interview-ready questions retain their ratings. A topic without questions can be checked independently. Newly added questions still need study.

### Study a whole LinkedIn post

Paste the original list and choose **Add** to keep it in one piece. In **Saved posts**, expand the post, choose **Add answers**, paste your entire answer sheet and press **Save answers**. Numbering, line breaks, indentation and blank lines are preserved. On later visits, **Show all answers** reveals the whole answer sheet at once. Use **Edit answers** to change it. Earlier per-question notes are shown together under their original questions.

To practise a saved post in the bank, expand it and select **Add to Question Bank**. The app imports it as one entry and keeps personal study notes with the post. Posts previously split into multiple rows still display their original text and saved answers. The single-entry import is available only for intact, valid posts.

### Organize saved LinkedIn posts

Choose **Post category** beside **Add**. Pick Java Backend or System Design, or click **+ New category**, enter a name and click **Add**. The label applies to the whole post. **Saved posts** lets you combine the category dropdown with a question or answer search. Expand a post to change its category, then click **Save category**. Choose **Uncategorized** to clear the label. Unlabelled older posts remain accessible. A custom option appears while at least one saved post uses it.

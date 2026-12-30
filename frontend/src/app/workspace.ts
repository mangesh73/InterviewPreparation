import { buildRoadmap, type Lesson } from "./roadmap";
import { ChangeDetectorRef, inject, Injectable } from "@angular/core";
import { HttpClient } from "@angular/common/http";
import { firstValueFrom, Subject, debounceTime } from "rxjs";
export type Row = Record<string, any>;
export const today = (d = new Date()) =>
  new Date(d.getTime() - d.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 10);
export function matches(q: Row, f: Row) {
  return Object.keys(f).every((k) => {
    let v = f[k];
    if (!v || !v.length) return true;
    if (k === "search")
      return [
        "technology",
        "topic",
        "code",
        "sourceId",
        "question",
        "module",
        "company",
        "notes",
      ].some((a) =>
        String(q[a] || "")
          .toLowerCase()
          .includes(v.toLowerCase()),
      );
    if (k === "special")
      switch (v) {
        case "Important":
          return q.important;
        case "Unattempted":
          return !q.attempted;
        case "Incorrect":
          return q.score != null && q.score < 60;
        case "Recently added":
          return Date.parse(q.created) > Date.now() - 7 * 86400000;
        case "Due now":
          return q.due && q.due <= today() && !q.completedRevision;
      }
    return Array.isArray(v) ? v.includes(q[k]) : q[k] === v;
  });
}
@Injectable()
export class Workspace {
  http = inject(HttpClient);
  cd = inject(ChangeDetectorRef);
  base = "/api/v1/";
  error = "";
  message = "";
  busy = 0;
  loaded = false;
  nav = [
    "Dashboard",
    "Learning Roadmap",
    "Question Bank",
    "LinkedIn Inbox",
    "Important Questions",
    "Take Test",
    "Test History",
    "Evaluation Import",
    "Revision Planner",
    "Resume & Projects",
    "Excel Import / Export",
    "Settings",
  ];
  icons = [
    "layout-dashboard",
    "map",
    "library",
    "linkedin",
    "star",
    "clipboard-pen-line",
    "history",
    "file-json",
    "calendar-clock",
    "folder-kanban",
    "sheet",
    "settings",
  ];
  page = 0;
  collapsed = innerWidth < 900;
  dark = localStorage.getItem("theme") === "dark";
  data: any = {
    nodes: [],
    projects: [],
    tests: [],
    questions: [],
    revisions: [],
    inbox: [],
  };
  questions: any[] = [];
  filtered: any[] = [];
  selected: number[] = [];
  technologies: any[] = [];
  progress: any[] = [];
  stats: any[] = [];
  due: any[] = [];
  recent: any[] = [];
  filter: any = {};
  pageIndex = 0;
  size = 15;
  columns = ["technology", "topic", "status", "score", "due"];
  columnOptions =
    "code technology module topic difficulty type source company status important score due".split(
      " ",
    );
  filters = [
    "technology",
    "module",
    "topic",
    "difficulty",
    "type",
    "source",
    "company",
    "status",
    "special",
  ];
  statuses = [
    "NOT_STARTED",
    "IN_PROGRESS",
    "COMPLETED",
    "NEEDS_REVISION",
    "INTERVIEW_READY",
  ];
  difficulties = ["UNSPECIFIED", "EASY", "MEDIUM", "HARD"];
  types = [
    "CONCEPTUAL",
    "SCENARIO_BASED",
    "CODING",
    "SYSTEM_DESIGN",
    "PROJECT_BASED",
    "BEHAVIOURAL",
  ];
  labels: Row = {
    question: "Interview question",
    code: "Question ID",
    shortAnswer: "Short answer",
    detailedAnswer: "Detailed explanation",
    internalWorking: "Internal working",
    example: "Practical example",
    codeExample: "Code example",
    followUp: "Follow-up questions",
    score: "Last score",
    due: "Next revision",
    url: "Source URL",
    sourceId: "Original ID",
    type: "Question type",
    raw: "Original post",
    star: "STAR answer",
    cto: "CTO questions",
  };
  label(k: string) {
    return (
      this.labels[k] ||
      k
        .replace(/_/g, " ")
        .toLowerCase()
        .replace(/^./, (s) => s.toUpperCase())
    );
  }
  answers = [
    "shortAnswer",
    "detailedAnswer",
    "internalWorking",
    "example",
    "codeExample",
    "advantages",
    "disadvantages",
    "followUp",
    "rubric",
  ];
  qFields = [
    "question",
    "technology",
    "module",
    "topic",
    "difficulty",
    "type",
    "source",
    "url",
    "company",
    ...this.answers,
    "notes",
  ];
  projectFields = [
    "name",
    "requirements",
    "architecture",
    "technologies",
    "responsibilities",
    "challenges",
    "decisions",
    "alternatives",
    "star",
    "cto",
    "followUp",
    "notes",
  ];
  views: any[] = JSON.parse(localStorage.getItem("views") || "[]");
  unique(k: string, rows = this.questions): string[] {
    return [...new Set<string>(rows.map((q) => q[k]).filter(Boolean))].sort();
  }
  options(k: string): string[] {
    return k === "status"
      ? this.statuses
      : k === "difficulty"
        ? this.difficulties
        : k === "type"
          ? this.types
          : k === "special"
            ? [
                "Important",
                "Unattempted",
                "Incorrect",
                "Recently added",
                "Due now",
              ]
            : this.unique(k);
  }
  children(id: any) {
    return this.data.nodes.filter((n: any) => n.parent === id);
  }
  async api(path: string, method = "GET", body?: any): Promise<any> {
    this.busy++;
    this.error = "";
    this.cd.markForCheck();
    try {
      return await firstValueFrom(
        this.http.request(method, this.base + path, { body }),
      );
    } catch (e: any) {
      this.error =
        e.error?.message ||
        "Could not reach the server. Check your connection and retry.";
      throw e;
    } finally {
      this.busy--;
      this.cd.markForCheck();
    }
  }
  notify(msg: string) {
    this.message = msg;
    setTimeout(() => {
      if (this.message === msg) {
        this.message = "";
        this.cd.markForCheck();
      }
    }, 4000);
  }
  async refresh() {
    this.data = await this.api("dashboard");
    this.refreshCategories();
    this.questions = this.data.questions;
    this.updateRoadmap();
    this.technologies = this.children(null);
    const qs = this.questions;
    this.due = qs
      .filter((q) => matches(q, { special: "Due now" }))
      .sort((a, b) => a.due.localeCompare(b.due));
    this.recent = qs.slice(0, 5);
    const done = (q: any) =>
      ["COMPLETED", "INTERVIEW_READY"].includes(q.status);
    const count = qs.filter(done).length;
    const tests = this.data.tests.filter((t: any) => t.percent != null);
    this.stats = [
      ["Total questions", qs.length, "library", 2],
      ["Completed", count, "circle-check", 2],
      [
        "Need revision",
        qs.filter((q) => q.status === "NEEDS_REVISION" || this.due.includes(q))
          .length,
        "calendar-clock",
        8,
      ],
      [
        "Interview ready",
        qs.filter((q) => q.status === "INTERVIEW_READY").length,
        "graduation-cap",
        4,
      ],
    ];
    this.progress = this.unique("technology")
      .map((name) => {
        const rows = qs.filter((q) => q.technology === name),
          n = rows.filter(done).length,
          scored = rows.filter((q) => q.score != null);
        return {
          name,
          n,
          total: rows.length,
          pct: Math.round((100 * n) / rows.length),
          score: scored.length
            ? Math.round(
                scored.reduce((a, q) => a + q.score, 0) / scored.length,
              ) + "%"
            : "—",
        };
      })
      .sort((a, b) => b.total - a.total);
    this.summary = {
      pending: qs.length - count,
      done: count,
      tests: this.data.tests.filter((t: any) =>
        ["SUBMITTED", "EVALUATED", "EXPIRED"].includes(t.status),
      ).length,
      average: tests.length
        ? Math.round(
            tests.reduce((a: number, t: any) => a + t.percent, 0) /
              tests.length,
          ) + "%"
        : "—",
    };
    this.selected = this.selected.filter((id) => qs.some((q) => q.id === id));
    this.apply();
    this.loaded = true;
    this.cd.markForCheck();
  }
  summary: any = {};
  edit: any;
  detail: any;
  revealed = false;
  tab = 0;
  project: any;
  batch: any;
  update = false;
  notes = false;
  bulk = "IN_PROGRESS";
  viewName = "";
  previewPage = 0;
  today = today();
  date = new Date();
  revisionGroup = "Due now";
  expanded = new Set<number>();
  apply() {
    this.filtered = this.questions.filter((q) => matches(q, this.filter));
    this.pageIndex = 0;
  }
  go(i: number) {
    if (this.active && i !== 5) {
      this.error = "Save and leave the test first.";
      return;
    }
    if (innerWidth < 900) this.collapsed = true;
    this.page = i;
    const path = this.nav[i].toLowerCase().replace(/[^a-z0-9]+/g, "-");
    if (location.hash !== "#/" + path) history.pushState(null, "", "#/" + path);
    document.title = this.nav[i] + " · InterviewPrep Hub";
    if (i !== 5 && !this.active) this.test = null;
    this.error = "";
    this.detail = null;
    this.edit = null;
    this.project = null;
    if (i === 2 || i === 4) {
      this.filter = i === 4 ? { special: "Important" } : {};
      this.apply();
    }
    if (i === 5 && !this.active) this.test = null;
    if (i === 7) {
      this.preview = null;
      this.json = "";
      this.testId = 0;
    }
    window.scrollTo(0, 0);
  }
  bank(f: any = {}) {
    this.go(2);
    this.filter = { ...f };
    this.apply();
  }
  toggle(a: any[], k: any) {
    if (a.includes(k)) a.splice(a.indexOf(k), 1);
    else a.push(k);
  }
  saveView() {
    if (!this.viewName.trim()) return;
    this.views.push({ name: this.viewName, filter: { ...this.filter } });
    this.viewName = "";
    this.persist();
  }
  persist() {
    localStorage.setItem("views", JSON.stringify(this.views));
  }
  open(q: any) {
    this.detail = { ...q };
    this.revealed = false;
    this.tab = 0;
    scrollTo(0, 0);
  }
  create(q?: any) {
    this.edit = q
      ? { ...q }
      : {
          technology: this.filter.technology || "Core Java",
          module: this.filter.module || "",
          topic: this.filter.topic || "",
          difficulty: "UNSPECIFIED",
          type: "CONCEPTUAL",
          source: "Manual",
          status: "NOT_STARTED",
          confidence: 0,
        };
  }
  async change(path: string, method = "POST", body: any = {}, msg = "Saved") {
    let r = await this.api(path, method, body);
    await this.refresh();
    this.notify(msg);
    return r;
  }
  async saveQuestion(q: any) {
    const page = this.page;
    const saved = await this.change(
      "questions" + (q.id ? "/" + q.id : ""),
      q.id ? "PUT" : "POST",
      q,
    );
    if (this.page !== page || (this.edit !== q && this.detail !== q)) return;
    this.edit = null;
    this.open(this.questions.find((x) => x.id === saved.id));
  }
  async archive(q: any) {
    if (confirm("Archive this question? Past tests will keep their copies.")) {
      await this.change("questions/" + q.id, "DELETE");
      this.detail = null;
    }
  }
  async bulkSave() {
    await this.change("questions/bulk-progress", "POST", {
      ids: this.selected,
      status: this.bulk,
    });
    this.selected = [];
  }
  async node(parent: any, id?: number, name = "") {
    const value = prompt("Name", name)?.trim();
    if (!value) return;
    let path =
      parent == null
        ? "technologies"
        : this.technologies.some((t) => t.id === parent)
          ? "modules"
          : "topics";
    await this.change(path + (id ? "/" + id : ""), id ? "PUT" : "POST", {
      name: value,
      parent,
    });
  }
  roadmap: Lesson[] = [];
  roadmapSearch = "";
  roadmapStatus = "";
  savedSearch = "";
  categoryFilter: string | null = null;
  customCategory = new WeakSet<Row>();
  emptyCategory(p: Row) {
    if (!this.customCategory.has(p)) return false;
    const name = this.categoryDrafts.get(p)?.trim().toLowerCase();
    return !name || name === "uncategorized";
  }
  resetCategory(p: Row) {
    this.categoryDrafts.delete(p);
    this.customCategory.delete(p);
  }
  categoryDrafts = new WeakMap<Row, string>();
  readonly defaultCategories = [
    "Java Backend",
    "System Design",
    "Frontend",
    "Databases",
    "DevOps",
    "Behavioral",
  ];
  postCategories: string[] = this.defaultCategories;
  refreshCategories() {
    const names = new Map<string, string>();
    for (const name of [
      ...this.defaultCategories,
      ...this.data.inbox.map((p: Row) => p.category),
    ]) {
      if (name && !names.has(name.toLowerCase()))
        names.set(name.toLowerCase(), name);
    }
    this.postCategories = Array.from(names.values());
  }
  postCategory(p: Row): string {
    return (
      this.postCategories.find(
        (k) => k.toLowerCase() === p.category?.toLowerCase(),
      ) ?? ""
    );
  }
  setCategory(p: Row, category: string) {
    if (category === this.postCategory(p)) this.categoryDrafts.delete(p);
    else this.categoryDrafts.set(p, category);
  }
  chosenCategory(p: Row) {
    const name = (this.categoryDrafts.get(p) ?? p.category ?? "")
      .trim()
      .replace(/\s+/g, " ");
    return (
      this.postCategories.find((k) => k.toLowerCase() === name.toLowerCase()) ??
      name
    );
  }
  async saveCategory(p: Row) {
    if (this.busy || this.emptyCategory(p) || !this.categoryDrafts.has(p))
      return;
    const { category } = await this.api(
      "linkedin/inbox/" + p.id + "/category",
      "PUT",
      { category: this.chosenCategory(p) },
    );
    p.category = category;
    this.resetCategory(p);
    const saved = this.data.inbox.find((v: Row) => v.id === p.id);
    if (saved) saved.category = category;
    this.refreshCategories();
    if (this.categoryFilter !== null)
      this.categoryFilter = this.postCategory(p);
    this.notify("Category saved");
    this.cd.markForCheck();
  }
  latestPost = 0;
  savingTopic: number | null = null;
  async toggleTopic(topic: Lesson, completed: boolean) {
    if (this.savingTopic !== null) return;
    this.savingTopic = topic.id;
    const versions = Object.fromEntries(
      topic.allQuestions.map((q) => [q.id, q.version]),
    );
    try {
      await this.api("topics/" + topic.id + "/completion", "PUT", {
        completed,
        versions,
      });
      await this.refresh();
      this.notify(topic.name + (completed ? " completed" : " reopened"));
    } catch {
      // The request helper has already displayed the server error.
      this.cd.markForCheck();
    } finally {
      this.savingTopic = null;
      this.cd.markForCheck();
    }
  }
  updateRoadmap() {
    this.roadmap = buildRoadmap(
      this.data.nodes,
      this.questions,
      this.roadmapSearch,
      this.roadmapStatus,
    );
  }
  toggleBranch(id: number) {
    if (this.roadmapSearch || this.roadmapStatus) {
      this.expanded = new Set(this.roadmap.map((t) => t.id));
      this.roadmapSearch = this.roadmapStatus = "";
      this.updateRoadmap();
    }
    if (this.expanded.has(id)) this.expanded.delete(id);
    else this.expanded.add(id);
  }
  choicesFor(r: Row, k: string): string[] {
    if (!["technology", "module", "topic"].includes(k)) return [];
    let parent = null;
    for (const field of ["technology", "module", "topic"]) {
      const list = this.children(parent);
      if (field === k) return list.map((n: Row) => n.name);
      const node = list.find((n: Row) => n.name === r[field]);
      if (!node) return [];
      parent = node.id;
    }
    return [];
  }
  optionsForPost(k: string) {
    return this.choicesFor(this.post, k);
  }
  study(rows: Row[]) {
    this.bank({ id: rows.map((q) => q.id) });
  }
  quickQuestion(technology: string, module: string, topic: string) {
    this.create();
    Object.assign(this.edit, { technology, module, topic });
  }
  post: Row = {
    raw: "",
    category: "",
    technology: "",
    module: "",
    topic: "",
    difficulty: "UNSPECIFIED",
  };
  pasteFor(technology: string, module: string, topic: string) {
    if (
      this.post.raw.trim() &&
      !confirm("Assign the current paste to " + topic + "?")
    )
      return;
    this.go(3);
    Object.assign(this.post, { technology, module, topic });
  }
  get savedPosts() {
    const search = this.savedSearch.trim().toLowerCase();
    return this.data.inbox.filter((p: Row) => {
      if (
        this.categoryFilter !== null &&
        (p.category || "").toLowerCase() !== this.categoryFilter.toLowerCase()
      )
        return false;
      return (
        !search ||
        [
          p.category,
          p.raw,
          p.answerText,
          p.company,
          p.technology,
          p.module,
          p.topic,
          ...p.items.map((item: Row) => item.question),
        ].some((v) => v?.toLowerCase().includes(search))
      );
    });
  }
  async addPost() {
    if (!this.post.raw.trim() || this.busy || this.emptyCategory(this.post))
      return;
    const payload = {
      ...this.post,
      category: this.chosenCategory(this.post),
      raw: this.post.raw,
      technology: this.post.technology?.trim() || "Unsorted",
      module: this.post.module?.trim() || "Community",
      topic: this.post.topic?.trim() || "General",
    };
    const saved = await this.api("linkedin/inbox", "POST", payload);
    this.post.raw = "";
    this.resetCategory(this.post);
    this.post.category = "";
    this.categoryFilter = null;
    this.savedSearch = "";
    this.latestPost = saved.id;
    await this.refresh();
    this.notify("Post saved");
  }
  async importSavedPost(post: Row) {
    if (this.busy || post.approved) return;
    await this.change(
      "linkedin/inbox/" + post.id + "/approve",
      "POST",
      {},
      "Added to Question Bank",
    );
  }
  // One free-form answer for the original post, independent of import rows.
  answerDrafts = new Map<number, string>();
  async savePostAnswers(post: Row) {
    const text = this.answerDrafts.get(post.id);
    if (this.busy || text === undefined) return;
    const result = await this.api(
      "linkedin/inbox/" + post.id + "/answers",
      "PUT",
      {
        version: post.answerVersion ?? 0,
        text,
      },
    );
    const saved = this.data.inbox.find((p: Row) => p.id === post.id);
    Object.assign(post, result);
    if (saved) Object.assign(saved, result);
    this.answerDrafts.delete(post.id);
    this.notify("Answers saved");
    this.cd.markForCheck();
  }

  async upload(file: File) {
    if (!file) return;
    const body = new FormData();
    body.append("file", file);
    this.batch = await this.api("imports/excel/preview", "POST", body);
    this.previewPage = 0;
  }
  async confirmImport() {
    let r = await this.change("imports/" + this.batch.id + "/confirm", "POST", {
      update: this.update,
      notes: this.notes,
    });
    this.batch = null;
    this.notify(
      r.added +
        " added · " +
        r.updated +
        " updated · " +
        r.skipped +
        " skipped",
    );
  }
  async saveProject() {
    await this.change(
      "projects" + (this.project.id ? "/" + this.project.id : ""),
      this.project.id ? "PUT" : "POST",
      this.project,
    );
    this.project = null;
  }
  config: any = {
    title: "Practice test",
    count: 5,
    minutes: 30,
    marks: 10,
    random: true,
  };
  test: any;
  index = 0;
  saveState = "Saved";
  timer = "";
  offset = 0;
  writing?: Promise<void>;
  pending = false;
  changes = new Subject<void>();
  locking = false;
  testId = 0;
  json = "";
  preview: any;
  get active() {
    return this.test?.status === "ACTIVE";
  }
  get current() {
    return this.test?.questions[this.index];
  }
  get answered() {
    return this.test?.questions.filter((q: any) => q.answer.trim()).length;
  }
  practice(rows: any[]) {
    this.go(5);
    this.selected = rows.map((q) => q.id);
    this.config.count = rows.length;
    this.config.title = "Practice test";
  }
  chooseFormat(format: string) {
    const types: Record<string, string> = {
      Scenario: "SCENARIO_BASED",
      Coding: "CODING",
      "System design": "SYSTEM_DESIGN",
      Project: "PROJECT_BASED",
    };
    this.filter.type = types[format] || "";
    this.apply();
  }
  async generate() {
    const pool = this.selected.length
      ? [...this.selected]
      : this.filtered.map((q) => q.id);
    if (this.config.random)
      for (let i = pool.length - 1; i > 0; i--) {
        let j = Math.floor(Math.random() * (i + 1));
        [pool[i], pool[j]] = [pool[j], pool[i]];
      }
    if (!this.config.count || this.config.count > pool.length) {
      this.error = "Choose up to " + pool.length + " questions.";
      return;
    }
    this.test = await this.api("tests", "POST", {
      ...this.config,
      filters: this.filter,
      ids: pool.slice(0, this.config.count),
    });
    await this.refresh();
  }
  async load(id: number, action = "") {
    const loaded = await this.api(
      "tests/" + id + action,
      action ? "POST" : "GET",
      {},
    );
    this.go(5);
    this.index = 0;
    this.test = loaded;
    this.offset = this.test.now - Date.now();
    this.saveState = "Saved";
    this.pending = false;
    this.tick();
    await this.refresh();
  }
  tick() {
    if (!this.active) return;
    let left = Math.max(
      0,
      Math.ceil((this.test.deadline - Date.now() - this.offset) / 1000),
    );
    this.timer = this.test.deadline
      ? Math.floor(left / 60) + ":" + String(left % 60).padStart(2, "0")
      : "Unlimited";
    if (!left && this.test.deadline && !this.locking) {
      this.locking = true;
      this.api("tests/" + this.test.id)
        .then((t) => {
          this.test = t;
          if (this.active) {
            this.offset = t.now - Date.now();
            return;
          }
          this.pending = false;
          this.refresh();
        })
        .finally(() => (this.locking = false));
    }
    this.cd.markForCheck();
  }
  changed() {
    this.pending = true;
    this.saveState = "Saving…";
    this.changes.next();
  }
  async flush(): Promise<void> {
    if (this.writing) await this.writing;
    if (!this.pending || !this.active) return;
    const q = this.current;
    this.pending = false;
    this.writing = this.api(
      "tests/" + this.test.id + "/answers/" + q.testQuestionId,
      "PUT",
      { answer: q.answer, version: q.version },
    )
      .then((v) => {
        q.version = v.version;
        this.saveState = this.pending ? "Saving…" : "Saved";
      })
      .catch((e) => {
        this.pending = true;
        this.saveState = "Save failed";
        throw e;
      })
      .finally(() => {
        this.writing = undefined;
        this.cd.markForCheck();
      });
    await this.writing;
    if (this.pending) await this.flush();
  }
  async step(i: number) {
    if (this.locking) return;
    this.locking = true;
    try {
      await this.flush();
      if (i < 0) {
        this.test = null;
        this.go(6);
      } else this.index = i;
    } finally {
      this.locking = false;
      this.cd.markForCheck();
    }
  }
  async submit() {
    if (
      !confirm(
        "Submit now? " +
          (this.test.questions.length - this.answered) +
          " unanswered. Answers will be locked.",
      )
    )
      return;
    this.locking = true;
    try {
      await this.flush();
      await this.load(this.test.id, "/submit");
    } finally {
      this.locking = false;
      this.cd.markForCheck();
    }
  }
  async flag() {
    let q = this.current;
    await this.api(
      "tests/" + this.test.id + "/questions/" + q.testQuestionId + "/review",
      "PATCH",
      { review: !q.review },
    );
    q.review = !q.review;
    this.cd.markForCheck();
  }
  evaluate(id: number) {
    this.go(7);
    this.testId = id;
  }
  async evaluation(save = false) {
    let input;
    try {
      input = JSON.parse(this.json);
    } catch {
      this.error = "Paste a complete JSON object.";
      return;
    }
    const r = await this.api(
      "tests/" + this.testId + "/evaluation" + (save ? "" : "/preview"),
      "POST",
      input,
    );
    if (save) {
      await this.load(this.testId);
      this.notify("Evaluation imported");
    } else this.preview = r;
  }
  async readFile(f: File) {
    if (f) {
      this.json = await f.text();
      this.preview = null;
      this.cd.markForCheck();
    }
  }
  async init() {
    this.changes
      .pipe(debounceTime(750))
      .subscribe(() => this.flush().catch(() => {}));
    setInterval(() => this.tick(), 1000);
    await this.refresh();
    let last = this.data.tests.find((t: any) => t.status === "ACTIVE");
    if (last) await this.load(last.id);
    else this.route();
  }
  route() {
    const n = this.nav.findIndex(
      (label) =>
        "#/" + label.toLowerCase().replace(/[^a-z0-9]+/g, "-") ===
        location.hash,
    );
    if (!this.active) this.go(Math.max(0, n));
  }
}

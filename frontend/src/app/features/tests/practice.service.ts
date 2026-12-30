import { Page } from "../../core/pages";
import { UiStateService } from "../../core/ui-state.service";
import { Injectable, inject } from "@angular/core";
import { ApiService } from "../../core/api.service";
import { QuestionListService } from "../questions/question-list.service";
import { NavigationService } from "../../core/navigation.service";
import { SessionService } from "./session.service";
import { StudyStoreService } from "../../core/study-store.service";
import { debounceTime, interval } from "rxjs";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";

@Injectable({ providedIn: "root" })
export class PracticeService {
  readonly ui = inject(UiStateService);
  private readonly api = inject(ApiService);
  private readonly list = inject(QuestionListService);
  private readonly navState = inject(NavigationService);
  private readonly session = inject(SessionService);
  private readonly store = inject(StudyStoreService);
  config: any = {
    title: "Practice test",
    count: 5,
    minutes: 30,
    marks: 10,
    random: true,
  };
  practice(rows: any[]) {
    this.navState.go(Page.Test);
    this.list.selected = rows.map((q) => q.id);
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
    this.list.filter.type = types[format] || "";
    this.list.apply();
  }
  async generate() {
    const pool = this.list.selected.length
      ? [...this.list.selected]
      : this.list.filtered.map((q) => q.id);
    if (this.config.random)
      for (let i = pool.length - 1; i > 0; i--) {
        let j = Math.floor(Math.random() * (i + 1));
        [pool[i], pool[j]] = [pool[j], pool[i]];
      }
    if (!this.config.count || this.config.count > pool.length) {
      this.ui.error = "Choose up to " + pool.length + " questions.";
      return;
    }
    this.session.test = await this.api.request("tests", "POST", {
      ...this.config,
      filters: this.list.filter,
      ids: pool.slice(0, this.config.count),
    });
    await this.store.refresh();
  }
  async load(id: number, action = "") {
    const loaded = await this.api.request(
      "tests/" + id + action,
      action ? "POST" : "GET",
      {},
    );
    this.navState.go(Page.Test);
    this.session.index = 0;
    this.session.test = loaded;
    this.session.offset = this.session.test.now - Date.now();
    this.session.saveState = "Saved";
    this.session.pending = false;
    this.tick();
    await this.store.refresh();
  }
  tick() {
    if (!this.session.active) return;
    let left = Math.max(
      0,
      Math.ceil(
        (this.session.test.deadline - Date.now() - this.session.offset) / 1000,
      ),
    );
    this.session.timer = this.session.test.deadline
      ? Math.floor(left / 60) + ":" + String(left % 60).padStart(2, "0")
      : "Unlimited";
    if (!left && this.session.test.deadline && !this.session.locking) {
      this.session.locking = true;
      this.api
        .request("tests/" + this.session.test.id)
        .then((t) => {
          this.session.test = t;
          if (this.session.active) {
            this.session.offset = t.now - Date.now();
            return;
          }
          this.session.pending = false;
          this.store.refresh();
        })
        .finally(() => (this.session.locking = false));
    }
    this.ui.markForCheck();
  }
  changed() {
    this.session.pending = true;
    this.session.saveState = "Saving…";
    this.session.changes.next();
  }
  async flush(): Promise<void> {
    if (this.session.writing) await this.session.writing;
    if (!this.session.pending || !this.session.active) return;
    const q = this.session.current;
    this.session.pending = false;
    this.session.writing = this.api
      .request(
        "tests/" + this.session.test.id + "/answers/" + q.testQuestionId,
        "PUT",
        { answer: q.answer, version: q.version },
      )
      .then((v) => {
        q.version = v.version;
        this.session.saveState = this.session.pending ? "Saving…" : "Saved";
      })
      .catch((e) => {
        this.session.pending = true;
        this.session.saveState = "Save failed";
        throw e;
      })
      .finally(() => {
        this.session.writing = undefined;
        this.ui.markForCheck();
      });
    await this.session.writing;
    if (this.session.pending) await this.flush();
  }
  async step(i: number) {
    if (this.session.locking) return;
    this.session.locking = true;
    try {
      await this.flush();
      if (i < 0) {
        this.session.test = null;
        this.navState.go(Page.History);
      } else this.session.index = i;
    } finally {
      this.session.locking = false;
      this.ui.markForCheck();
    }
  }
  async submit() {
    if (
      !confirm(
        "Submit now? " +
          (this.session.test.questions.length - this.session.answered) +
          " unanswered. Answers will be locked.",
      )
    )
      return;
    this.session.locking = true;
    try {
      await this.flush();
      await this.load(this.session.test.id, "/submit");
    } finally {
      this.session.locking = false;
      this.ui.markForCheck();
    }
  }
  async flag() {
    let q = this.session.current;
    await this.api.request(
      "tests/" +
        this.session.test.id +
        "/questions/" +
        q.testQuestionId +
        "/review",
      "PATCH",
      { review: !q.review },
    );
    q.review = !q.review;
    this.ui.markForCheck();
  }
  confirming = false;
  async resumeTest() {
    const t = this.store.data.tests.find((t: any) => t.status === "ACTIVE");
    if (t) await this.load(t.id);
    else if (this.store.due.length) this.practice(this.store.due.slice(0, 10));
    else this.navState.bank({ special: "Unattempted" });
  }

  constructor() {
    this.session.changes
      .pipe(debounceTime(750), takeUntilDestroyed())
      .subscribe(() => this.flush().catch(() => {}));
    interval(1000)
      .pipe(takeUntilDestroyed())
      .subscribe(() => this.tick());
  }
}

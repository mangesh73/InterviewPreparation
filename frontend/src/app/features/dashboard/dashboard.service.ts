import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import { Injectable, inject } from "@angular/core";
import { QuestionFieldsService } from "../../shared/question-fields.service";
import { StudyStoreService } from "../../core/study-store.service";
import { today } from "../../shared/study.models";

@Injectable({ providedIn: "root" })
export class DashboardService {
  private readonly fields = inject(QuestionFieldsService);
  private readonly store = inject(StudyStoreService);
  today = today();
  date = new Date();
  get slices() {
    let total = this.store.questions.length || 1,
      n = 0;
    return (
      "conic-gradient(" +
      this.fields.statuses
        .map((s, i) => {
          let start = n;
          n +=
            (100 * this.store.questions.filter((q) => q.status === s).length) /
            total;
          return (
            ["#dfe3f5", "#799afa", "#29b89a", "#f7ae50", "#6855df"][i] +
            " " +
            start +
            "% " +
            n +
            "%"
          );
        })
        .join(",") +
      ")"
    );
  }
  amount(s: string) {
    return this.store.questions.filter((q) => q.status === s).length;
  }

  progress: any[] = [];
  stats: any[] = [];
  recent: any[] = [];
  summary: any = {};
  constructor() {
    this.store.refreshed
      .pipe(takeUntilDestroyed())
      .subscribe(() => this.recalculate());
    if (this.store.loaded) this.recalculate();
  }
  private recalculate() {
    const qs = this.store.questions;
    this.recent = qs.slice(0, 5);
    const done = (q: any) =>
      ["COMPLETED", "INTERVIEW_READY"].includes(q.status);
    const count = qs.filter(done).length;
    const tests = this.store.data.tests.filter((t: any) => t.percent != null);
    this.stats = [
      ["Total questions", qs.length, "library", 2],
      ["Completed", count, "circle-check", 2],
      [
        "Need revision",
        qs.filter(
          (q) => q.status === "NEEDS_REVISION" || this.store.due.includes(q),
        ).length,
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
    this.progress = this.store
      .unique("technology")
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
      tests: this.store.data.tests.filter((t: any) =>
        ["SUBMITTED", "EVALUATED", "EXPIRED"].includes(t.status),
      ).length,
      average: tests.length
        ? Math.round(
            tests.reduce((a: number, t: any) => a + t.percent, 0) /
              tests.length,
          ) + "%"
        : "—",
    };
  }
}

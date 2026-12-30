import { Injectable, inject } from "@angular/core";
import { QuestionFieldsService } from "../../shared/question-fields.service";
import { StudyStoreService } from "../../core/study-store.service";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import { matches } from "../../shared/study.models";

@Injectable({ providedIn: "root" })
export class QuestionListService {
  private readonly fields = inject(QuestionFieldsService);
  private readonly store = inject(StudyStoreService);
  filtered: any[] = [];
  selected: number[] = [];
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
  views: any[] = JSON.parse(localStorage.getItem("views") || "[]");
  options(k: string): string[] {
    return k === "status"
      ? this.fields.statuses
      : k === "difficulty"
        ? this.fields.difficulties
        : k === "type"
          ? this.fields.types
          : k === "special"
            ? [
                "Important",
                "Unattempted",
                "Incorrect",
                "Recently added",
                "Due now",
              ]
            : this.store.unique(k);
  }
  bulk = "IN_PROGRESS";
  viewName = "";
  apply() {
    this.filtered = this.store.questions.filter((q) => matches(q, this.filter));
    this.pageIndex = 0;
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
  async bulkSave() {
    await this.store.change("questions/bulk-progress", "POST", {
      ids: this.selected,
      status: this.bulk,
    });
    this.selected = [];
  }
  get results() {
    return this.filtered.slice(
      this.pageIndex * this.size,
      (this.pageIndex + 1) * this.size,
    );
  }
  selectPage() {
    let rows = this.results.map((q) => q.id);
    this.selected = rows.every((id) => this.selected.includes(id))
      ? this.selected.filter((i) => !rows.includes(i))
      : [...new Set([...this.selected, ...rows])];
  }
  hasPage() {
    return (
      !!this.results.length &&
      this.results.every((q) => this.selected.includes(q.id))
    );
  }

  constructor() {
    this.store.refreshed.pipe(takeUntilDestroyed()).subscribe(() => {
      this.selected = this.selected.filter((id) =>
        this.store.questions.some((q) => q.id === id),
      );
      this.apply();
    });
  }
}

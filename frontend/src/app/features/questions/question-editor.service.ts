import { UiStateService } from "../../core/ui-state.service";
import { Injectable, inject } from "@angular/core";
import { ApiService } from "../../core/api.service";
import { QuestionListService } from "./question-list.service";
import { NavigationService } from "../../core/navigation.service";
import { StudyStoreService } from "../../core/study-store.service";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";

@Injectable({ providedIn: "root" })
export class QuestionEditorService {
  readonly ui = inject(UiStateService);
  private readonly api = inject(ApiService);
  private readonly list = inject(QuestionListService);
  private readonly navState = inject(NavigationService);
  private readonly store = inject(StudyStoreService);
  edit: any;
  detail: any;
  revealed = false;
  tab = 0;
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
          technology: this.list.filter.technology || "Core Java",
          module: this.list.filter.module || "",
          topic: this.list.filter.topic || "",
          difficulty: "UNSPECIFIED",
          type: "CONCEPTUAL",
          source: "Manual",
          status: "NOT_STARTED",
          confidence: 0,
        };
  }
  async saveQuestion(q: any) {
    const page = this.navState.page;
    const saved = await this.store.change(
      "questions" + (q.id ? "/" + q.id : ""),
      q.id ? "PUT" : "POST",
      q,
    );
    if (this.navState.page !== page || (this.edit !== q && this.detail !== q))
      return;
    this.edit = null;
    this.open(this.store.questions.find((x) => x.id === saved.id));
  }
  async archive(q: any) {
    if (confirm("Archive this question? Past tests will keep their copies.")) {
      await this.store.change("questions/" + q.id, "DELETE");
      this.detail = null;
    }
  }
  detailIndex = 0;
  async attemptsFor(q: any) {
    this.open(q);
    this.detail.history = await this.api.request(
      "questions/" + q.id + "/history",
    );
    this.ui.markForCheck();
  }
  async shortcut(q: any) {
    await this.store.change("questions/" + q.id + "/progress", "PATCH", {
      important: !q.important,
    });
  }

  constructor() {
    this.navState.navigated.pipe(takeUntilDestroyed()).subscribe(() => {
      this.detail = null;
      this.edit = null;
    });
  }
}

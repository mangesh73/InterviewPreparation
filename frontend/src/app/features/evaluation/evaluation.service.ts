import { Page } from "../../core/pages";
import { UiStateService } from "../../core/ui-state.service";
import { Injectable, inject } from "@angular/core";
import { ApiService } from "../../core/api.service";
import { PracticeService } from "../tests/practice.service";
import { NavigationService } from "../../core/navigation.service";
import { StudyStoreService } from "../../core/study-store.service";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";

@Injectable({ providedIn: "root" })
export class EvaluationService {
  readonly ui = inject(UiStateService);
  private readonly api = inject(ApiService);
  private readonly exam = inject(PracticeService);
  private readonly navState = inject(NavigationService);
  private readonly store = inject(StudyStoreService);
  testId = 0;
  json = "";
  preview: any;
  evaluate(id: number) {
    this.navState.go(Page.Evaluation);
    this.testId = id;
  }
  async evaluation(save = false) {
    let input;
    try {
      input = JSON.parse(this.json);
    } catch {
      this.ui.error = "Paste a complete JSON object.";
      return;
    }
    const r = await this.api.request(
      "tests/" + this.testId + "/evaluation" + (save ? "" : "/preview"),
      "POST",
      input,
    );
    if (save) {
      await this.exam.load(this.testId);
      this.ui.notify("Evaluation imported");
    } else this.preview = r;
  }
  async readFile(f: File) {
    if (f) {
      this.json = await f.text();
      this.preview = null;
      this.ui.markForCheck();
    }
  }
  get attempts() {
    return this.store.data.tests.filter((t: any) => t.status === "EVALUATED");
  }
  get selectedTest() {
    return this.store.data.tests.find((t: any) => t.id == this.testId);
  }

  constructor() {
    this.navState.navigated.pipe(takeUntilDestroyed()).subscribe((page) => {
      if (page === Page.Evaluation) {
        this.preview = null;
        this.json = "";
        this.testId = 0;
      }
    });
  }
}

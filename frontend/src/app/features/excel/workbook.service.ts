import { UiStateService } from "../../core/ui-state.service";
import { Injectable, inject } from "@angular/core";
import { ApiService } from "../../core/api.service";
import { StudyStoreService } from "../../core/study-store.service";

@Injectable({ providedIn: "root" })
export class WorkbookService {
  readonly ui = inject(UiStateService);
  private readonly api = inject(ApiService);
  private readonly store = inject(StudyStoreService);
  batch: any;
  update = false;
  notes = false;
  previewPage = 0;
  async upload(file: File) {
    if (!file) return;
    const body = new FormData();
    body.append("file", file);
    this.batch = await this.api.request("imports/excel/preview", "POST", body);
    this.previewPage = 0;
  }
  async confirmImport() {
    let r = await this.store.change(
      "imports/" + this.batch.id + "/confirm",
      "POST",
      { update: this.update, notes: this.notes },
    );
    this.batch = null;
    this.ui.notify(
      r.added +
        " added · " +
        r.updated +
        " updated · " +
        r.skipped +
        " skipped",
    );
  }
  fileName = "";
  duplicateCount(issue: string) {
    return this.batch.items.filter((r: any) =>
      issue === "invalid"
        ? r.issue && r.issue !== "Duplicate"
        : r.issue === issue,
    ).length;
  }
}

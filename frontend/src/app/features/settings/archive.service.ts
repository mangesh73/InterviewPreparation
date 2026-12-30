import { UiStateService } from "../../core/ui-state.service";
import { Injectable, inject } from "@angular/core";
import { ApiService } from "../../core/api.service";
import { StudyStoreService } from "../../core/study-store.service";

@Injectable({ providedIn: "root" })
export class ArchiveService {
  readonly ui = inject(UiStateService);
  private readonly api = inject(ApiService);
  private readonly store = inject(StudyStoreService);
  archives: any[] = [];
  async showArchive() {
    this.archives = await this.api.request("archive");
    this.ui.markForCheck();
  }
  async restore(id: number) {
    await this.store.change("questions/" + id + "/restore");
    await this.showArchive();
  }
}

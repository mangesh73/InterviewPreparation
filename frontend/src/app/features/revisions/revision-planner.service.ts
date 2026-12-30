import { Injectable, inject } from "@angular/core";
import { DashboardService } from "../dashboard/dashboard.service";
import { StudyStoreService } from "../../core/study-store.service";
import { today } from "../../shared/study.models";

@Injectable({ providedIn: "root" })
export class RevisionPlannerService {
  private readonly dashboard = inject(DashboardService);
  private readonly store = inject(StudyStoreService);
  revisionGroup = "Due now";
  get revisions() {
    return this.store.questions
      .filter(
        (q) =>
          q.due &&
          (this.revisionGroup === "Completed"
            ? q.completedRevision
            : !q.completedRevision &&
              (this.revisionGroup === "Due now"
                ? q.due <= this.dashboard.today
                : q.due > this.dashboard.today)),
      )
      .sort((a, b) => a.due.localeCompare(b.due));
  }
  async revision(q: any, path: string, method: string) {
    const r = this.store.data.revisions.find((x: any) => x.question === q.id);
    await this.store.change("revisions/" + r.id + path, method, { due: q.due });
  }
}

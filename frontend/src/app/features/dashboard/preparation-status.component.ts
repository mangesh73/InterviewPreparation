import { Component, inject } from "@angular/core";
import { DashboardService } from "./dashboard.service";
import { QuestionFieldsService } from "../../shared/question-fields.service";
import { NavigationService } from "../../core/navigation.service";
import { StudyStoreService } from "../../core/study-store.service";
@Component({
  styles: [":host { display: contents; }"],
  selector: "prep-preparation-status",
  imports: [],
  templateUrl: "./preparation-status.component.html",
})
export class PreparationStatusComponent {
  readonly dashboard = inject(DashboardService);
  readonly fields = inject(QuestionFieldsService);
  readonly navState = inject(NavigationService);
  readonly store = inject(StudyStoreService);
}

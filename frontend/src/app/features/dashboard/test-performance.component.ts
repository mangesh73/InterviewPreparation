import { Component, inject } from "@angular/core";
import { DashboardService } from "./dashboard.service";
import { PracticeService } from "../tests/practice.service";
import { QuestionFieldsService } from "../../shared/question-fields.service";
import { NavigationService } from "../../core/navigation.service";
import { StudyStoreService } from "../../core/study-store.service";
@Component({
  styles: [":host { display: contents; }"],
  selector: "prep-test-performance",
  imports: [],
  templateUrl: "./test-performance.component.html",
})
export class TestPerformanceComponent {
  readonly dashboard = inject(DashboardService);
  readonly exam = inject(PracticeService);
  readonly fields = inject(QuestionFieldsService);
  readonly navState = inject(NavigationService);
  readonly store = inject(StudyStoreService);
}

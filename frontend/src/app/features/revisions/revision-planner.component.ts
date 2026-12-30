import { Component, inject } from "@angular/core";
import { QuestionEditorService } from "../questions/question-editor.service";
import { DashboardService } from "../dashboard/dashboard.service";
import { PracticeService } from "../tests/practice.service";
import { RevisionPlannerService } from "./revision-planner.service";
import { CommonModule } from "@angular/common";
import { FormsModule } from "@angular/forms";

@Component({
  selector: "prep-revision-planner",
  imports: [CommonModule, FormsModule],
  templateUrl: "./revision-planner.component.html",
})
export class RevisionPlannerComponent {
  readonly cards = inject(QuestionEditorService);
  readonly dashboard = inject(DashboardService);
  readonly exam = inject(PracticeService);
  readonly planner = inject(RevisionPlannerService);
}

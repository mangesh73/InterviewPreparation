import { Component, inject } from "@angular/core";
import { QuestionEditorService } from "../questions/question-editor.service";
import { DashboardService } from "./dashboard.service";
import { NavigationService } from "../../core/navigation.service";
@Component({
  styles: [":host { display: contents; }"],
  selector: "prep-recent-questions",
  imports: [],
  templateUrl: "./recent-questions.component.html",
})
export class RecentQuestionsComponent {
  readonly cards = inject(QuestionEditorService);
  readonly dashboard = inject(DashboardService);
  readonly navState = inject(NavigationService);
}

import { Component, inject } from "@angular/core";
import { EvaluationService } from "./evaluation.service";
import { StudyStoreService } from "../../core/study-store.service";
import { FormsModule } from "@angular/forms";

@Component({
  selector: "prep-evaluation-import",
  imports: [FormsModule],
  templateUrl: "./evaluation-import.component.html",
})
export class EvaluationImportComponent {
  readonly grading = inject(EvaluationService);
  readonly store = inject(StudyStoreService);
}

import { Component, inject } from "@angular/core";
import { PracticeService } from "./practice.service";
import { QuestionFieldsService } from "../../shared/question-fields.service";
import { EvaluationService } from "../evaluation/evaluation.service";
import { SessionService } from "./session.service";
import { CommonModule } from "@angular/common";

@Component({
  selector: "prep-test-review",
  imports: [CommonModule],
  templateUrl: "./test-review.component.html",
})
export class TestReviewComponent {
  readonly exam = inject(PracticeService);
  readonly fields = inject(QuestionFieldsService);
  readonly grading = inject(EvaluationService);
  readonly session = inject(SessionService);
}

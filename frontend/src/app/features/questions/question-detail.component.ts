import { Component, inject } from "@angular/core";
import { QuestionEditorService } from "./question-editor.service";
import { PracticeService } from "../tests/practice.service";
import { QuestionFieldsService } from "../../shared/question-fields.service";
import { FormsModule } from "@angular/forms";
import { LucideAngularModule } from "lucide-angular";

@Component({
  selector: "prep-question-detail",
  imports: [FormsModule, LucideAngularModule],
  templateUrl: "./question-detail.component.html",
})
export class QuestionDetailComponent {
  readonly cards = inject(QuestionEditorService);
  readonly exam = inject(PracticeService);
  readonly fields = inject(QuestionFieldsService);
}

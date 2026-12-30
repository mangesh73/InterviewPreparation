import { UiStateService } from "../../core/ui-state.service";
import { Component, inject } from "@angular/core";
import { QuestionEditorService } from "./question-editor.service";
import { QuestionFieldsService } from "../../shared/question-fields.service";
import { QuestionListService } from "./question-list.service";
import { StudyStoreService } from "../../core/study-store.service";
import { FormsModule } from "@angular/forms";

@Component({
  selector: "prep-question-editor",
  imports: [FormsModule],
  templateUrl: "./question-editor.component.html",
})
export class QuestionEditorComponent {
  readonly ui = inject(UiStateService);
  readonly cards = inject(QuestionEditorService);
  readonly fields = inject(QuestionFieldsService);
  readonly list = inject(QuestionListService);
  readonly store = inject(StudyStoreService);
}

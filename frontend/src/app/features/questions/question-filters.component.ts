import { Component, inject } from "@angular/core";
import { FormsModule } from "@angular/forms";
import { QuestionEditorService } from "./question-editor.service";
import { QuestionFieldsService } from "../../shared/question-fields.service";
import { QuestionListService } from "./question-list.service";
import { NavigationService } from "../../core/navigation.service";
@Component({
  styles: [":host { display: contents; }"],
  selector: "prep-question-filters",
  imports: [FormsModule],
  templateUrl: "./question-filters.component.html",
})
export class QuestionFiltersComponent {
  readonly cards = inject(QuestionEditorService);
  readonly fields = inject(QuestionFieldsService);
  readonly list = inject(QuestionListService);
  readonly navState = inject(NavigationService);
}

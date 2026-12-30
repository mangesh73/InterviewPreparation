import { QuestionFiltersComponent } from "./question-filters.component";
import { Component, inject } from "@angular/core";
import { QuestionEditorService } from "./question-editor.service";
import { PracticeService } from "../tests/practice.service";
import { QuestionFieldsService } from "../../shared/question-fields.service";
import { QuestionListService } from "./question-list.service";
import { NavigationService } from "../../core/navigation.service";
import { CommonModule } from "@angular/common";
import { FormsModule } from "@angular/forms";
import { LucideAngularModule } from "lucide-angular";

@Component({
  selector: "prep-question-table",
  imports: [
    QuestionFiltersComponent,
    CommonModule,
    FormsModule,
    LucideAngularModule,
  ],
  templateUrl: "./question-table.component.html",
})
export class QuestionTableComponent {
  readonly cards = inject(QuestionEditorService);
  readonly exam = inject(PracticeService);
  readonly fields = inject(QuestionFieldsService);
  readonly list = inject(QuestionListService);
  readonly navState = inject(NavigationService);
}

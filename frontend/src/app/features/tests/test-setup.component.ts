import { UiStateService } from "../../core/ui-state.service";
import { Component, inject } from "@angular/core";
import { PracticeService } from "./practice.service";
import { QuestionFieldsService } from "../../shared/question-fields.service";
import { QuestionListService } from "../questions/question-list.service";
import { NavigationService } from "../../core/navigation.service";
import { FormsModule } from "@angular/forms";

@Component({
  selector: "prep-test-setup",
  imports: [FormsModule],
  templateUrl: "./test-setup.component.html",
})
export class TestSetupComponent {
  readonly ui = inject(UiStateService);
  readonly exam = inject(PracticeService);
  readonly fields = inject(QuestionFieldsService);
  readonly list = inject(QuestionListService);
  readonly navState = inject(NavigationService);
}

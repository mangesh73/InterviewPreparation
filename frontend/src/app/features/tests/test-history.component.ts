import { Component, inject } from "@angular/core";
import { PracticeService } from "./practice.service";
import { QuestionFieldsService } from "../../shared/question-fields.service";
import { NavigationService } from "../../core/navigation.service";
import { StudyStoreService } from "../../core/study-store.service";
import { CommonModule } from "@angular/common";

@Component({
  selector: "prep-test-history",
  imports: [CommonModule],
  templateUrl: "./test-history.component.html",
})
export class TestHistoryComponent {
  readonly exam = inject(PracticeService);
  readonly fields = inject(QuestionFieldsService);
  readonly navState = inject(NavigationService);
  readonly store = inject(StudyStoreService);
}

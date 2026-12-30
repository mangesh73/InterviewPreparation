import { Component, inject } from "@angular/core";
import { QuestionFieldsService } from "../../shared/question-fields.service";
import { ProjectsService } from "./projects.service";
import { StudyStoreService } from "../../core/study-store.service";
import { FormsModule } from "@angular/forms";

@Component({
  selector: "prep-project-list",
  imports: [FormsModule],
  templateUrl: "./project-list.component.html",
})
export class ProjectListComponent {
  readonly fields = inject(QuestionFieldsService);
  readonly projects = inject(ProjectsService);
  readonly store = inject(StudyStoreService);
}

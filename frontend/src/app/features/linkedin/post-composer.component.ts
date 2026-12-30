import { Component, inject } from "@angular/core";
import { FormsModule } from "@angular/forms";
import { LucideAngularModule } from "lucide-angular";
import { UiStateService } from "../../core/ui-state.service";
import { QuestionFieldsService } from "../../shared/question-fields.service";
import { InboxService } from "./inbox.service";
import { PostCategoryComponent } from "./post-category.component";
@Component({
  styleUrl: "./post-composer.component.scss",
  styles: [":host { display: contents; }"],
  selector: "prep-post-composer",
  imports: [FormsModule, LucideAngularModule, PostCategoryComponent],
  templateUrl: "./post-composer.component.html",
})
export class PostComposerComponent {
  readonly ui = inject(UiStateService);
  readonly fields = inject(QuestionFieldsService);
  readonly inbox = inject(InboxService);
}

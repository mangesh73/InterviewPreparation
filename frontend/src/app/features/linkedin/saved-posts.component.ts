import { PostComposerComponent } from "./post-composer.component";
import { PostAnswersComponent } from "./post-answers.component";
import { PostCategoryComponent } from "./post-category.component";
import { UiStateService } from "../../core/ui-state.service";
import { Component, inject } from "@angular/core";
import { InboxService } from "./inbox.service";
import { FormsModule } from "@angular/forms";

@Component({
  styleUrl: "./saved-posts.component.scss",
  selector: "prep-saved-posts",
  imports: [
    PostComposerComponent,
    PostAnswersComponent,
    PostCategoryComponent,
    FormsModule,
  ],
  templateUrl: "./saved-posts.component.html",
})
export class SavedPostsComponent {
  readonly ui = inject(UiStateService);
  readonly inbox = inject(InboxService);
}

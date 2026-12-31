import { AnswerMarkdownPipe } from "./answer-markdown.pipe";
import { Component, inject, Input } from "@angular/core";
import { FormsModule } from "@angular/forms";
import { UiStateService } from "../../core/ui-state.service";
import { InboxService } from "./inbox.service";
import type { Row } from "../../shared/study.models";
@Component({
  styleUrl: "./post-answers.component.scss",
  styles: [":host { display: contents; }"],
  selector: "prep-post-answers",
  imports: [AnswerMarkdownPipe, FormsModule],
  templateUrl: "./post-answers.component.html",
})
export class PostAnswersComponent {
  @Input({ required: true }) post!: Row;
  readonly ui = inject(UiStateService);
  readonly inbox = inject(InboxService);
}

import { Component, inject, Input } from "@angular/core";
import { FormsModule } from "@angular/forms";
import { UiStateService } from "../../core/ui-state.service";
import { InboxService } from "./inbox.service";
import type { Row } from "../../shared/study.models";
@Component({
  styleUrl: "./post-category.component.scss",
  styles: [":host { display: contents; }"],
  selector: "prep-post-category",
  imports: [FormsModule],
  templateUrl: "./post-category.component.html",
})
export class PostCategoryComponent {
  @Input({ required: true }) post!: Row;
  readonly ui = inject(UiStateService);
  readonly inbox = inject(InboxService);
}

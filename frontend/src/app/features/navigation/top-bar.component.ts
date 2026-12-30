import { Component, inject } from "@angular/core";
import { QuestionEditorService } from "../questions/question-editor.service";
import { NavigationService } from "../../core/navigation.service";
import { SessionService } from "../tests/session.service";
import { FormsModule } from "@angular/forms";
import { LucideAngularModule } from "lucide-angular";

@Component({
  styles: [":host { display: contents; }"],
  selector: "prep-top-bar",
  imports: [FormsModule, LucideAngularModule],
  templateUrl: "./top-bar.component.html",
})
export class TopBarComponent {
  readonly cards = inject(QuestionEditorService);
  readonly navState = inject(NavigationService);
  readonly session = inject(SessionService);
}

import { Component, inject } from "@angular/core";
import { PracticeService } from "./practice.service";
import { SessionService } from "./session.service";
import { FormsModule } from "@angular/forms";
import { LucideAngularModule } from "lucide-angular";

@Component({
  selector: "prep-active-test",
  imports: [FormsModule, LucideAngularModule],
  templateUrl: "./active-test.component.html",
})
export class ActiveTestComponent {
  readonly exam = inject(PracticeService);
  readonly session = inject(SessionService);
}

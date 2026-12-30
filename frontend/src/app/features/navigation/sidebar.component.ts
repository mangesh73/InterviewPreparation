import { Component, inject } from "@angular/core";
import { NavigationService } from "../../core/navigation.service";
import { SessionService } from "../tests/session.service";
import { StudyStoreService } from "../../core/study-store.service";
import { LucideAngularModule } from "lucide-angular";

@Component({
  styles: [":host { display: contents; }"],
  selector: "prep-sidebar",
  imports: [LucideAngularModule],
  templateUrl: "./sidebar.component.html",
})
export class SidebarComponent {
  readonly navState = inject(NavigationService);
  readonly session = inject(SessionService);
  readonly store = inject(StudyStoreService);
}

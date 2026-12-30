import { Component, inject } from "@angular/core";
import { LucideAngularModule } from "lucide-angular";
import { DashboardService } from "./dashboard.service";
import { NavigationService } from "../../core/navigation.service";
@Component({
  styles: [":host { display: contents; }"],
  selector: "prep-technology-progress",
  imports: [LucideAngularModule],
  templateUrl: "./technology-progress.component.html",
})
export class TechnologyProgressComponent {
  readonly dashboard = inject(DashboardService);
  readonly navState = inject(NavigationService);
}

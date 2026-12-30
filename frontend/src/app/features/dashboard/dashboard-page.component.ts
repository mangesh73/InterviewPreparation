import { TestPerformanceComponent } from "./test-performance.component";
import { RecentQuestionsComponent } from "./recent-questions.component";
import { PreparationStatusComponent } from "./preparation-status.component";
import { TechnologyProgressComponent } from "./technology-progress.component";
import { Component, inject } from "@angular/core";
import { DashboardService } from "./dashboard.service";
import { PracticeService } from "../tests/practice.service";
import { NavigationService } from "../../core/navigation.service";
import { StudyStoreService } from "../../core/study-store.service";
import { CommonModule } from "@angular/common";
import { LucideAngularModule } from "lucide-angular";

@Component({
  styles: [":host { display: contents; }"],
  selector: "prep-dashboard-page",
  imports: [
    TestPerformanceComponent,
    RecentQuestionsComponent,
    PreparationStatusComponent,
    TechnologyProgressComponent,
    CommonModule,
    LucideAngularModule,
  ],
  templateUrl: "./dashboard-page.component.html",
})
export class DashboardPageComponent {
  readonly dashboard = inject(DashboardService);
  readonly exam = inject(PracticeService);
  readonly navState = inject(NavigationService);
  readonly store = inject(StudyStoreService);
}

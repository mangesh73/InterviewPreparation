import { UiStateService } from "./core/ui-state.service";
import { ChangeDetectorRef } from "@angular/core";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import { Component, inject, HostListener } from "@angular/core";
import { QuestionEditorService } from "./features/questions/question-editor.service";
import { PracticeService } from "./features/tests/practice.service";
import { NavigationService } from "./core/navigation.service";
import { RoadmapService } from "./features/roadmap/roadmap.service";
import { ProjectsService } from "./features/projects/projects.service";
import { SessionService } from "./features/tests/session.service";
import { StudyStoreService } from "./core/study-store.service";
import { QuestionEditorComponent } from "./features/questions/question-editor.component";
import { QuestionDetailComponent } from "./features/questions/question-detail.component";
import { DashboardPageComponent } from "./features/dashboard/dashboard-page.component";
import { LearningRoadmapComponent } from "./features/roadmap/learning-roadmap.component";
import { SavedPostsComponent } from "./features/linkedin/saved-posts.component";
import { TestSetupComponent } from "./features/tests/test-setup.component";
import { ActiveTestComponent } from "./features/tests/active-test.component";
import { TestReviewComponent } from "./features/tests/test-review.component";
import { TestHistoryComponent } from "./features/tests/test-history.component";
import { EvaluationImportComponent } from "./features/evaluation/evaluation-import.component";
import { RevisionPlannerComponent } from "./features/revisions/revision-planner.component";
import { ProjectListComponent } from "./features/projects/project-list.component";
import { WorkbookImportComponent } from "./features/excel/workbook-import.component";
import { SettingsPageComponent } from "./features/settings/settings-page.component";
import { QuestionTableComponent } from "./features/questions/question-table.component";
import { SidebarComponent } from "./features/navigation/sidebar.component";
import { TopBarComponent } from "./features/navigation/top-bar.component";
import { MatProgressBarModule } from "@angular/material/progress-bar";

@Component({
  selector: "prep-root",
  imports: [
    QuestionEditorComponent,
    QuestionDetailComponent,
    DashboardPageComponent,
    LearningRoadmapComponent,
    SavedPostsComponent,
    TestSetupComponent,
    ActiveTestComponent,
    TestReviewComponent,
    TestHistoryComponent,
    EvaluationImportComponent,
    RevisionPlannerComponent,
    ProjectListComponent,
    WorkbookImportComponent,
    SettingsPageComponent,
    QuestionTableComponent,
    SidebarComponent,
    TopBarComponent,
    MatProgressBarModule,
  ],
  templateUrl: "./app.component.html",
})
export class AppComponent {
  readonly ui = inject(UiStateService);
  readonly cards = inject(QuestionEditorService);
  readonly exam = inject(PracticeService);
  readonly navState = inject(NavigationService);
  readonly outline = inject(RoadmapService);
  readonly projects = inject(ProjectsService);
  readonly session = inject(SessionService);
  readonly store = inject(StudyStoreService);
  async init() {
    await this.store.refresh();
    let last = this.store.data.tests.find((t: any) => t.status === "ACTIVE");
    if (last) await this.exam.load(last.id);
    else this.navState.route();
  }
  constructor() {
    const view = inject(ChangeDetectorRef);
    this.ui.updates
      .pipe(takeUntilDestroyed())
      .subscribe(() => view.markForCheck());
    this.init();
  }
  @HostListener("window:popstate") pop() {
    this.navState.route();
  }
  @HostListener("window:beforeunload", ["$event"]) unload(
    e: BeforeUnloadEvent,
  ) {
    if (this.session.pending || this.session.writing) e.preventDefault();
  }
  @HostListener("window:keydown", ["$event"]) key(e: KeyboardEvent) {
    if (
      e.code === "Space" &&
      this.cards.detail &&
      !this.cards.edit &&
      !["INPUT", "TEXTAREA", "SELECT", "BUTTON"].includes(
        (e.target as HTMLElement).tagName,
      )
    ) {
      e.preventDefault();
      this.cards.revealed = !this.cards.revealed;
    }
    if (e.key === "Escape") {
      if (this.cards.edit) this.cards.edit = null;
      else this.cards.detail = null;
    }
  }
}

import { Injectable, inject } from "@angular/core";
import { PracticeService } from "../tests/practice.service";
import { NavigationService } from "../../core/navigation.service";
import { StudyStoreService } from "../../core/study-store.service";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";

@Injectable({ providedIn: "root" })
export class ProjectsService {
  private readonly exam = inject(PracticeService);
  private readonly navState = inject(NavigationService);
  private readonly store = inject(StudyStoreService);
  projectFields = [
    "name",
    "requirements",
    "architecture",
    "technologies",
    "responsibilities",
    "challenges",
    "decisions",
    "alternatives",
    "star",
    "cto",
    "followUp",
    "notes",
  ];
  project: any;
  async saveProject() {
    await this.store.change(
      "projects" + (this.project.id ? "/" + this.project.id : ""),
      this.project.id ? "PUT" : "POST",
      this.project,
    );
    this.project = null;
  }
  practiceLinked(p: any) {
    this.exam.practice(
      this.store.questions.filter((q) => p.questions.includes(q.id)),
    );
    this.exam.config.title = p.name;
    this.exam.config.format = "Project";
  }

  constructor() {
    this.navState.navigated.pipe(takeUntilDestroyed()).subscribe(() => {
      this.project = null;
    });
  }
}

import { UiStateService } from "../../core/ui-state.service";
import { Injectable, inject } from "@angular/core";
import { QuestionEditorService } from "../questions/question-editor.service";
import { ApiService } from "../../core/api.service";
import { NavigationService } from "../../core/navigation.service";
import { StudyStoreService } from "../../core/study-store.service";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import { Row } from "../../shared/study.models";
import { buildRoadmap, Lesson } from "./roadmap";

@Injectable({ providedIn: "root" })
export class RoadmapService {
  readonly ui = inject(UiStateService);
  private readonly cards = inject(QuestionEditorService);
  private readonly api = inject(ApiService);
  private readonly navState = inject(NavigationService);
  private readonly store = inject(StudyStoreService);
  expanded = new Set<number>();
  async node(parent: any, id?: number, name = "") {
    const value = prompt("Name", name)?.trim();
    if (!value) return;
    let path =
      parent == null
        ? "technologies"
        : this.store.technologies.some((t) => t.id === parent)
          ? "modules"
          : "topics";
    await this.store.change(path + (id ? "/" + id : ""), id ? "PUT" : "POST", {
      name: value,
      parent,
    });
  }
  roadmap: Lesson[] = [];
  roadmapSearch = "";
  roadmapStatus = "";
  savingTopic: number | null = null;
  async toggleTopic(topic: Lesson, completed: boolean) {
    if (this.savingTopic !== null) return;
    this.savingTopic = topic.id;
    const versions = Object.fromEntries(
      topic.allQuestions.map((q) => [q.id, q.version]),
    );
    try {
      await this.api.request("topics/" + topic.id + "/completion", "PUT", {
        completed,
        versions,
      });
      await this.store.refresh();
      this.ui.notify(topic.name + (completed ? " completed" : " reopened"));
    } catch {
      // The request helper has already displayed the server error.
      this.ui.markForCheck();
    } finally {
      this.savingTopic = null;
      this.ui.markForCheck();
    }
  }
  updateRoadmap() {
    this.roadmap = buildRoadmap(
      this.store.data.nodes,
      this.store.questions,
      this.roadmapSearch,
      this.roadmapStatus,
    );
  }
  toggleBranch(id: number) {
    if (this.roadmapSearch || this.roadmapStatus) {
      this.expanded = new Set(this.roadmap.map((t) => t.id));
      this.roadmapSearch = this.roadmapStatus = "";
      this.updateRoadmap();
    }
    if (this.expanded.has(id)) this.expanded.delete(id);
    else this.expanded.add(id);
  }

  study(rows: Row[]) {
    this.navState.bank({ id: rows.map((q) => q.id) });
  }
  quickQuestion(technology: string, module: string, topic: string) {
    this.cards.create();
    Object.assign(this.cards.edit, { technology, module, topic });
  }
  activeTech = "";
  count(name: string) {
    return this.store.questions.filter((q) => q.technology === name).length;
  }
  childrenCount(name: string, m: string) {
    return this.store.questions.filter(
      (q) => q.technology === name && q.module === m,
    ).length;
  }

  constructor() {
    this.store.refreshed
      .pipe(takeUntilDestroyed())
      .subscribe(() => this.updateRoadmap());
    if (this.store.loaded) this.updateRoadmap();
  }
}

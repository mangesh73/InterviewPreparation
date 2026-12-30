import { UiStateService } from "./ui-state.service";
import { Injectable, inject } from "@angular/core";
import { ApiService } from "./api.service";
import { Subject } from "rxjs";
import { matches, type Row } from "../shared/study.models";

@Injectable({ providedIn: "root" })
export class StudyStoreService {
  readonly ui = inject(UiStateService);
  private readonly api = inject(ApiService);
  readonly refreshed = new Subject<void>();
  loaded = false;
  data: any = {
    nodes: [],
    projects: [],
    tests: [],
    questions: [],
    revisions: [],
    inbox: [],
  };
  questions: any[] = [];
  technologies: any[] = [];
  due: any[] = [];
  unique(k: string, rows = this.questions): string[] {
    return [...new Set<string>(rows.map((q) => q[k]).filter(Boolean))].sort();
  }
  children(id: any) {
    return this.data.nodes.filter((n: any) => n.parent === id);
  }
  choicesFor(r: Row, k: string): string[] {
    if (!["technology", "module", "topic"].includes(k)) return [];
    let parent = null;
    for (const field of ["technology", "module", "topic"]) {
      const list = this.children(parent);
      if (field === k) return list.map((n: Row) => n.name);
      const node = list.find((n: Row) => n.name === r[field]);
      if (!node) return [];
      parent = node.id;
    }
    return [];
  }
  async refresh() {
    this.data = await this.api.request("dashboard");

    this.questions = this.data.questions;

    this.technologies = this.children(null);
    const qs = this.questions;
    this.due = qs
      .filter((q) => matches(q, { special: "Due now" }))
      .sort((a, b) => a.due.localeCompare(b.due));
    this.refreshed.next();
    this.loaded = true;
    this.ui.markForCheck();
  }
  async change(path: string, method = "POST", body: any = {}, msg = "Saved") {
    let r = await this.api.request(path, method, body);
    await this.refresh();
    this.ui.notify(msg);
    return r;
  }
}

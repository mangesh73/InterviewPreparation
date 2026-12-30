import { Component, HostListener, importProvidersFrom } from "@angular/core";
import { bootstrapApplication } from "@angular/platform-browser";
import { provideHttpClient } from "@angular/common/http";
import { CommonModule } from "@angular/common";
import { FormsModule, ReactiveFormsModule } from "@angular/forms";
import { MatProgressBarModule } from "@angular/material/progress-bar";
import {
  LucideAngularModule,
  LayoutDashboard,
  Map,
  Library,
  Linkedin,
  Star,
  ClipboardPenLine,
  History,
  FileJson,
  CalendarClock,
  FolderKanban,
  Sheet,
  Settings,
  PanelLeft,
  Search,
  Sun,
  Moon,
  Plus,
  ChevronRight,
  ArrowRight,
  CalendarDays,
  BookOpen,
  CircleCheck,
  GraduationCap,
  Upload,
  Download,
  Ellipsis,
  ChevronLeft,
  X,
  Flag,
  CodeXml,
  Layers,
  Play,
  Trash2,
  Pencil,
  Check,
  ListFilter,
  RotateCw,
  Clock,
  ArrowUpRight,
  FileText,
  Database,
  ChevronDown,
  BookOpenCheck,
} from "lucide-angular";
import { Workspace } from "./app/workspace";
const icons = {
  LayoutDashboard,
  Map,
  Library,
  Linkedin,
  Star,
  ClipboardPenLine,
  History,
  FileJson,
  CalendarClock,
  FolderKanban,
  Sheet,
  Settings,
  PanelLeft,
  Search,
  Sun,
  Moon,
  Plus,
  ChevronRight,
  ArrowRight,
  CalendarDays,
  BookOpen,
  CircleCheck,
  GraduationCap,
  Upload,
  Download,
  Ellipsis,
  ChevronLeft,
  X,
  Flag,
  CodeXml,
  Layers,
  Play,
  Trash2,
  Pencil,
  Check,
  ListFilter,
  RotateCw,
  Clock,
  ArrowUpRight,
  FileText,
  Database,
  ChevronDown,
  BookOpenCheck,
};
@Component({
  selector: "prep-root",
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    LucideAngularModule,
    MatProgressBarModule,
  ],
  templateUrl: "./app/home.html",
})
class Hub extends Workspace {
  archives: any[] = [];
  async showArchive() {
    this.archives = await this.api("archive");
    this.cd.markForCheck();
  }
  async restore(id: number) {
    await this.change("questions/" + id + "/restore");
    await this.showArchive();
  }
  search = "";
  adding = false;
  detailIndex = 0;
  fileName = "";
  activeTech = "";
  confirming = false;
  constructor() {
    super();
    this.init();
  }
  @HostListener("window:popstate") pop() {
    this.route();
  }
  @HostListener("window:beforeunload", ["$event"]) unload(
    e: BeforeUnloadEvent,
  ) {
    if (this.pending || this.writing) e.preventDefault();
  }
  @HostListener("window:keydown", ["$event"]) key(e: KeyboardEvent) {
    if (
      e.code === "Space" &&
      this.detail &&
      !this.edit &&
      !["INPUT", "TEXTAREA", "SELECT", "BUTTON"].includes(
        (e.target as HTMLElement).tagName,
      )
    ) {
      e.preventDefault();
      this.revealed = !this.revealed;
    }
    if (e.key === "Escape") {
      if (this.edit) this.edit = null;
      else this.detail = null;
    }
  }
  theme() {
    this.dark = !this.dark;
    localStorage.setItem("theme", this.dark ? "dark" : "light");
  }
  runSearch() {
    if (this.active) return;
    this.bank({ search: this.search });
    this.search = "";
  }
  count(name: string) {
    return this.questions.filter((q) => q.technology === name).length;
  }
  childrenCount(name: string, m: string) {
    return this.questions.filter((q) => q.technology === name && q.module === m)
      .length;
  }
  get results() {
    return this.filtered.slice(
      this.pageIndex * this.size,
      (this.pageIndex + 1) * this.size,
    );
  }
  get flagged() {
    return this.test.questions.filter((q: any) => q.review).length;
  }
  get revisions() {
    return this.questions
      .filter(
        (q) =>
          q.due &&
          (this.revisionGroup === "Completed"
            ? q.completedRevision
            : !q.completedRevision &&
              (this.revisionGroup === "Due now"
                ? q.due <= this.today
                : q.due > this.today)),
      )
      .sort((a, b) => a.due.localeCompare(b.due));
  }
  get attempts() {
    return this.data.tests.filter((t: any) => t.status === "EVALUATED");
  }
  get selectedTest() {
    return this.data.tests.find((t: any) => t.id == this.testId);
  }
  get slices() {
    let total = this.questions.length || 1,
      n = 0;
    return (
      "conic-gradient(" +
      this.statuses
        .map((s, i) => {
          let start = n;
          n +=
            (100 * this.questions.filter((q) => q.status === s).length) / total;
          return (
            ["#dfe3f5", "#799afa", "#29b89a", "#f7ae50", "#6855df"][i] +
            " " +
            start +
            "% " +
            n +
            "%"
          );
        })
        .join(",") +
      ")"
    );
  }
  amount(s: string) {
    return this.questions.filter((q) => q.status === s).length;
  }
  selectPage() {
    let rows = this.results.map((q) => q.id);
    this.selected = rows.every((id) => this.selected.includes(id))
      ? this.selected.filter((i) => !rows.includes(i))
      : [...new Set([...this.selected, ...rows])];
  }
  hasPage() {
    return (
      !!this.results.length &&
      this.results.every((q) => this.selected.includes(q.id))
    );
  }
  duplicateCount(issue: string) {
    return this.batch.items.filter((r: any) =>
      issue === "invalid"
        ? r.issue && r.issue !== "Duplicate"
        : r.issue === issue,
    ).length;
  }
  async attemptsFor(q: any) {
    this.open(q);
    this.detail.history = await this.api("questions/" + q.id + "/history");
    this.cd.markForCheck();
  }
  async revision(q: any, path: string, method: string) {
    const r = this.data.revisions.find((x: any) => x.question === q.id);
    await this.change("revisions/" + r.id + path, method, { due: q.due });
  }
  async shortcut(q: any) {
    await this.change("questions/" + q.id + "/progress", "PATCH", {
      important: !q.important,
    });
  }
  practiceLinked(p: any) {
    this.practice(this.questions.filter((q) => p.questions.includes(q.id)));
    this.config.title = p.name;
    this.config.format = "Project";
  }
  async resumeTest() {
    const t = this.data.tests.find((t: any) => t.status === "ACTIVE");
    if (t) await this.load(t.id);
    else if (this.due.length) this.practice(this.due.slice(0, 10));
    else this.bank({ special: "Unattempted" });
  }
}
bootstrapApplication(Hub, {
  providers: [
    provideHttpClient(),
    importProvidersFrom(LucideAngularModule.pick(icons)),
  ],
});

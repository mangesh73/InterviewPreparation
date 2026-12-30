import { Page } from "../../core/pages";
import { UiStateService } from "../../core/ui-state.service";
import { Injectable, inject } from "@angular/core";
import { ApiService } from "../../core/api.service";
import { NavigationService } from "../../core/navigation.service";
import { StudyStoreService } from "../../core/study-store.service";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import { Row } from "../../shared/study.models";

@Injectable({ providedIn: "root" })
export class InboxService {
  readonly ui = inject(UiStateService);
  private readonly api = inject(ApiService);
  private readonly navState = inject(NavigationService);
  private readonly store = inject(StudyStoreService);
  savedSearch = "";
  categoryFilter: string | null = null;
  customCategory = new WeakSet<Row>();
  emptyCategory(p: Row) {
    if (!this.customCategory.has(p)) return false;
    const name = this.categoryDrafts.get(p)?.trim().toLowerCase();
    return !name || name === "uncategorized";
  }
  resetCategory(p: Row) {
    this.categoryDrafts.delete(p);
    this.customCategory.delete(p);
  }
  categoryDrafts = new WeakMap<Row, string>();
  readonly defaultCategories = [
    "Java Backend",
    "System Design",
    "Frontend",
    "Databases",
    "DevOps",
    "Behavioral",
  ];
  postCategories: string[] = this.defaultCategories;
  refreshCategories() {
    const names = new Map<string, string>();
    for (const name of [
      ...this.defaultCategories,
      ...this.store.data.inbox.map((p: Row) => p.category),
    ]) {
      if (name && !names.has(name.toLowerCase()))
        names.set(name.toLowerCase(), name);
    }
    this.postCategories = Array.from(names.values());
  }
  postCategory(p: Row): string {
    return (
      this.postCategories.find(
        (k) => k.toLowerCase() === p.category?.toLowerCase(),
      ) ?? ""
    );
  }
  setCategory(p: Row, category: string) {
    if (category === this.postCategory(p)) this.categoryDrafts.delete(p);
    else this.categoryDrafts.set(p, category);
  }
  chosenCategory(p: Row) {
    const name = (this.categoryDrafts.get(p) ?? p.category ?? "")
      .trim()
      .replace(/\s+/g, " ");
    return (
      this.postCategories.find((k) => k.toLowerCase() === name.toLowerCase()) ??
      name
    );
  }
  async saveCategory(p: Row) {
    if (this.ui.busy || this.emptyCategory(p) || !this.categoryDrafts.has(p))
      return;
    const { category } = await this.api.request(
      "linkedin/inbox/" + p.id + "/category",
      "PUT",
      { category: this.chosenCategory(p) },
    );
    p.category = category;
    this.resetCategory(p);
    const saved = this.store.data.inbox.find((v: Row) => v.id === p.id);
    if (saved) saved.category = category;
    this.refreshCategories();
    if (this.categoryFilter !== null)
      this.categoryFilter = this.postCategory(p);
    this.ui.notify("Category saved");
    this.ui.markForCheck();
  }
  latestPost = 0;
  optionsForPost(k: string) {
    return this.store.choicesFor(this.post, k);
  }
  post: Row = {
    raw: "",
    category: "",
    technology: "",
    module: "",
    topic: "",
    difficulty: "UNSPECIFIED",
  };
  pasteFor(technology: string, module: string, topic: string) {
    if (
      this.post.raw.trim() &&
      !confirm("Assign the current paste to " + topic + "?")
    )
      return;
    this.navState.go(Page.Inbox);
    Object.assign(this.post, { technology, module, topic });
  }
  get savedPosts() {
    const search = this.savedSearch.trim().toLowerCase();
    return this.store.data.inbox.filter((p: Row) => {
      if (
        this.categoryFilter !== null &&
        (p.category || "").toLowerCase() !== this.categoryFilter.toLowerCase()
      )
        return false;
      return (
        !search ||
        [
          p.category,
          p.raw,
          p.answerText,
          p.company,
          p.technology,
          p.module,
          p.topic,
          ...p.items.map((item: Row) => item.question),
        ].some((v) => v?.toLowerCase().includes(search))
      );
    });
  }
  async addPost() {
    if (!this.post.raw.trim() || this.ui.busy || this.emptyCategory(this.post))
      return;
    const payload = {
      ...this.post,
      category: this.chosenCategory(this.post),
      raw: this.post.raw,
      technology: this.post.technology?.trim() || "Unsorted",
      module: this.post.module?.trim() || "Community",
      topic: this.post.topic?.trim() || "General",
    };
    const saved = await this.api.request("linkedin/inbox", "POST", payload);
    this.post.raw = "";
    this.resetCategory(this.post);
    this.post.category = "";
    this.categoryFilter = null;
    this.savedSearch = "";
    this.latestPost = saved.id;
    await this.store.refresh();
    this.ui.notify("Post saved");
  }
  async importSavedPost(post: Row) {
    if (this.ui.busy || post.approved) return;
    await this.store.change(
      "linkedin/inbox/" + post.id + "/approve",
      "POST",
      {},
      "Added to Question Bank",
    );
  }
  // One free-form answer for the original post, independent of import rows.
  answerDrafts = new Map<number, string>();
  async savePostAnswers(post: Row) {
    const text = this.answerDrafts.get(post.id);
    if (this.ui.busy || text === undefined) return;
    const result = await this.api.request(
      "linkedin/inbox/" + post.id + "/answers",
      "PUT",
      {
        version: post.answerVersion ?? 0,
        text,
      },
    );
    const saved = this.store.data.inbox.find((p: Row) => p.id === post.id);
    Object.assign(post, result);
    if (saved) Object.assign(saved, result);
    this.answerDrafts.delete(post.id);
    this.ui.notify("Answers saved");
    this.ui.markForCheck();
  }

  adding = false;

  constructor() {
    this.store.refreshed
      .pipe(takeUntilDestroyed())
      .subscribe(() => this.refreshCategories());
    if (this.store.loaded) this.refreshCategories();
  }
}

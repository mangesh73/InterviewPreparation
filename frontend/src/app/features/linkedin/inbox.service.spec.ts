import { describe, it, expect } from "vitest";
import { StudyStoreService } from "../../core/study-store.service";
import { InboxService } from "./inbox.service";
import { TestBed } from "@angular/core/testing";
import { provideHttpClient } from "@angular/common/http";
describe("Saved post categories", () => {
  it("combines search with category, including older posts and reused custom labels", () => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient()],
    });
    const w = TestBed.inject(InboxService);
    const item = {
      question: "Search me",
    };
    TestBed.inject(StudyStoreService).data.inbox = [
      { items: [item] },
      {
        category: "Java Backend",
        items: [item],
        answerText: "Keep a project example\nExplain the trade-off",
      },
      { category: "New subject", items: [item] },
    ];
    w.refreshCategories();
    w.categoryFilter = "";
    expect(w.savedPosts).toEqual([
      TestBed.inject(StudyStoreService).data.inbox[0],
    ]);
    w.categoryFilter = "Java Backend";
    w.savedSearch = "project example";
    expect(w.savedPosts).toEqual([
      TestBed.inject(StudyStoreService).data.inbox[1],
    ]);
    w.savedSearch = "irrelevant";
    expect(w.savedPosts).toHaveLength(0);
    w.categoryDrafts.set(w.post, "  new   SUBJECT  ");
    expect(w.chosenCategory(w.post)).toEqual("New subject");
  });
});

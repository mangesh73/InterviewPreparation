import { buildRoadmap } from "./roadmap";
import { describe, it, expect, vi, afterEach } from "vitest";
import { matches, today, Workspace } from "./workspace";
import { TestBed } from "@angular/core/testing";
import { provideHttpClient } from "@angular/common/http";
import { ChangeDetectorRef } from "@angular/core";
describe("practice", () => {
  afterEach(() => vi.useRealTimers());
  it("combines technology, normalized search and important", () => {
    const q = {
      technology: "Angular",
      question: "What is RxJS?",
      important: true,
    };
    expect(
      matches(q, {
        technology: ["JavaScript", "Angular"],
        search: "rxJS",
        special: "Important",
      }),
    ).toBe(true);
    expect(
      matches(q, { technology: ["JavaScript"], special: "Important" }),
    ).toBe(false);
  });
  it("keeps completed revisions out of the queue", () => {
    expect(
      matches(
        { due: today(), completedRevision: true },
        { special: "Due now" },
      ),
    ).toBe(false);
    expect(matches({ due: today() }, { special: "Due now" })).toBe(true);
  });
  function workspace() {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        { provide: ChangeDetectorRef, useValue: { markForCheck() {} } },
      ],
    });
    return TestBed.runInInjectionContext(() => new Workspace());
  }
  it("keeps a draft pending after an unsuccessful save", async () => {
    const m = workspace();
    m.test = {
      id: 1,
      status: "ACTIVE",
      questions: [{ testQuestionId: "1", version: 0, answer: "draft" }],
    };
    m.api = vi
      .fn()
      .mockRejectedValueOnce(Error("offline"))
      .mockResolvedValueOnce({ version: 1 });
    m.changed();
    await expect(m.flush()).rejects.toThrow();
    expect(m.pending).toBe(true);
    await m.flush();
    expect(m.current.version).toBe(1);
  });
  it("requires JSON during preview", async () => {
    const m = workspace();
    m.json = "{";
    await m.evaluation();
    expect(m.error).toMatch(/JSON/);
  });
  it("uses the persisted deadline and server offset", () => {
    const m = workspace();
    m.test = { status: "ACTIVE", deadline: Date.now() + 92000 };
    m.offset = 1000;
    m.tick();
    expect(m.timer).toBe("1:31");
  });
});

describe("roadmap", () => {
  const nodes = ["Core Java", "OOP", "Polymorphism"].map((name, i) => ({
    name,
    id: i + 1,
    parent: i || null,
  }));
  const q = {
    id: 1,
    technology: "Core Java",
    module: "Core Java and JVM",
    sourceId: "Q001",
    source: "Excel",
    topic: "Core Java and JVM",
    question: "What are the four OOP principles?",
    status: "COMPLETED",
  };
  it("keeps matched descendants in progress totals without moving imported questions", () => {
    const [tech] = buildRoadmap(nodes, [q], "OOP");
    expect(tech.questions).toEqual([q]);
    expect(tech.done).toEqual(1);
    expect(tech.children[0].children[0].questions[0].module).toBe(q.module);
    expect(buildRoadmap(nodes, [q], "OOP", "NOT_STARTED")).toHaveLength(0);
  });
  it("offers outline topics without inventing questions", () => {
    expect(
      buildRoadmap(nodes, [], "polymorphism")[0].children[0].children[0]
        .questions,
    ).toEqual([]);
    expect(buildRoadmap(nodes, [], "irrelevant")).toEqual([]);
  });
  it("uses all linked questions for completion even when one status is visible", () => {
    const remaining = { ...q, id: 2, status: "IN_PROGRESS" };
    const [tech] = buildRoadmap(nodes, [q, remaining], "", "COMPLETED");
    const topic = tech.children[0].children[0];
    expect(topic.questions).toEqual([q]);
    expect(topic.allQuestions).toEqual([q, remaining]);
    expect(topic.complete).toBe(false);
    expect(topic.partial).toBe(true);
  });
  it("keeps completed outlines in the completed filter and counts interview-ready cards", () => {
    const marked = nodes.map((n) => ({ ...n, completed: true }));
    expect(
      buildRoadmap(marked, [], "", "COMPLETED")[0].children[0].completedTopics,
    ).toBe(1);
    expect(buildRoadmap(marked, [], "", "NOT_STARTED")).toEqual([]);
    const ready = buildRoadmap(nodes, [{ ...q, status: "INTERVIEW_READY" }]);
    expect(ready[0].children[0].children[0].complete).toBe(true);
  });
});

describe("Saved post categories", () => {
  it("combines search with category, including older posts and reused custom labels", () => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        { provide: ChangeDetectorRef, useValue: { markForCheck() {} } },
      ],
    });
    const w = TestBed.runInInjectionContext(() => new Workspace());
    const item = {
      question: "Search me",
    };
    w.data.inbox = [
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
    expect(w.savedPosts).toEqual([w.data.inbox[0]]);
    w.categoryFilter = "Java Backend";
    w.savedSearch = "project example";
    expect(w.savedPosts).toEqual([w.data.inbox[1]]);
    w.savedSearch = "irrelevant";
    expect(w.savedPosts).toHaveLength(0);
    w.categoryDrafts.set(w.post, "  new   SUBJECT  ");
    expect(w.chosenCategory(w.post)).toEqual("New subject");
  });
});

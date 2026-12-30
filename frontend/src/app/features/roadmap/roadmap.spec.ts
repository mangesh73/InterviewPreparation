import { buildRoadmap } from "./roadmap";
import { describe, it, expect } from "vitest";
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

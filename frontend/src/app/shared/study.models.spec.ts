import { describe, it, expect } from "vitest";
import { matches, today } from "./study.models";
describe("Question filters", () => {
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
});

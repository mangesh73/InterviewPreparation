import { UiStateService } from "../../core/ui-state.service";
import { describe, it, expect, vi, afterEach } from "vitest";
import { ApiService } from "../../core/api.service";
import { PracticeService } from "./practice.service";
import { SessionService } from "./session.service";
import { EvaluationService } from "../evaluation/evaluation.service";
import { TestBed } from "@angular/core/testing";
import { provideHttpClient } from "@angular/common/http";
describe("practice", () => {
  afterEach(() => vi.useRealTimers());
  function practiceService() {
    TestBed.configureTestingModule({
      providers: [provideHttpClient()],
    });
    return TestBed.inject(PracticeService);
  }
  it("keeps a draft pending after an unsuccessful save", async () => {
    const m = practiceService();
    TestBed.inject(SessionService).test = {
      id: 1,
      status: "ACTIVE",
      questions: [{ testQuestionId: "1", version: 0, answer: "draft" }],
    };
    TestBed.inject(ApiService).request = vi
      .fn()
      .mockRejectedValueOnce(Error("offline"))
      .mockResolvedValueOnce({ version: 1 });
    m.changed();
    await expect(m.flush()).rejects.toThrow();
    expect(TestBed.inject(SessionService).pending).toBe(true);
    await m.flush();
    expect(TestBed.inject(SessionService).current.version).toBe(1);
  });
  it("requires JSON during preview", async () => {
    TestBed.configureTestingModule({ providers: [provideHttpClient()] });
    const m = TestBed.inject(EvaluationService);
    m.json = "{";
    await m.evaluation();
    expect(TestBed.inject(UiStateService).error).toMatch(/JSON/);
  });
  it("uses the persisted deadline and server offset", () => {
    const m = practiceService();
    TestBed.inject(SessionService).test = {
      status: "ACTIVE",
      deadline: Date.now() + 92000,
    };
    TestBed.inject(SessionService).offset = 1000;
    m.tick();
    expect(TestBed.inject(SessionService).timer).toBe("1:31");
  });
});

import { Injectable } from "@angular/core";
import { Row } from "./study.models";

@Injectable({ providedIn: "root" })
export class QuestionFieldsService {
  statuses = [
    "NOT_STARTED",
    "IN_PROGRESS",
    "COMPLETED",
    "NEEDS_REVISION",
    "INTERVIEW_READY",
  ];
  difficulties = ["UNSPECIFIED", "EASY", "MEDIUM", "HARD"];
  types = [
    "CONCEPTUAL",
    "SCENARIO_BASED",
    "CODING",
    "SYSTEM_DESIGN",
    "PROJECT_BASED",
    "BEHAVIOURAL",
  ];
  labels: Row = {
    question: "Interview question",
    code: "Question ID",
    shortAnswer: "Short answer",
    detailedAnswer: "Detailed explanation",
    internalWorking: "Internal working",
    example: "Practical example",
    codeExample: "Code example",
    followUp: "Follow-up questions",
    score: "Last score",
    due: "Next revision",
    url: "Source URL",
    sourceId: "Original ID",
    type: "Question type",
    raw: "Original post",
    star: "STAR answer",
    cto: "CTO questions",
  };
  label(k: string) {
    return (
      this.labels[k] ||
      k
        .replace(/_/g, " ")
        .toLowerCase()
        .replace(/^./, (s) => s.toUpperCase())
    );
  }
  answers = [
    "shortAnswer",
    "detailedAnswer",
    "internalWorking",
    "example",
    "codeExample",
    "advantages",
    "disadvantages",
    "followUp",
    "rubric",
  ];
  qFields = [
    "question",
    "technology",
    "module",
    "topic",
    "difficulty",
    "type",
    "source",
    "url",
    "company",
    ...this.answers,
    "notes",
  ];
}

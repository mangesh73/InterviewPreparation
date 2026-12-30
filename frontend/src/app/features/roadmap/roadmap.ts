import type { Row } from "../../shared/study.models";

export interface Lesson {
  id: number;
  name: string;
  children: Lesson[];
  questions: Row[];
  done: number;
  allQuestions: Row[];
  complete: boolean;
  partial: boolean;
  completedTopics: number;
}

const aliases: Record<string, string> = {
  OOP: "OOPs object oriented programming",
  "High-level design": "HLD",
  "Low-level design": "LLD",
};

// Link tracker entries without moving them or copying their progress.
const trackerTopics: Record<string, string> = {
  Q001: "OOP|Polymorphism",
  Q002: "SOLID principles|Single responsibility",
  Q003: "OOP|Objects and references",
  Q004: "Collections|List and Set",
  Q007: "HashMap internals|Hashing and buckets",
  Q008: "ConcurrentHashMap|Atomic updates",
  Q009: "Collections|List and Set",
  Q010: "Functional interfaces|Lambdas",
  Q011: "Streams|Lazy pipelines",
  Q012: "Streams|Map and flatMap",
  Q013: "Exception handling|Checked exceptions",
  Q014: "Exception handling|Resource cleanup",
  Q015: "Concurrency|Volatile and visibility",
  Q016: "Concurrency|Lock ordering",
  Q017: "Concurrency|Atomic operations",
  Q018: "Multithreading|Deadlock prevention",
  Q019: "Thread pools|ExecutorService",
  Q020: "CompletableFuture|Combining futures",
  Q021: "JVM memory|Heap and stack",
  Q022: "Garbage collection|Reachability",
  Q023: "JVM memory|Memory leaks",
  Q024: "Virtual threads|Blocking I/O",
  Q122: "Monolith versus microservices|Domain boundaries",
  Q123: "Service communication|REST versus gRPC",
  Q124: "API Gateway|Routing",
  Q126: "Circuit breaker|Open and half-open states",
  Q127: "Saga|Choreography",
  Q128: "Rate limiting|Token buckets",
  Q131: "Observability|Logs and metrics",
};

export function buildRoadmap(
  nodes: Row[],
  questions: Row[],
  search = "",
  status = "",
): Lesson[] {
  const key = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "");
  const query = key(search);
  const byParent = new Map<number | null, Row[]>();
  for (const n of nodes) {
    if (!byParent.has(n.parent)) byParent.set(n.parent, []);
    byParent.get(n.parent)!.push(n);
  }
  const isDone = (q: Row) =>
    ["COMPLETED", "INTERVIEW_READY"].includes(q.status);
  const buckets = new Map<string, Row[]>();
  for (const q of questions) {
    const paths = new Set([[q.technology, q.module, q.topic].join("|")]);
    const related = trackerTopics[q.sourceId];
    if (
      related &&
      q.source === "Excel" &&
      ["Core Java", "Spring Boot"].includes(q.technology)
    ) {
      paths.add(
        (q.technology === "Core Java" ? "Core Java" : "Microservices") +
          "|" +
          related,
      );
    }
    for (const path of paths) {
      if (!buckets.has(path)) buckets.set(path, []);
      buckets.get(path)!.push(q);
    }
  }
  function branch(
    parent: number | null,
    path: string[],
    included: boolean,
  ): Lesson[] {
    const out: Lesson[] = [];
    for (const n of byParent.get(parent) || []) {
      const names = [...path, n.name];
      const show =
        included ||
        key(n.name).includes(query) ||
        key(aliases[n.name] || "").includes(query);
      const children = branch(n.id, names, show);
      const rows =
        names.length === 3
          ? buckets.get(names.join("|")) || []
          : [...new Set(children.flatMap((c) => c.questions))];
      const matches = children.length
        ? rows
        : rows.filter(
            (q) =>
              (!status || q.status === status) &&
              (show || key(q.question).includes(query)),
          );
      const complete = rows.length
        ? rows.every(isDone) && n.completed !== false
        : n.completed === true;
      const outlineMatch =
        names.length === 3 &&
        !rows.length &&
        show &&
        (!status || status === (complete ? "COMPLETED" : "NOT_STARTED"));
      if (!children.length && !outlineMatch && !matches.length) continue;
      // A manually created singular lesson can precede the supplied plural.
      // Keep it visible if it has any questions of its own.
      if (
        n.name === "Class" &&
        path[0] === "Core Java" &&
        path[1] === "OOP" &&
        !rows.length &&
        (byParent.get(parent) || []).some((x) => x.name === "Classes")
      )
        continue;
      out.push({
        id: n.id,
        name: n.name,
        children,
        questions: matches,
        allQuestions: rows,
        complete,
        partial: !complete && rows.some(isDone) && !rows.every(isDone),
        completedTopics: children.filter((k) => k.complete).length,
        done: matches.filter(isDone).length,
      });
    }
    return out;
  }
  return branch(null, [], !query);
}

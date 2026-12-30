export type Row = Record<string, any>;
export const today = (d = new Date()) =>
  new Date(d.getTime() - d.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 10);
export function matches(q: Row, f: Row) {
  return Object.keys(f).every((k) => {
    let v = f[k];
    if (!v || !v.length) return true;
    if (k === "search")
      return [
        "technology",
        "topic",
        "code",
        "sourceId",
        "question",
        "module",
        "company",
        "notes",
      ].some((a) =>
        String(q[a] || "")
          .toLowerCase()
          .includes(v.toLowerCase()),
      );
    if (k === "special")
      switch (v) {
        case "Important":
          return q.important;
        case "Unattempted":
          return !q.attempted;
        case "Incorrect":
          return q.score != null && q.score < 60;
        case "Recently added":
          return Date.parse(q.created) > Date.now() - 7 * 86400000;
        case "Due now":
          return q.due && q.due <= today() && !q.completedRevision;
      }
    return Array.isArray(v) ? v.includes(q[k]) : q[k] === v;
  });
}

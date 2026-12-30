package com.interviewprep.practice;

import static com.interviewprep.shared.Validation.check;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.node.ObjectNode;
import com.interviewprep.shared.RecordStore;
import java.time.LocalDate;
import java.util.HashMap;
import java.util.List;
import java.util.Set;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional
public class EvaluationService {
  private final RecordStore store;
  private final PracticeService practice;

  private final JdbcTemplate jdbc;

  EvaluationService(JdbcTemplate jdbc, RecordStore store, PracticeService practice) {
    this.jdbc = jdbc;
    this.store = store;
    this.practice = practice;
  }

  public static int days(double p) {
    return p < 40 ? 1 : p < 60 ? 2 : p < 80 ? 4 : p < 90 ? 7 : 15;
  }

  public ObjectNode preview(long id, ObjectNode input) {
    return evaluate(id, input, false);
  }

  public ObjectNode confirm(long id, ObjectNode input) {
    return evaluate(id, input, true);
  }

  ObjectNode evaluate(long id, ObjectNode input, boolean persist) {
    var t = practice.state(id);
    if (t.has("evaluation")) {
      check(t.get("evaluation").equals(input), "Different evaluation already imported");
      return t;
    }
    check(Set.of("SUBMITTED", "EXPIRED").contains(t.path("status").asText()), "Submit first");
    check(
        input.path("schemaVersion").isIntegralNumber()
            && input.path("schemaVersion").asLong() == 1
            && input.path("testId").asText().equals("TEST-" + id)
            && input.path("overallFeedback").isTextual()
            && input.path("results").isArray(),
        "Check schemaVersion, testId, overallFeedback and results");
    var index = new HashMap<String, ObjectNode>();
    for (var q : practice.attempts(id)) index.put(q.path("testQuestionId").asText(), q);
    double total = 0;
    int marks = t.get("marks").asInt();
    for (var result : input.get("results")) {
      check(result.path("testQuestionId").isTextual(), "Question IDs must be strings");
      var q = index.remove(result.path("testQuestionId").asText());
      check(q != null, "Repeated or unknown question ID");
      double score = result.path("score").asDouble(-1);
      check(
          result.path("score").isNumber()
              && score >= 0
              && score <= marks
              && result.path("maxScore").isNumber()
              && result.get("maxScore").asDouble() == marks,
          "Invalid marks");
      check(
          result.path("feedback").isTextual()
              && result.path("idealAnswer").isTextual()
              && result.path("revisionRequired").isBoolean(),
          "Check feedback, idealAnswer and revisionRequired");
      for (String key : List.of("missingConcepts", "followUpQuestions")) {
        check(result.path(key).isArray(), "Missing " + key);
        for (var str : result.get(key)) check(str.isTextual(), "Expected text");
      }
      check(!q.path("answer").asText().isBlank() || score == 0, "Blank answer requires zero");
      total += score;
      if (persist) {
        double p = 100 * score / marks;
        jdbc.update(
            "insert into revision(question,due,score,feedback) values(?,?,?,?) on"
                + " conflict(question) do update set"
                + " due=excluded.due,score=excluded.score,feedback=excluded.feedback,completed=false",
            q.get("questionId").asLong(),
            LocalDate.now().plusDays(days(p)),
            p,
            result.path("feedback").asText());
      }
    }
    check(index.isEmpty(), "Results missing for " + index.size() + " questions");
    t.put("score", total)
        .put("percent", 100 * total / t.path("maximum").asDouble())
        .put("status", "EVALUATED")
        .put("evaluationSource", "External manual import");
    t.set("evaluation", input);
    if (persist) store.update("tests", id, t);
    return t;
  }

  public JsonNode evaluation(long id) {
    return practice.state(id).path("evaluation");
  }
}

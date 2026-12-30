package com.interviewprep.practice;

import static com.interviewprep.shared.Validation.check;

import com.fasterxml.jackson.databind.node.ObjectNode;
import com.interviewprep.questions.Question;
import com.interviewprep.questions.QuestionBank;
import com.interviewprep.shared.RecordStore;
import java.time.Instant;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional
public class PracticeService {
  private final RecordStore store;
  private final QuestionBank bank;

  private final JdbcTemplate jdbc;

  PracticeService(JdbcTemplate jdbc, RecordStore store, QuestionBank bank) {
    this.jdbc = jdbc;
    this.store = store;
    this.bank = bank;
  }

  public ObjectNode generate(ObjectNode config) {
    check(
        config.path("count").isIntegralNumber()
            && config.path("minutes").isIntegralNumber()
            && config.path("marks").isIntegralNumber(),
        "Use whole numbers for count, time and marks");
    int count = config.path("count").asInt(),
        minutes = config.path("minutes").asInt(),
        marks = config.path("marks").asInt();
    check(
        count > 0 && count <= 200 && minutes >= 0 && minutes <= 1440 && marks > 0 && marks <= 1000,
        "Choose 1–200 questions, 0–1440 minutes and 1–1000 marks");
    Set<Long> ids = new LinkedHashSet<>();
    config.path("ids").forEach(i -> ids.add(i.asLong()));
    check(ids.size() == count, "Select " + count + " distinct questions. Available: " + ids.size());
    var settings = store.object();
    for (var field :
        List.of("title", "count", "minutes", "marks", "random", "filters", "format", "ids"))
      if (config.has(field)) settings.set(field, config.get(field));
    var test =
        store.object(
            "config",
            settings,
            "title",
            config.path("title").asText("Practice test"),
            "status",
            "DRAFT",
            "maximum",
            marks * count,
            "minutes",
            minutes,
            "marks",
            marks);
    long id = store.add("tests", test);
    for (Long qid : ids) {
      Question question = bank.find(qid);
      check(!question.archived(), "Question was archived");
      ObjectNode snap = bank.view(question);
      snap.retain(
          "code",
          "question",
          "technology",
          "module",
          "topic",
          "difficulty",
          "type",
          "shortAnswer",
          "detailedAnswer",
          "internalWorking",
          "example",
          "codeExample",
          "rubric");
      jdbc.update(
          "insert into attempt(test,question,snapshot) values(?,?,?::jsonb)",
          id,
          qid,
          snap.toString());
    }
    return detail(id);
  }

  public Object history() {
    return store.list("tests").stream().map(t -> state(t.path("id").asLong())).toList();
  }

  public ObjectNode state(long id) {
    var t = store.get("tests", id);
    if (t.path("status").asText().equals("ACTIVE")
        && t.hasNonNull("deadline")
        && Instant.now().toEpochMilli() >= t.get("deadline").asLong())
      store.update(
          "tests", id, t.put("status", "EXPIRED").put("submitted", t.get("deadline").asLong()));
    return t;
  }

  boolean active(ObjectNode t) {
    return t.path("status").asText().equals("ACTIVE");
  }

  List<ObjectNode> attempts(long id) {
    return store.rows(
        "select"
            + " snapshot||jsonb_build_object('testQuestionId',id::text,'questionId',question,'answer',answer,'version',version,'review',review)"
            + " from attempt where test=? order by id",
        id);
  }

  public ObjectNode detail(long id) {
    var t = state(id);
    var qs = attempts(id);
    if (active(t) || t.path("status").asText().equals("DRAFT"))
      qs.forEach(
          q ->
              q.retain(
                  "testQuestionId",
                  "questionId",
                  "question",
                  "technology",
                  "topic",
                  "version",
                  "review",
                  "answer",
                  "code"));
    t.set("questions", store.asJson(qs));
    return t.put("now", System.currentTimeMillis());
  }

  public ObjectNode start(long id) {
    var t = state(id);
    check(t.path("status").asText().equals("DRAFT"), "Already started");
    long now = System.currentTimeMillis();
    t.put("started", now).put("status", "ACTIVE");
    if (t.path("minutes").asInt() > 0) t.put("deadline", now + t.get("minutes").asInt() * 60000L);
    store.update("tests", id, t);
    return detail(id);
  }

  public record Save(String answer, int version) {}

  public ObjectNode save(long id, long qid, Save body) {
    check(active(state(id)), "Test closed");
    check(body.answer() != null && body.answer().length() <= 100000, "Maximum 100,000 characters");
    var row = jdbc.queryForMap("select answer,version from attempt where test=? and id=?", id, qid);
    int v = (int) row.get("version");
    if (v == body.version() + 1 && body.answer().equals(row.get("answer")))
      return store.object("version", v);
    if (v != body.version())
      throw new org.springframework.dao.OptimisticLockingFailureException("Stale");
    jdbc.update(
        "update attempt set version=version+1,answer=? where id=? and test=?",
        body.answer(),
        qid,
        id);
    return store.object("version", v + 1);
  }

  public void review(long id, long qid, ObjectNode input) {
    check(active(state(id)), "Test closed");
    check(
        jdbc.update(
                "update attempt set review=? where test=? and id=?",
                input.path("review").asBoolean(),
                id,
                qid)
            == 1,
        "Unknown question");
  }

  public ObjectNode submit(long id) {
    var t = state(id);
    if (active(t))
      store.update(
          "tests", id, t.put("status", "SUBMITTED").put("submitted", System.currentTimeMillis()));
    else check(!t.path("status").asText().equals("DRAFT"), "Start first");
    return detail(id);
  }
}

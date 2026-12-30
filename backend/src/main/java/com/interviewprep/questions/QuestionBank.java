package com.interviewprep.questions;

import static com.interviewprep.shared.Validation.check;

import com.fasterxml.jackson.databind.node.ObjectNode;
import com.interviewprep.shared.RecordStore;
import java.util.List;
import java.util.Locale;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;

@Service
public class QuestionBank {
  private final RecordStore store;
  private final QuestionRepository repo;

  private final JdbcTemplate jdbc;

  QuestionBank(JdbcTemplate jdbc, RecordStore store, QuestionRepository repo) {
    this.jdbc = jdbc;
    this.store = store;
    this.repo = repo;
  }

  public Optional<Question> findByCode(String code) {
    return repo.findByCode(code);
  }

  public static String norm(String a) {
    return java.text.Normalizer.normalize(a, java.text.Normalizer.Form.NFKC)
        .toLowerCase(Locale.ROOT)
        .replaceAll("[\\p{Z}\\s]+", " ")
        .trim()
        .replaceAll("[?!.]+$", "");
  }

  public String scope(ObjectNode o) {
    return norm(
        o.path("technology").asText()
            + "|"
            + o.path("module").asText()
            + "|"
            + o.path("topic").asText());
  }

  public Question match(ObjectNode o) {
    return repo.findByScopeAndNormalized(scope(o), norm(o.path("question").asText())).orElse(null);
  }

  public Question find(long id) {
    return repo.findById(id).orElseThrow(() -> new IllegalArgumentException("Unknown question"));
  }

  public ObjectNode view(Question q) {
    return q.data.deepCopy().put("id", q.id).put("code", q.code).put("version", q.version);
  }

  public void validate(ObjectNode o) {
    for (String k : List.of("technology", "module", "topic", "question"))
      check(
          !o.path(k).asText("").isBlank()
              && o.path(k).asText().length() <= (k.equals("question") ? 6000 : 200),
          "Check " + k);
    check(!norm(o.path("question").asText()).isBlank(), "Missing question");
    check(
        List.of("NOT_STARTED", "IN_PROGRESS", "COMPLETED", "NEEDS_REVISION", "INTERVIEW_READY")
            .contains(o.path("status").asText()),
        "Invalid status");
    check(
        List.of("EASY", "MEDIUM", "HARD", "UNSPECIFIED").contains(o.path("difficulty").asText()),
        "Invalid difficulty");
    check(
        o.path("confidence").asInt() >= 0 && o.path("confidence").asInt() <= 5,
        "Confidence must be 0–5");
  }

  public ObjectNode defaults() {
    return store.object(
        "status",
        "NOT_STARTED",
        "difficulty",
        "UNSPECIFIED",
        "type",
        "CONCEPTUAL",
        "important",
        false,
        "confidence",
        0,
        "source",
        "Manual",
        "notes",
        "");
  }

  public long node(Long parent, String name) {
    return jdbc.queryForObject(
        "insert into node(parent,name) values(?,?) on conflict(parent,name) do update set"
            + " name=excluded.name returning id",
        Long.class,
        parent,
        name);
  }

  public ObjectNode save(Long id, ObjectNode input) {
    Question q = id == null ? new Question() : find(id);
    if (id != null)
      check(q.version == input.path("version").asLong(-1), "Newer changes exist. Reload first.");
    ObjectNode d = id == null ? defaults() : q.data.deepCopy();
    input
        .fields()
        .forEachRemaining(
            e -> {
              if (e.getValue().isValueNode()
                  && !Set.of(
                          "id",
                          "code",
                          "version",
                          "score",
                          "due",
                          "feedback",
                          "issue",
                          "existing",
                          "decision")
                      .contains(e.getKey())) d.set(e.getKey(), e.getValue());
            });
    validate(d);
    if (id == null) q.code = "IP-" + UUID.randomUUID().toString().substring(0, 12).toUpperCase();
    q.data = d;
    q.scope = scope(d);
    q.normalized = norm(d.path("question").asText());
    node(
        node(node(null, d.path("technology").asText()), d.path("module").asText()),
        d.path("topic").asText());
    return view(repo.saveAndFlush(q));
  }

  public List<ObjectNode> all() {
    return store.rows(
        "select"
            + " data||jsonb_build_object('id',q.id,'code',code,'version',version,'score',score,'due',due,'feedback',feedback,'completedRevision',completed,'created',created,'attempted',exists(select"
            + " 1 from attempt a join record t on a.test=t.id where a.question=q.id and"
            + " t.data->>'status' in ('SUBMITTED','EXPIRED','EVALUATED'))) from question q left"
            + " join revision r on q.id=r.question where not archived order by q.id desc");
  }
}

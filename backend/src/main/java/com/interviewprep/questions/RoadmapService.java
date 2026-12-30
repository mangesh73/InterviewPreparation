package com.interviewprep.questions;

import static com.interviewprep.shared.Validation.check;

import com.fasterxml.jackson.databind.node.ObjectNode;
import com.interviewprep.shared.RecordStore;
import java.util.Map;
import java.util.Objects;
import java.util.TreeMap;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional
public class RoadmapService {
  private final RecordStore store;
  private final QuestionBank bank;

  private final JdbcTemplate jdbc;

  RoadmapService(JdbcTemplate jdbc, RecordStore store, QuestionBank bank) {
    this.jdbc = jdbc;
    this.store = store;
    this.bank = bank;
  }

  public record TopicChange(boolean completed, Map<Long, Long> versions) {}

  // Tracker questions can also appear in a second lesson. The roadmap sends the
  // full membership (including filtered rows) and each question's observed version.
  public void completeTopic(long id, TopicChange change) {
    check(change.versions() != null, "Supply the topic question versions");
    jdbc.queryForObject(
        """
        select k.id from node k join node m on m.id=k.parent join node t on t.id=m.parent
        where k.id=? and t.parent is null for update of k
        """,
        Long.class,
        id);
    String kind = "topic:" + id;
    var saved = store.list(kind);
    var prior = saved.isEmpty() ? store.object() : saved.getFirst();
    var previous = store.object();
    String stamp = java.time.Instant.now().toString();
    boolean allDone = !change.versions().isEmpty();
    var entries = new TreeMap<>(change.versions());
    for (var entry : entries.entrySet()) {
      long qid = entry.getKey();
      var q = bank.find(qid);
      check(
          !q.archived && Objects.equals(entry.getValue(), q.version),
          "Question changed. Refresh and try again.");
      var data = q.data;
      String status = data.path("status").asText();
      String key = Long.toString(qid);
      boolean done = status.equals("COMPLETED") || status.equals("INTERVIEW_READY");
      var before = prior.path("previous").path(key);
      boolean fromTopic =
          before.isObject()
              && status.equals("COMPLETED")
              && data.path("studied").equals(before.path("stamp"));
      if (change.completed()) {
        if (fromTopic) previous.set(key, before);
        if (done) continue;
        previous.set(
            key, store.object("status", status, "studied", data.get("studied"), "stamp", stamp));
        q.data = data.deepCopy().put("status", "COMPLETED").put("studied", stamp);
      } else if (fromTopic) {
        q.data = data.deepCopy().put("status", before.path("status").asText());
        if (before.hasNonNull("studied")) q.data.set("studied", before.get("studied"));
        else q.data.remove("studied");
        allDone = false;
      } else if (!done) allDone = false;
    }
    // A cleared check on a manually mastered topic must not erase individual ratings.
    jdbc.update("delete from record where owner=? and kind=?", store.ownerId(), kind);
    if (change.completed() || allDone)
      store.add(kind, store.object("completed", change.completed(), "previous", previous));
  }

  public Object nodes(Long id) {
    return jdbc.queryForList(
        "select * from node where parent is not distinct from ? order by id", id);
  }

  public Object add(ObjectNode o) {
    return Map.of(
        "id",
        bank.node(
            o.hasNonNull("parent") ? o.get("parent").asLong() : null, o.path("name").asText()));
  }

  public void rename(long id, ObjectNode o) {
    var path =
        jdbc.queryForMap(
            "select a.name n,b.name m,c.name t from node a left join node b on b.id=a.parent"
                + " left join node c on c.id=b.parent where a.id=?",
            id);
    String k = path.get("m") == null ? "technology" : path.get("t") == null ? "module" : "topic";
    String name = o.path("name").asText().trim();
    check(!name.isEmpty(), "Enter name");
    jdbc.update("update node set name=? where id=?", name, id);
    for (var q : bank.all())
      if (q.path(k).asText().equals(path.get("n"))
          && (k.equals("technology")
              || q.path("technology").asText().equals(path.get(k.equals("topic") ? "t" : "m")))
          && (!k.equals("topic") || q.path("module").asText().equals(path.get("m"))))
        bank.save(q.get("id").asLong(), q.put(k, name));
  }
}

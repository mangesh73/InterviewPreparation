package com.interviewprep;

import static com.interviewprep.Store.check;

import com.fasterxml.jackson.databind.node.ObjectNode;
import jakarta.persistence.*;
import java.util.*;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

@Entity
class Question {
  @Id
  @GeneratedValue(strategy = GenerationType.IDENTITY)
  Long id;

  @Version long version;
  String code, scope, normalized;
  boolean archived;

  @JdbcTypeCode(SqlTypes.JSON)
  ObjectNode data;
}

interface Questions extends JpaRepository<Question, Long> {
  Optional<Question> findByScopeAndNormalized(String scope, String normalized);

  Optional<Question> findByCode(String code);
}

@Service
class Bank {
  final Store s;
  final Questions repo;

  Bank(Store s, Questions repo) {
    this.s = s;
    this.repo = repo;
  }

  static String norm(String a) {
    return java.text.Normalizer.normalize(a, java.text.Normalizer.Form.NFKC)
        .toLowerCase(Locale.ROOT)
        .replaceAll("[\\p{Z}\\s]+", " ")
        .trim()
        .replaceAll("[?!.]+$", "");
  }

  String scope(ObjectNode o) {
    return norm(
        o.path("technology").asText()
            + "|"
            + o.path("module").asText()
            + "|"
            + o.path("topic").asText());
  }

  Question match(ObjectNode o) {
    return repo.findByScopeAndNormalized(scope(o), norm(o.path("question").asText())).orElse(null);
  }

  Question find(long id) {
    return repo.findById(id).orElseThrow(() -> new IllegalArgumentException("Unknown question"));
  }

  ObjectNode view(Question q) {
    return q.data.deepCopy().put("id", q.id).put("code", q.code).put("version", q.version);
  }

  void validate(ObjectNode o) {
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

  ObjectNode defaults() {
    return s.object(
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

  long node(Long parent, String name) {
    return s.db.queryForObject(
        "insert into node(parent,name) values(?,?) on conflict(parent,name) do update set"
            + " name=excluded.name returning id",
        Long.class,
        parent,
        name);
  }

  ObjectNode save(Long id, ObjectNode input) {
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

  List<ObjectNode> all() {
    return s.rows(
        "select"
            + " data||jsonb_build_object('id',q.id,'code',code,'version',version,'score',score,'due',due,'feedback',feedback,'completedRevision',completed,'created',created,'attempted',exists(select"
            + " 1 from attempt a join record t on a.test=t.id where a.question=q.id and"
            + " t.data->>'status' in ('SUBMITTED','EXPIRED','EVALUATED'))) from question q left"
            + " join revision r on q.id=r.question where not archived order by q.id desc");
  }
}

@RestController
@RequestMapping("/api/v1")
@Transactional
class LibraryApi {
  final Bank bank;
  final Store s;

  LibraryApi(Bank b, Store s) {
    bank = b;
    this.s = s;
  }

  @GetMapping("/questions")
  ObjectNode page(
      @RequestParam Map<String, String> filters,
      @RequestParam(defaultValue = "0") int page,
      @RequestParam(defaultValue = "25") int size,
      @RequestParam(defaultValue = "id") String sort) {
    check(
        page >= 0
            && size > 0
            && size <= 1000
            && Set.of("id", "topic", "difficulty", "technology", "status", "question")
                .contains(sort),
        "Invalid pagination or sort");
    var rows =
        bank.all().stream()
            .filter(
                q ->
                    filters.entrySet().stream()
                        .allMatch(
                            e ->
                                switch (e.getKey()) {
                                  case "page", "size", "sort" -> true;
                                  case "search" ->
                                      Bank.norm(q.toString()).contains(Bank.norm(e.getValue()));
                                  default -> q.path(e.getKey()).asText().equals(e.getValue());
                                }))
            .sorted(Comparator.comparing(q -> q.path(sort).asText()))
            .toList();
    return s.object(
        "total", rows.size(), "items", rows.stream().skip((long) page * size).limit(size).toList());
  }

  @GetMapping("/questions/{id}/history")
  Object questionHistory(@PathVariable long id) {
    return s.rows(
        "select"
            + " jsonb_build_object('test',test,'testQuestionId',a.id::text,'title',r.data->>'title','answer',answer,'feedback',(select"
            + " x->>'feedback' from jsonb_array_elements(r.data->'evaluation'->'results') x where"
            + " x->>'testQuestionId'=a.id::text)) from attempt a join record r on r.id=a.test where"
            + " a.question=? and r.owner=? and r.data->>'status' in"
            + " ('SUBMITTED','EXPIRED','EVALUATED') order by a.id desc",
        id,
        s.user.id());
  }

  @GetMapping("/questions/{id}")
  ObjectNode detail(@PathVariable long id) {
    return bank.view(bank.find(id));
  }

  @PostMapping("/questions")
  ObjectNode create(@RequestBody ObjectNode input) {
    return bank.save(null, input);
  }

  @PutMapping("/questions/{id}")
  ObjectNode edit(@PathVariable long id, @RequestBody ObjectNode input) {
    return bank.save(id, input);
  }

  @DeleteMapping("/questions/{id}")
  void archive(@PathVariable long id) {
    bank.find(id).archived = true;
  }

  @PatchMapping("/questions/{id}/progress")
  ObjectNode progress(@PathVariable long id, @RequestBody ObjectNode input) {
    var q = detail(id);
    for (String key : List.of("status", "confidence", "important"))
      if (input.has(key)) q.set(key, input.get(key));
    return bank.save(id, q.put("studied", java.time.Instant.now().toString()));
  }

  @PutMapping("/questions/{id}/notes")
  ObjectNode notes(@PathVariable long id, @RequestBody ObjectNode input) {
    return bank.save(id, detail(id).put("notes", input.path("notes").asText()));
  }

  @PostMapping("/questions/{id}/restore")
  void restore(@PathVariable long id) {
    bank.find(id).archived = false;
  }

  @GetMapping("/archive")
  Object archived() {
    return s.rows(
        "select jsonb_build_object('id',id,'question',data->>'question','code',code) from question"
            + " where archived order by id desc");
  }

  record TopicChange(boolean completed, Map<Long,Long> versions) {}

  // Tracker questions can also appear in a second lesson. The roadmap sends the
  // full membership (including filtered rows) and each question's observed version.
  @PutMapping("/topics/{id}/completion")
  void completeTopic(@PathVariable long id, @RequestBody TopicChange change) {
    check(change.versions()!=null,"Supply the topic question versions");
    s.db.queryForObject("""
        select k.id from node k join node m on m.id=k.parent join node t on t.id=m.parent
        where k.id=? and t.parent is null for update of k
        """,Long.class,id);
    String kind="topic:"+id;
    var saved=s.list(kind);
    var prior=saved.isEmpty()?s.object():saved.getFirst();
    var previous=s.object();
    String stamp=java.time.Instant.now().toString();
    boolean allDone=!change.versions().isEmpty();
    var entries=new TreeMap<>(change.versions());
    for (var entry:entries.entrySet()) {
      long qid=entry.getKey();
      var q=bank.find(qid);
      check(!q.archived && Objects.equals(entry.getValue(),q.version),"Question changed. Refresh and try again.");
      var data=q.data;
      String status=data.path("status").asText();
      String key=Long.toString(qid);
      boolean done=status.equals("COMPLETED")||status.equals("INTERVIEW_READY");
      var before=prior.path("previous").path(key);
      boolean fromTopic=before.isObject() && status.equals("COMPLETED")
          && data.path("studied").equals(before.path("stamp"));
      if(change.completed()){
        if(fromTopic)previous.set(key,before);
        if(done)continue;
        previous.set(key,s.object("status",status,"studied",data.get("studied"),"stamp",stamp));
        q.data=data.deepCopy().put("status","COMPLETED").put("studied",stamp);
      }else if(fromTopic){
        q.data=data.deepCopy().put("status",before.path("status").asText());
        if(before.hasNonNull("studied"))q.data.set("studied",before.get("studied"));
        else q.data.remove("studied");
        allDone=false;
      }else if(!done)allDone=false;
    }
    // A cleared check on a manually mastered topic must not erase individual ratings.
    s.db.update("delete from record where owner=? and kind=?",s.user.id(),kind);
    if(change.completed()||allDone)s.add(kind,s.object("completed",change.completed(),"previous",previous));
  }

  @PostMapping("/questions/bulk-progress")
  void bulk(@RequestBody ObjectNode input) {
    input.path("ids").forEach(id -> progress(id.asLong(), input));
  }

  @GetMapping({"/technologies", "/technologies/{id}/modules", "/modules/{id}/topics"})
  Object nodes(@PathVariable(required = false) Long id) {
    return s.db.queryForList(
        "select * from node where parent is not distinct from ? order by id", id);
  }

  @PostMapping({"/technologies", "/modules", "/topics"})
  Object add(@RequestBody ObjectNode o) {
    return Map.of(
        "id",
        bank.node(
            o.hasNonNull("parent") ? o.get("parent").asLong() : null, o.path("name").asText()));
  }

  @PutMapping({"/technologies/{id}", "/modules/{id}", "/topics/{id}"})
  void rename(@PathVariable long id, @RequestBody ObjectNode o) {
    var path =
        s.db.queryForMap(
            "select a.name n,b.name m,c.name t from node a left join node b on b.id=a.parent left"
                + " join node c on c.id=b.parent where a.id=?",
            id);
    String k = path.get("m") == null ? "technology" : path.get("t") == null ? "module" : "topic";
    String name = o.path("name").asText().trim();
    check(!name.isEmpty(), "Enter name");
    s.db.update("update node set name=? where id=?", name, id);
    for (var q : bank.all())
      if (q.path(k).asText().equals(path.get("n"))
          && (k.equals("technology")
              || q.path("technology").asText().equals(path.get(k.equals("topic") ? "t" : "m")))
          && (!k.equals("topic") || q.path("module").asText().equals(path.get("m"))))
        bank.save(q.get("id").asLong(), q.put(k, name));
  }

  @GetMapping("/analytics/weak-topics")
  Object weakTopics() {
    return s.rows(
        """
select jsonb_build_object('name',concat_ws(' / ',a.snapshot->>'technology',a.snapshot->>'topic'),
'attempts',count(*),'percent',round(avg(100*(r->>'score')::numeric/(r->>'maxScore')::numeric),1))
from record t join attempt a on t.id=a.test
cross join lateral jsonb_array_elements(t.data->'evaluation'->'results') r
where t.owner=? and t.kind='tests' and r->>'testQuestionId'=a.id::text
group by a.snapshot->>'technology',a.snapshot->>'topic'
having avg(100*(r->>'score')::numeric/(r->>'maxScore')::numeric)<60
order by avg((r->>'score')::numeric/(r->>'maxScore')::numeric)
""",
        s.user.id());
  }

  @GetMapping({"/dashboard", "/analytics/technologies"})
  Object dashboard() {
    s.db.update(
        "update record set"
            + " data=data||jsonb_build_object('status','EXPIRED','submitted',data->'deadline')"
            + " where kind='tests' and owner=? and data->>'status'='ACTIVE' and"
            + " (data->>'deadline')::bigint<=?",
        s.user.id(),
        System.currentTimeMillis());
    return s.object(
        "questions",
        bank.all(),
        "weakTopics",
        weakTopics(),
        "nodes",
        s.db.queryForList("""
            select n.*, (p.data->>'completed')::boolean as completed from node n
            left join record p on p.kind='topic:'||n.id and p.owner=? order by n.id
            """,s.user.id()),
        "tests",
        s.rows(
            "select (data-'evaluation')||jsonb_build_object('id',id) from record where kind='tests'"
                + " and owner=? order by id desc",
            s.user.id()),
        "projects",
        s.list("projects"),
        "inbox",
        Intake.savedPosts(s),
        "revisions",
        s.db.queryForList("select * from revision order by due"));
  }

  @GetMapping("/projects")
  Object projects() {
    return s.list("projects");
  }

  @GetMapping("/projects/{id}")
  Object project(@PathVariable long id) {
    return s.get("projects", id);
  }

  @PostMapping("/projects")
  Object createProject(@RequestBody ObjectNode o) {
    return s.object("id", s.add("projects", o));
  }

  @PutMapping("/projects/{id}")
  void project(@PathVariable long id, @RequestBody ObjectNode o) {
    s.update("projects", id, o);
  }

  @PostMapping("/projects/{id}/questions")
  void link(@PathVariable long id, @RequestBody ObjectNode o) {
    var p = s.get("projects", id);
    p.withArray("questions").add(bank.find(o.path("questionId").asLong()).id);
    project(id, p);
  }
}

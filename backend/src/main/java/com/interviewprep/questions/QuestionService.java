package com.interviewprep.questions;

import static com.interviewprep.shared.Validation.check;

import com.fasterxml.jackson.databind.node.ObjectNode;
import com.interviewprep.shared.RecordStore;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.Set;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional
public class QuestionService {
  private final RecordStore store;
  private final QuestionBank bank;

  QuestionService(RecordStore store, QuestionBank bank) {
    this.store = store;
    this.bank = bank;
  }

  public ObjectNode page(Map<String, String> filters, int page, int size, String sort) {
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
                                      QuestionBank.norm(q.toString())
                                          .contains(QuestionBank.norm(e.getValue()));
                                  default -> q.path(e.getKey()).asText().equals(e.getValue());
                                }))
            .sorted(Comparator.comparing(q -> q.path(sort).asText()))
            .toList();
    return store.object(
        "total", rows.size(), "items", rows.stream().skip((long) page * size).limit(size).toList());
  }

  public Object questionHistory(long id) {
    return store.rows(
        "select"
            + " jsonb_build_object('test',test,'testQuestionId',a.id::text,'title',r.data->>'title','answer',answer,'feedback',(select"
            + " x->>'feedback' from jsonb_array_elements(r.data->'evaluation'->'results') x where"
            + " x->>'testQuestionId'=a.id::text)) from attempt a join record r on r.id=a.test where"
            + " a.question=? and r.owner=? and r.data->>'status' in"
            + " ('SUBMITTED','EXPIRED','EVALUATED') order by a.id desc",
        id,
        store.ownerId());
  }

  public ObjectNode detail(long id) {
    return bank.view(bank.find(id));
  }

  public ObjectNode create(ObjectNode input) {
    return bank.save(null, input);
  }

  public ObjectNode edit(long id, ObjectNode input) {
    return bank.save(id, input);
  }

  public void archive(long id) {
    bank.find(id).archived = true;
  }

  public ObjectNode progress(long id, ObjectNode input) {
    var q = detail(id);
    for (String key : List.of("status", "confidence", "important"))
      if (input.has(key)) q.set(key, input.get(key));
    return bank.save(id, q.put("studied", java.time.Instant.now().toString()));
  }

  public ObjectNode notes(long id, ObjectNode input) {
    return bank.save(id, detail(id).put("notes", input.path("notes").asText()));
  }

  public void restore(long id) {
    bank.find(id).archived = false;
  }

  public Object archived() {
    return store.rows(
        "select jsonb_build_object('id',id,'question',data->>'question','code',code) from question"
            + " where archived order by id desc");
  }

  public void bulk(ObjectNode input) {
    input.path("ids").forEach(id -> progress(id.asLong(), input));
  }
}

package com.interviewprep.projects;

import com.fasterxml.jackson.databind.node.ObjectNode;
import com.interviewprep.questions.QuestionBank;
import com.interviewprep.shared.RecordStore;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional
public class ProjectService {
  private final RecordStore store;
  private final QuestionBank bank;

  ProjectService(RecordStore store, QuestionBank bank) {
    this.store = store;
    this.bank = bank;
  }

  public Object projects() {
    return store.list("projects");
  }

  public Object project(long id) {
    return store.get("projects", id);
  }

  public Object createProject(ObjectNode o) {
    return store.object("id", store.add("projects", o));
  }

  public void project(long id, ObjectNode o) {
    store.update("projects", id, o);
  }

  public void link(long id, ObjectNode o) {
    var p = store.get("projects", id);
    p.withArray("questions").add(bank.find(o.path("questionId").asLong()).id());
    project(id, p);
  }
}

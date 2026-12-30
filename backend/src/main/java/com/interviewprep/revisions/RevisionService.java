package com.interviewprep.revisions;

import static com.interviewprep.shared.Validation.check;

import com.fasterxml.jackson.databind.node.ObjectNode;
import java.time.LocalDate;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional
public class RevisionService {

  private final JdbcTemplate jdbc;

  RevisionService(JdbcTemplate jdbc) {
    this.jdbc = jdbc;
  }

  public Object revisions() {
    return jdbc.queryForList("select * from revision order by due");
  }

  public void move(long id, ObjectNode o) {
    check(
        jdbc.update(
                "update revision set due=?,completed=false where id=?",
                LocalDate.parse(o.path("due").asText()),
                id)
            == 1,
        "Unknown revision");
  }

  public void complete(long id) {
    check(
        jdbc.update("update revision set completed=true where id=?", id) == 1, "Unknown revision");
  }
}

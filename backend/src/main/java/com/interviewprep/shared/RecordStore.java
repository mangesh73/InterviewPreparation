package com.interviewprep.shared;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ObjectNode;
import java.util.List;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

@Repository
public class RecordStore {
  private final JdbcTemplate db;
  private final ObjectMapper mapper;
  private final LocalUser user;

  public JsonNode asJson(Object value) {
    return mapper.valueToTree(value);
  }

  public long ownerId() {
    return user.id();
  }

  RecordStore(JdbcTemplate db, ObjectMapper mapper, LocalUser user) {
    this.db = db;
    this.mapper = mapper;
    this.user = user;
  }

  public ObjectNode parse(String v) {
    try {
      return (ObjectNode) mapper.readTree(v);
    } catch (Exception e) {
      throw new IllegalArgumentException("Expected a JSON object");
    }
  }

  public ObjectNode object(Object... pairs) {
    ObjectNode o = mapper.createObjectNode();
    for (int i = 0; i < pairs.length; i += 2)
      o.set(pairs[i].toString(), mapper.valueToTree(pairs[i + 1]));
    return o;
  }

  public List<ObjectNode> rows(String sql, Object... args) {
    return db.query(sql, (rs, i) -> parse(rs.getString(1)), args);
  }

  public long add(String kind, JsonNode data) {
    return db.queryForObject(
        "insert into record(kind,owner,data) values(?,?,?::jsonb) returning id",
        Long.class,
        kind,
        user.id(),
        data.toString());
  }

  public ObjectNode get(String kind, long id) {
    return parse(
        db.queryForObject(
            "select data||jsonb_build_object('id',id) from record where owner=? and kind=? and id=?"
                + " for update",
            String.class,
            user.id(),
            kind,
            id));
  }

  public List<ObjectNode> list(String kind) {
    return rows(
        "select data||jsonb_build_object('id',id) from record where owner=? and kind=? order by id"
            + " desc",
        user.id(),
        kind);
  }

  public void update(String kind, long id, ObjectNode data) {
    Validation.check(
        db.update(
                "update record set data=?::jsonb where owner=? and id=? and kind=?",
                data.toString(),
                user.id(),
                id,
                kind)
            == 1,
        "Missing record");
  }
}

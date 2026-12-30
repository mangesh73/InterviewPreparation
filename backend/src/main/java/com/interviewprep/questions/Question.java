package com.interviewprep.questions;

import com.fasterxml.jackson.databind.node.ObjectNode;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Version;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

@Entity
public class Question {
  @Id
  @GeneratedValue(strategy = GenerationType.IDENTITY)
  Long id;

  @Version long version;
  String code, scope, normalized;
  boolean archived;

  @JdbcTypeCode(SqlTypes.JSON)
  ObjectNode data;

  public long id() {
    return id;
  }

  public long version() {
    return version;
  }

  public String code() {
    return code;
  }

  public boolean archived() {
    return archived;
  }

  public ObjectNode data() {
    return data;
  }

  public void replaceData(ObjectNode updated) {
    data = updated;
  }
}

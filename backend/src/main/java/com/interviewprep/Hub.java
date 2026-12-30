package com.interviewprep;

import com.fasterxml.jackson.databind.*;
import com.fasterxml.jackson.databind.node.*;
import jakarta.servlet.http.HttpServletRequest;
import java.time.*;
import java.util.*;
import org.springframework.boot.*;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.context.annotation.*;
import org.springframework.dao.*;
import org.springframework.http.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;
import org.springframework.web.bind.annotation.*;

@SpringBootApplication
public class Hub {
  public static void main(String[] args) {
    SpringApplication.run(Hub.class, args);
  }

  @Bean
  @Profile("!prod & (local | test)")
  LocalUser user() {
    return new LocalUser(1);
  }
}

record LocalUser(long id) {}

@RestControllerAdvice
class Errors {
  @ExceptionHandler(Exception.class)
  ResponseEntity<?> error(Exception e, HttpServletRequest r) {
    int status =
        e instanceof EmptyResultDataAccessException
            ? 404
            : e instanceof DataIntegrityViolationException
                    || e instanceof OptimisticLockingFailureException
                ? 409
                : e instanceof java.time.DateTimeException
                        || e
                            instanceof
                            org.springframework.web.method.annotation
                                .MethodArgumentTypeMismatchException
                        || e instanceof IllegalArgumentException
                        || e
                            instanceof
                            org.springframework.http.converter.HttpMessageNotReadableException
                        || e instanceof org.springframework.web.multipart.MultipartException
                        || e instanceof org.springframework.web.bind.ServletRequestBindingException
                    ? 400
                    : 500;
    if (status == 500) org.slf4j.LoggerFactory.getLogger(Errors.class).error("Request failed", e);
    return ResponseEntity.status(status)
        .body(
            Map.of(
                "status",
                status,
                "code",
                "HUB_" + status,
                "path",
                r.getRequestURI(),
                "timestamp",
                Instant.now(),
                "message",
                e instanceof IllegalArgumentException
                    ? String.valueOf(e.getMessage())
                    : switch (status) {
                      case 409 -> "Duplicate or stale change. Refresh and review.";
                      case 404 -> "Record missing";
                      case 400 -> "Check request format and upload size";
                      default -> "Operation failed. Check server log";
                    }));
  }
}

@Component
class Store {
  final JdbcTemplate db;
  final ObjectMapper mapper;
  final LocalUser user;

  Store(JdbcTemplate db, ObjectMapper mapper, LocalUser user) {
    this.db = db;
    this.mapper = mapper;
    this.user = user;
  }

  static void check(boolean ok, String message) {
    if (!ok) throw new IllegalArgumentException(message);
  }

  ObjectNode parse(String v) {
    try {
      return (ObjectNode) mapper.readTree(v);
    } catch (Exception e) {
      throw new IllegalArgumentException("Expected a JSON object");
    }
  }

  ObjectNode object(Object... pairs) {
    ObjectNode o = mapper.createObjectNode();
    for (int i = 0; i < pairs.length; i += 2)
      o.set(pairs[i].toString(), mapper.valueToTree(pairs[i + 1]));
    return o;
  }

  List<ObjectNode> rows(String sql, Object... args) {
    return db.query(sql, (rs, i) -> parse(rs.getString(1)), args);
  }

  long add(String kind, JsonNode data) {
    return db.queryForObject(
        "insert into record(kind,owner,data) values(?,?,?::jsonb) returning id",
        Long.class,
        kind,
        user.id(),
        data.toString());
  }

  ObjectNode get(String kind, long id) {
    return parse(
        db.queryForObject(
            "select data||jsonb_build_object('id',id) from record where owner=? and kind=? and id=?"
                + " for update",
            String.class,
            user.id(),
            kind,
            id));
  }

  List<ObjectNode> list(String kind) {
    return rows(
        "select data||jsonb_build_object('id',id) from record where owner=? and kind=? order by id"
            + " desc",
        user.id(),
        kind);
  }

  void update(String kind, long id, ObjectNode data) {
    check(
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

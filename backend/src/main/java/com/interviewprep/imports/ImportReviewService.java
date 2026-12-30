package com.interviewprep.imports;

import com.fasterxml.jackson.databind.node.ObjectNode;
import com.interviewprep.questions.Question;
import com.interviewprep.questions.QuestionBank;
import com.interviewprep.shared.RecordStore;
import java.util.Arrays;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional
public class ImportReviewService {
  private final RecordStore store;
  private final QuestionBank bank;

  private final JdbcTemplate jdbc;

  ImportReviewService(JdbcTemplate jdbc, RecordStore store, QuestionBank bank) {
    this.jdbc = jdbc;
    this.store = store;
    this.bank = bank;
  }

  public static List<String> split(String raw) {
    return Arrays.stream(
            raw.strip()
                .split(
                    "(?m)(?:^|\\R)\\h*(?:[-•▪*►✅]|\\d+[.)#:])\\h*|\\R\\s*\\R|(?<=\\?)\\s+(?=[A-Z])|\\R(?=[^\\r"
                        + "\\n"
                        + "]+\\?\\h*$)"))
        .map(String::strip)
        .filter(a -> !a.isBlank())
        .toList();
  }

  public void preview(ObjectNode batch, List<ObjectNode> items) {
    Set<String> codes = new HashSet<>(), seen = new HashSet<>();
    for (var o : items) {
      try {
        bank.validate(o);
        String key = o.path("code").asText(o.path("sourceId").asText());
        if (!key.isBlank() && !codes.add(key)) o.put("issue", "Repeated ID");
        else if (!seen.add(bank.scope(o) + "|" + QuestionBank.norm(o.path("question").asText())))
          o.put("issue", "Repeated question");
        else {
          Question existing = bank.findByCode(o.path("code").asText()).orElse(null);
          if (existing == null) existing = bank.match(o);
          if (existing == null && !key.isBlank())
            existing =
                jdbc
                    .query(
                        "select id from question where data->>'sourceId'=? and"
                            + " data->>'technology'=? limit 1",
                        (rs, i) -> bank.find(rs.getLong(1)),
                        key,
                        o.path("technology").asText())
                    .stream()
                    .findFirst()
                    .orElse(null);
          if (existing == null && !key.isBlank())
            existing = bank.findByCode(o.path("sourceId").asText()).orElse(null);
          if (existing != null)
            o.put("issue", "Duplicate")
                .put("existing", existing.id())
                .put("existingText", existing.data().path("question").asText())
                .put("version", existing.version());
        }
      } catch (IllegalArgumentException ex) {
        o.put("issue", ex.getMessage());
      }
    }
    batch.set("items", store.asJson(items));
  }
}

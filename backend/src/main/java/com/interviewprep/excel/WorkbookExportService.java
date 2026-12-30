package com.interviewprep.excel;

import com.fasterxml.jackson.databind.node.ObjectNode;
import com.interviewprep.questions.QuestionBank;
import com.interviewprep.shared.RecordStore;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.util.Arrays;
import java.util.List;
import java.util.Objects;
import org.apache.poi.ss.usermodel.Row;
import org.apache.poi.ss.usermodel.Sheet;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional
public class WorkbookExportService {
  private final QuestionBank bank;
  private final RecordStore store;

  WorkbookExportService(QuestionBank bank, RecordStore store) {
    this.bank = bank;
    this.store = store;
  }

  static void row(Sheet sheet, Object... values) {
    Row row = sheet.createRow(sheet.getPhysicalNumberOfRows());
    int i = 0;
    for (Object v : values) row.createCell(i++).setCellValue(Objects.toString(v, ""));
  }

  public byte[] export(boolean full) throws IOException {
    try (var book = new XSSFWorkbook();
        var out = new ByteArrayOutputStream()) {
      var dash = book.createSheet("Dashboard");
      var qs = book.createSheet("Question Bank");
      var ans = book.createSheet("Answer Bank");
      row(qs, (Object[]) WorkbookColumns.HEADERS);
      row(ans, "ID", "Technology", "Topic", "Question", "Concise answer");
      var all = full ? bank.all() : List.<ObjectNode>of();
      row(dash, "Questions", all.size());
      row(
          dash,
          "Completed",
          all.stream().filter(q -> q.path("status").asText().equals("COMPLETED")).count());
      for (var q : all) {
        row(qs, Arrays.stream(WorkbookColumns.KEYS).map(k -> q.path(k).asText("")).toArray());
        row(
            ans,
            q.get("code").asText(),
            q.get("technology").asText(),
            q.get("topic").asText(),
            q.get("question").asText(),
            q.path("shortAnswer").asText());
      }
      for (String kind : List.of("LinkedIn Inbox", "Test History", "Revision Queue")) {
        var sheet = book.createSheet(kind);
        row(sheet, "ID", "Details", "Date", "Score");
        if (full)
          for (var o :
              kind.startsWith("Revision")
                  ? all
                  : store.list(kind.startsWith("Test") ? "tests" : "linkedin")) {
            if (kind.startsWith("Revision") && !o.hasNonNull("due")) continue;
            row(
                sheet,
                o.get("id"),
                o.path(
                        kind.startsWith("Test")
                            ? "title"
                            : kind.startsWith("Revision") ? "question" : "raw")
                    .asText(),
                o.path("due").asText(o.path("started").asText()),
                o.path("score").asText(""));
          }
      }
      for (Sheet sh : book) {
        sh.createFreezePane(1, 1);
        sh.setDefaultColumnWidth(24);
        sh.setColumnWidth(4, 15000);
      }
      book.write(out);
      return out.toByteArray();
    }
  }
}

package com.interviewprep.excel;

import static com.interviewprep.shared.Validation.check;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.node.ObjectNode;
import com.interviewprep.imports.ImportReviewService;
import com.interviewprep.questions.QuestionBank;
import com.interviewprep.shared.RecordStore;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.TreeMap;
import org.apache.poi.ss.usermodel.Cell;
import org.apache.poi.ss.usermodel.CellType;
import org.apache.poi.ss.usermodel.DataFormatter;
import org.apache.poi.ss.usermodel.Row;
import org.apache.poi.ss.usermodel.Sheet;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

@Service
@Transactional
public class WorkbookImportService {
  private final QuestionBank bank;
  private final RecordStore store;
  private final ImportReviewService review;

  WorkbookImportService(QuestionBank bank, RecordStore store, ImportReviewService review) {
    this.bank = bank;
    this.store = store;
    this.review = review;
  }

  static String cell(Row r, int i) {
    Cell c = r.getCell(i);
    if (c == null) return "";
    if (c.getCellType() == CellType.FORMULA) return "";
    return new DataFormatter(Locale.ROOT).formatCellValue(c).trim();
  }

  public ObjectNode excel(MultipartFile file) {
    check(
        file.getOriginalFilename() != null
            && file.getOriginalFilename().toLowerCase().endsWith(".xlsx"),
        "Choose an .xlsx file");
    List<ObjectNode> items = new ArrayList<>();
    var batch = store.object("file", file.getOriginalFilename());
    try (var input = file.getInputStream();
        var book = new XSSFWorkbook(input)) {
      check(
          book.getExternalLinksTable().isEmpty() && book.getNumberOfSheets() <= 50,
          "External links or too many sheets");
      Map<String, String> answers = new HashMap<>();
      int rows = 0;
      for (Sheet sheet : book) {
        batch.withArray("sheets").add(sheet.getSheetName());
        rows += sheet.getPhysicalNumberOfRows();
        check(rows <= Integer.getInteger("hub.rows", 20000), "Workbook row limit reached");
        boolean back = sheet.getSheetName().equals("Short Answers");
        if (back || sheet.getSheetName().equals("Answer Bank"))
          for (Row r : sheet)
            if (!cell(r, 0).isBlank()) answers.put(cell(r, 0), cell(r, back ? 3 : 4));
      }
      for (Sheet sheet : book) {
        String name = sheet.getSheetName();
        if (Set.of(
                "Dashboard",
                "Short Answers",
                "Answer Bank",
                "LinkedIn Inbox",
                "Test History",
                "Revision Queue")
            .contains(name)) continue;
        Map<Integer, String> map = new TreeMap<>();
        boolean back = name.equals("Question Tracker");
        for (Row r : sheet) {
          if (map.isEmpty()) {
            for (int i = 0; i < Math.min(100, r.getLastCellNum()); i++) {
              String h = cell(r, i);
              for (int j = 0; j < WorkbookColumns.HEADERS.length; j++)
                if (WorkbookColumns.HEADERS[j].equalsIgnoreCase(h))
                  map.put(i, WorkbookColumns.KEYS[j]);
              if (h.equals("ID")) map.put(i, "sourceId");
              if (h.startsWith("Short answer (")) map.put(i, "shortAnswer");
              if (h.startsWith("My notes") || h.startsWith("Notes /")) map.put(i, "notes");
              if (h.equals("Priority")) map.put(i, "priority");
            }
            if (!map.containsValue("question")) map.clear();
            else
              batch
                  .withArray("mapping")
                  .add(store.object("sheet", name, "header", r.getRowNum() + 1, "columns", map));
            continue;
          }
          var o =
              bank.defaults()
                  .put("source", "Excel")
                  .put("sheet", name)
                  .put("row", r.getRowNum() + 1);
          boolean has = false;
          for (var e : map.entrySet()) {
            String v = cell(r, e.getKey());
            if (e.getValue().equals("question")
                && r.getCell(e.getKey()) != null
                && r.getCell(e.getKey()).getCellType() == CellType.FORMULA)
              v = "=" + r.getCell(e.getKey()).getCellFormula();
            if (!v.isEmpty()) {
              o.put(e.getValue(), v);
              has = true;
            }
          }
          if (!has) continue;
          String key = o.path("sourceId").asText(o.path("code").asText());
          o.put("sourceId", o.path("sourceId").asText(key))
              .put("shortAnswer", answers.getOrDefault(key, o.path("shortAnswer").asText()));
          String t = o.path("topic").asText();
          if (!map.containsValue("technology"))
            o.put(
                "technology",
                back ? (t.toLowerCase().contains("java") ? "Core Java" : "Spring Boot") : name);
          if (!map.containsValue("module")) o.put("module", t);
          String status = o.path("status").asText().toUpperCase().replace(' ', '_');
          o.put("status", status.equals("NOT_STARTED") ? "NOT_STARTED" : status);
          String diff = o.path("difficulty").asText().toUpperCase();
          o.put(
              "difficulty",
              switch (diff) {
                case "CORE" -> "MEDIUM";
                case "ADVANCED" -> "HARD";
                default -> diff;
              });
          o.put(
              "important",
              Set.of("yes", "true", "1").contains(o.path("important").asText().toLowerCase()));
          try {
            o.put("confidence", Integer.parseInt(o.path("confidence").asText("0")));
          } catch (NumberFormatException ex) {
            o.put("confidence", -1);
          }
          items.add(o);
          if (o.has("additional"))
            for (String extra : ImportReviewService.split(o.remove("additional").asText()))
              items.add(
                  bank.defaults()
                      .put("technology", o.path("technology").asText())
                      .put("module", o.path("module").asText())
                      .put("topic", t)
                      .put("source", "LinkedIn")
                      .put("question", extra));
        }
      }
    } catch (Exception e) {
      throw new IllegalArgumentException(
          "Could not read workbook. Check file, headers and numeric confidence.");
    }
    check(!items.isEmpty(), "No question rows found");
    review.preview(batch, items);
    return batch.put("id", store.add("imports", batch));
  }

  public ObjectNode batch(long id) {
    return store.get("imports", id);
  }

  public ObjectNode confirm(long id, ObjectNode options) {
    var b = batch(id);
    check(!b.has("summary"), "Already confirmed");
    int added = 0, updated = 0;
    for (JsonNode n : b.path("items")) {
      ObjectNode o = (ObjectNode) n;
      if (o.has("issue")) {
        if (!options.path("update").asBoolean() || !o.has("existing")) continue;
        long qid = o.get("existing").asLong();
        if (!o.path("code").asText().equals(bank.find(qid).code())) continue;
        o.remove(
            List.of("status", "important", "confidence", "created", "studied", "existingText"));
        if (!options.path("notes").asBoolean()) o.remove("notes");
        bank.save(qid, o);
        updated++;
      } else if (bank.match(o) == null) {
        bank.save(null, o);
        added++;
      }
    }
    var summary =
        store.object(
            "added", added, "updated", updated, "skipped", b.get("items").size() - added - updated);
    b.set("summary", summary);
    store.update("imports", id, b);
    return summary;
  }
}

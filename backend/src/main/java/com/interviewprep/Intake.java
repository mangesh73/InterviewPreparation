package com.interviewprep;

import static com.interviewprep.Store.check;

import com.fasterxml.jackson.databind.*;
import com.fasterxml.jackson.databind.node.*;
import java.io.*;
import java.util.*;
import org.apache.poi.ss.usermodel.*;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.springframework.http.*;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/api/v1")
@Transactional
class Intake {
  final Bank bank;
  final Store s;

  Intake(Bank b, Store s) {
    bank = b;
    this.s = s;
  }

  static final String[] keys =
      "code technology module topic question shortAnswer detailedAnswer internalWorking example codeExample followUp additional source url company difficulty status confidence important notes score due type advantages disadvantages sourceId"
          .split(" ");
  static final String[] headers =
      "Question ID|Technology|Module|Topic|Interview Question|Short Answer|Detailed Answer|Internal Working|Practical Example|Code Example|Follow-up Questions|LinkedIn Questions / Additional Questions|Source Type|Source URL|Company|Difficulty|Status|Confidence|Important|My Notes|Last Test Score|Next Revision Date|Question Type|Advantages|Disadvantages|Original ID"
          .split("\\|");

  static String cell(Row r, int i) {
    Cell c = r.getCell(i);
    if (c == null) return "";
    if (c.getCellType() == CellType.FORMULA) return "";
    return new DataFormatter(Locale.ROOT).formatCellValue(c).trim();
  }

  static List<String> split(String raw) {
    return Arrays.stream(
            raw.strip()
                .split(
                    "(?m)(?:^|\\R)\\h*(?:[-•▪*►✅]|\\d+[.)#:])\\h*|\\R\\s*\\R|(?<=\\?)\\s+(?=[A-Z])|\\R(?=[^\\r\\n]+\\?\\h*$)"))
        .map(String::strip)
        .filter(a -> !a.isBlank())
        .toList();
  }

  void preview(ObjectNode batch, List<ObjectNode> items) {
    Set<String> codes = new HashSet<>(), seen = new HashSet<>();
    for (var o : items) {
      try {
        bank.validate(o);
        String key = o.path("code").asText(o.path("sourceId").asText());
        if (!key.isBlank() && !codes.add(key)) o.put("issue", "Repeated ID");
        else if (!seen.add(bank.scope(o) + "|" + Bank.norm(o.path("question").asText())))
          o.put("issue", "Repeated question");
        else {
          Question existing = bank.repo.findByCode(o.path("code").asText()).orElse(null);
          if (existing == null) existing = bank.match(o);
          if (existing == null && !key.isBlank())
            existing =
                s
                    .db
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
            existing = bank.repo.findByCode(o.path("sourceId").asText()).orElse(null);
          if (existing != null)
            o.put("issue", "Duplicate")
                .put("existing", existing.id)
                .put("existingText", existing.data.path("question").asText())
                .put("version", existing.version);
        }
      } catch (IllegalArgumentException ex) {
        o.put("issue", ex.getMessage());
      }
    }
    batch.set("items", s.mapper.valueToTree(items));
  }

  @PostMapping("/imports/excel/preview")
  ObjectNode excel(@RequestParam MultipartFile file) {
    check(
        file.getOriginalFilename() != null
            && file.getOriginalFilename().toLowerCase().endsWith(".xlsx"),
        "Choose an .xlsx file");
    List<ObjectNode> items = new ArrayList<>();
    var batch = s.object("file", file.getOriginalFilename());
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
              for (int j = 0; j < headers.length; j++)
                if (headers[j].equalsIgnoreCase(h)) map.put(i, keys[j]);
              if (h.equals("ID")) map.put(i, "sourceId");
              if (h.startsWith("Short answer (")) map.put(i, "shortAnswer");
              if (h.startsWith("My notes") || h.startsWith("Notes /")) map.put(i, "notes");
              if (h.equals("Priority")) map.put(i, "priority");
            }
            if (!map.containsValue("question")) map.clear();
            else
              batch
                  .withArray("mapping")
                  .add(s.object("sheet", name, "header", r.getRowNum() + 1, "columns", map));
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
            for (String extra : split(o.remove("additional").asText()))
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
    preview(batch, items);
    return batch.put("id", s.add("imports", batch));
  }

  @GetMapping("/imports/{id}")
  ObjectNode batch(@PathVariable long id) {
    return s.get("imports", id);
  }

  @PostMapping("/imports/{id}/confirm")
  ObjectNode confirm(@PathVariable long id, @RequestBody ObjectNode options) {
    var b = batch(id);
    check(!b.has("summary"), "Already confirmed");
    int added = 0, updated = 0;
    for (JsonNode n : b.path("items")) {
      ObjectNode o = (ObjectNode) n;
      if (o.has("issue")) {
        if (!options.path("update").asBoolean() || !o.has("existing")) continue;
        long qid = o.get("existing").asLong();
        if (!o.path("code").asText().equals(bank.find(qid).code)) continue;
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
        s.object(
            "added", added, "updated", updated, "skipped", b.get("items").size() - added - updated);
    b.set("summary", summary);
    s.update("imports", id, b);
    return summary;
  }

  record PostCategory(String category) {}

  // A category groups an entire saved post; it is independent of the study tree.
  String normalizeCategory(String category) {
    check(category != null, "Supply a category or an empty string");
    var name = category.strip().replaceAll("[\\p{Z}\\s]+", " ");
    check(name.length() <= 60, "Use at most 60 characters for the category");
    return name;
  }

  @PutMapping("/linkedin/inbox/{id}/category")
  ObjectNode changeCategory(@PathVariable long id, @RequestBody PostCategory input) {
    var post = get(id);
    var name = normalizeCategory(input.category());
    s.update("linkedin", id, post.put("category", name));
    return s.object("category", name);
  }

  @PostMapping("/linkedin/inbox")
  ObjectNode post(@RequestBody ObjectNode o) {
    check(!o.path("raw").asText().isBlank(), "Paste post first");
    boolean extract = o.path("extractQuestions").asBoolean(false);
    o.remove(List.of("approved", "id", "items", "answerVersion", "answerPoints", "answerText",
        "extractQuestions"));
    o.put("category", normalizeCategory(o.path("category").asText("")));
    String raw = o.path("raw").asText();
    var questions = extract ? split(raw) : List.of(raw);
    var list =
        questions.stream()
            .map(
                q ->
                    bank.defaults()
                        .<ObjectNode>setAll(o.deepCopy().<ObjectNode>without(List.of("raw", "category")))
                        .put("source", "LinkedIn")
                        .put("question", q))
            .toList();
    check(!list.isEmpty(), "Enter at least one question");
    preview(o, list);
    return o.put("id", s.add("linkedin", o));
  }

  static ObjectNode withAnswers(ObjectNode post) {
    // Keep legacy answer points even if a draft row is later removed or reordered.
    if (!post.has("answerText")) {
      StringJoiner answers = new StringJoiner("\n\n");
      for (var row : post.path("items")) {
        if (!row.path("answerPoints").isEmpty()) {
          var lines = new StringJoiner("\n");
          lines.add(row.path("question").asText());
          for (var point : row.path("answerPoints")) lines.add("• " + point.asText());
          answers.add(lines.toString());
        }
      }
      if (answers.length() > 0) post.put("answerText", answers.toString());
    }
    return post;
  }

  static List<ObjectNode> savedPosts(Store store) {
    var posts=store.list("linkedin");
    posts.forEach(Intake::withAnswers);
    return posts;
  }

  @GetMapping("/linkedin/inbox")
  Object inbox() {
    return savedPosts(s);
  }

  @GetMapping("/linkedin/inbox/{id}")
  ObjectNode get(@PathVariable long id) {
    return withAnswers(s.get("linkedin",id));
  }

  @PostMapping("/linkedin/inbox/{id}/extract")
  Object extract(@PathVariable long id) {
    return get(id).path("items");
  }

  record PostAnswers(long version, String text) {}

  @PutMapping("/linkedin/inbox/{id}/answers")
  ObjectNode saveAnswers(@PathVariable long id, @RequestBody PostAnswers input) {
    var post = get(id);
    check(input.text() != null && input.text().length() <= 200_000,
        "Use up to 200,000 characters per post");
    long version = post.path("answerVersion").asLong();
    check(version == input.version(), "Answers changed. Reopen this post before saving.");
    post.put("answerText", input.text()).put("answerVersion", version + 1);
    s.update("linkedin", id, post);
    return s.object("answerText", input.text(), "answerVersion", version + 1);
  }

  @PutMapping("/linkedin/inbox/{id}/items")
  ObjectNode edit(@PathVariable long id, @RequestBody List<ObjectNode> items,
      @RequestParam(defaultValue="0") long answerVersion) {
    var o = get(id);
    check(o.path("answerVersion").asLong()==answerVersion,
        "This post has changed. Reopen it before editing.");
    check(!o.has("approved"), "Already imported");
    for (var item : items) item.remove(List.of("raw", "issue", "existing", "existingText", "id",
        "items","answerPoints","answerText","answerVersion"));
    preview(o, items);
    o.put("answerVersion",answerVersion+1);
    s.update("linkedin", id, o);
    return o;
  }

  @PostMapping("/linkedin/inbox/{id}/approve")
  ObjectNode approve(@PathVariable long id) {
    var o = get(id);
    check(!o.has("approved"), "Already approved");
    check(!o.path("items").isEmpty(), "Add a question before approving");
    for (JsonNode n : o.path("items")) {
      var item = (ObjectNode) n;
      if (item.path("decision").asText().equals("Skip")) continue;
      bank.validate(item);
      var q = bank.match(item);
      if (q == null) {
        check(
            !item.path("decision").asText().equals("Attach"), "Recheck duplicate before attaching");
        // Personal recall points belong to the saved post, even after import.
        bank.save(null, item.deepCopy().<ObjectNode>without(List.of("answerPoints","answerText","answerVersion")));
      } else {
        check(
            item.path("existing").asLong() == q.id
                && item.path("decision").asText().equals("Attach"),
            "Review duplicates first");
        var data = q.data.deepCopy();
        data.withArray("sources")
            .add(
                s.object(
                    "source",
                    "LinkedIn",
                    "inbox",
                    id,
                    "url",
                    item.path("url"),
                    "company",
                    item.path("company")));
        q.data = data;
      }
    }
    s.update("linkedin", id, o.put("approved", true));
    return o;
  }

  static void row(Sheet sheet, Object... values) {
    Row row = sheet.createRow(sheet.getPhysicalNumberOfRows());
    int i = 0;
    for (Object v : values) row.createCell(i++).setCellValue(Objects.toString(v, ""));
  }

  @GetMapping({"/exports/excel", "/exports/template"})
  ResponseEntity<byte[]> export(jakarta.servlet.http.HttpServletRequest req) throws IOException {
    boolean full = req.getRequestURI().endsWith("excel");
    try (var book = new XSSFWorkbook();
        var out = new ByteArrayOutputStream()) {
      var dash = book.createSheet("Dashboard");
      var qs = book.createSheet("Question Bank");
      var ans = book.createSheet("Answer Bank");
      row(qs, (Object[]) headers);
      row(ans, "ID", "Technology", "Topic", "Question", "Concise answer");
      var all = full ? bank.all() : List.<ObjectNode>of();
      row(dash, "Questions", all.size());
      row(
          dash,
          "Completed",
          all.stream().filter(q -> q.path("status").asText().equals("COMPLETED")).count());
      for (var q : all) {
        row(qs, Arrays.stream(keys).map(k -> q.path(k).asText("")).toArray());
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
                  : s.list(kind.startsWith("Test") ? "tests" : "linkedin")) {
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
      return ResponseEntity.ok()
          .header(
              "Content-Disposition",
              "attachment; filename=InterviewPrep-" + (full ? "Master" : "Template") + ".xlsx")
          .contentType(
              MediaType.parseMediaType(
                  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"))
          .body(out.toByteArray());
    }
  }
}

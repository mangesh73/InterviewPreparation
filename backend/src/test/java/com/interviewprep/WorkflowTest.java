package com.interviewprep;

import static org.junit.jupiter.api.Assertions.*;

import com.fasterxml.jackson.databind.node.ObjectNode;
import com.interviewprep.excel.WorkbookImportService;
import com.interviewprep.linkedin.InboxService;
import com.interviewprep.practice.EvaluationService;
import com.interviewprep.practice.PracticeService;
import com.interviewprep.practice.TestPdfService;
import com.interviewprep.questions.QuestionBank;
import com.interviewprep.questions.QuestionService;
import com.interviewprep.questions.RoadmapService;
import com.interviewprep.shared.RecordStore;
import java.nio.file.*;
import java.util.*;
import org.junit.jupiter.api.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.dao.OptimisticLockingFailureException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.transaction.annotation.Transactional;

@ActiveProfiles("test")
@SpringBootTest
@Transactional
@org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable(
    named = "DB_URL",
    matches = ".*prep_verify$")
class WorkflowTest {
  @Autowired RecordStore s;
  @Autowired JdbcTemplate jdbc;
  @Autowired PracticeService exams;
  @Autowired EvaluationService evaluation;
  @Autowired TestPdfService pdf;
  @Autowired QuestionService api;
  @Autowired RoadmapService roadmap;
  @Autowired jakarta.persistence.EntityManager entityManager;
  @Autowired InboxService intake;
  @Autowired WorkbookImportService workbooks;
  @Autowired QuestionBank bank;

  ObjectNode seed() {
    return api.create(
        bank.defaults()
            .put("technology", "Core Java")
            .put("module", "Collections")
            .put("topic", "Map")
            .put("question", "How does resize work?")
            .put("shortAnswer", "Reference"));
  }

  @Test
  void trackers() throws Exception {
    int baseline = bank.all().size();
    for (String name : List.of("Frontend", "Spring_Boot")) {
      var path = Path.of("../question-bank/imports/" + name + "_Interview_Tracker.xlsx");
      Assumptions.assumeTrue(Files.exists(path));
      var file =
          new MockMultipartFile(
              "file",
              path.getFileName().toString(),
              "application/octet-stream",
              Files.readAllBytes(path));
      var preview = workbooks.excel(file);
      int n = name.equals("Frontend") ? 436 : 142;
      assertEquals(n, preview.get("items").size());
      for (var q : preview.get("items")) {
        assertFalse(q.has("issue"), q.toString());
        assertFalse(q.path("shortAnswer").asText().isBlank());
      }
      assertEquals(
          n, workbooks.confirm(preview.get("id").asLong(), s.object()).get("added").asInt());
      assertEquals(
          n,
          workbooks
              .confirm(workbooks.excel(file).get("id").asLong(), s.object())
              .get("skipped")
              .asInt());
    }
    assertEquals(baseline + 578, bank.all().size());
  }

  @Test
  void takeTest() throws Exception {
    var q = seed();
    long id = q.get("id").asLong();
    assertNotNull(bank.match(q.deepCopy().put("question", " how  DOES resize work ")));
    var test = exams.generate(s.object("ids", List.of(id), "count", 1, "marks", 10, "minutes", 1));
    long tid = test.get("id").asLong();
    var live = exams.start(tid);
    var a = live.path("questions").get(0);
    assertFalse(a.has("shortAnswer"));
    long item = a.get("testQuestionId").asLong();
    var answer = new PracticeService.Save("Answer", 0);
    exams.save(tid, item, answer);
    assertEquals(1, exams.save(tid, item, answer).get("version").asInt());
    assertThrows(
        OptimisticLockingFailureException.class,
        () -> exams.save(tid, item, new PracticeService.Save("Old", 0)));
    api.archive(id);
    exams.submit(tid);
    var done = exams.submit(tid);
    assertEquals("Reference", done.path("questions").get(0).get("shortAnswer").asText());
    assertThrows(IllegalArgumentException.class, () -> exams.save(tid, item, answer));
    assertTrue(pdf.pdf(tid).length > 500);
    var result =
        s.object(
            "score",
            7,
            "maxScore",
            10,
            "feedback",
            "Good",
            "idealAnswer",
            "More",
            "missingConcepts",
            List.of(),
            "followUpQuestions",
            List.of(),
            "revisionRequired",
            true,
            "testQuestionId",
            String.valueOf(item));
    var input =
        s.object(
            "schemaVersion",
            1,
            "testId",
            "TEST-" + tid,
            "overallFeedback",
            "Good",
            "results",
            List.of(result));
    assertEquals(7, evaluation.preview(tid, input).get("score").asInt());
    assertEquals(
        0,
        jdbc.queryForObject("select count(*) from revision where question=?", Integer.class, id));
    evaluation.confirm(tid, input);
    evaluation.confirm(tid, input);
    assertEquals(
        1,
        jdbc.queryForObject("select count(*) from revision where question=?", Integer.class, id));
  }

  @Test
  void expiry() {
    var q = seed();
    var t =
        exams.generate(
            s.object("ids", List.of(q.get("id")), "count", 1, "minutes", 10, "marks", 5));
    long id = t.get("id").asLong();
    exams.start(id);
    s.update("tests", id, exams.state(id).put("deadline", 1));
    assertEquals("EXPIRED", exams.detail(id).path("status").asText());
  }

  @Test
  void curriculumHasStudyCardsAndCompleteOutlines() {
    var cards =
        bank.all().stream()
            .filter(q -> q.path("source").asText().equals("InterviewPrep Hub"))
            .toList();
    assertEquals(43, cards.size());
    for (var card : cards) {
      bank.validate(card);
      assertFalse(card.path("shortAnswer").asText().isBlank());
      assertNotNull(bank.match(card));
    }
    assertEquals(
        0,
        jdbc.queryForObject(
            """
            select count(*) from node root join node m on m.parent=root.id
            where root.parent is null and not exists(select 1 from node k where k.parent=m.id)
            """,
            Integer.class));
  }

  @Test
  void inboxKeepsDraftUntilApproval() {
    var draft =
        s.object(
            "technology",
            "Core Java",
            "module",
            "OOP",
            "topic",
            "Classes",
            "raw",
            "1. What is object identity?\n2. Why prefer immutable value types?");
    long id = intake.post(draft.put("extractQuestions", true)).path("id").asLong();
    var items = intake.get(id).path("items");
    assertEquals(2, items.size());
    var first = (ObjectNode) items.get(0);
    assertNull(bank.match(first));
    intake.approve(id);
    assertNotNull(bank.match(first));
    assertTrue(intake.get(id).path("approved").asBoolean());
    assertThrows(IllegalArgumentException.class, () -> intake.approve(id));
  }

  @Test
  void topicCompletionRestoresOnlyItsOwnChanges() {
    var first = seed();
    var other =
        api.create(
            bank.defaults()
                .put("technology", "Core Java")
                .put("module", "Collections")
                .put("topic", "Map")
                .put("question", "Why use a map?")
                .put("status", "INTERVIEW_READY"));
    long id = first.get("id").asLong(), ready = other.get("id").asLong();
    long lesson = bank.node(bank.node(bank.node(null, "Core Java"), "Collections"), "Map");
    var versions = Map.of(id, first.get("version").asLong(), ready, other.get("version").asLong());
    roadmap.completeTopic(lesson, new RoadmapService.TopicChange(true, versions));
    entityManager.flush();
    assertEquals("COMPLETED", api.detail(id).get("status").asText());
    assertEquals("INTERVIEW_READY", api.detail(ready).get("status").asText());
    roadmap.completeTopic(
        lesson,
        new RoadmapService.TopicChange(
            false, Map.of(id, bank.find(id).version(), ready, bank.find(ready).version())));
    assertEquals("NOT_STARTED", api.detail(id).get("status").asText());
    assertEquals("INTERVIEW_READY", api.detail(ready).get("status").asText());
    long empty = bank.node(bank.node(bank.node(null, "Core Java"), "Collections"), "Empty topic");
    roadmap.completeTopic(empty, new RoadmapService.TopicChange(true, Map.of()));
    assertTrue(s.list("topic:" + empty).getFirst().get("completed").asBoolean());
    roadmap.completeTopic(empty, new RoadmapService.TopicChange(false, Map.of()));
    assertTrue(s.list("topic:" + empty).isEmpty());
  }

  @Test
  void wholePostAndAnswersRetainNumberingAndBlankLines() {
    String raw = "1. What does a proxy do?\n2. How do you test it?";
    var post =
        intake.post(
            s.object("technology", "Core Java", "module", "AOP", "topic", "Proxy", "raw", raw));
    long id = post.get("id").asLong();
    assertEquals(1, post.path("items").size());
    var first = (ObjectNode) post.path("items").get(0);
    assertEquals(raw, first.get("question").asText());
    String text = "1. Validate input.\n  Keep the details.\n\n2. Try a spy.";
    intake.saveAnswers(id, new InboxService.PostAnswers(0, text));
    assertEquals(text, intake.get(id).path("answerText").asText());
    assertThrows(
        IllegalArgumentException.class,
        () -> intake.saveAnswers(id, new InboxService.PostAnswers(0, "stale")));
    intake.approve(id);
    assertFalse(bank.match(first).data().has("answerText"));
    intake.saveAnswers(id, new InboxService.PostAnswers(1, "One revised answer"));
    assertEquals("One revised answer", intake.get(id).path("answerText").asText());
    assertTrue(intake.get(id).path("approved").asBoolean());
  }

  @Test
  void oldAnswersRemainAvailableWhenReviewRowsChange() {
    var post =
        intake.post(
            s.object(
                "raw",
                "1. What is a list?\n2. What is a set?",
                "technology",
                "Core Java",
                "module",
                "Collections",
                "topic",
                "Lists",
                "extractQuestions",
                true));
    long id = post.path("id").asLong();
    var first = (ObjectNode) post.path("items").get(0);
    first.putArray("answerPoints").add("Keeps order");
    ((ObjectNode) post.path("items").get(1)).putArray("answerPoints").add("Unique values");
    s.update("linkedin", id, post);
    var saved = intake.edit(id, List.of(first), 0);
    assertEquals(
        "What is a list?\n• Keeps order\n\nWhat is a set?\n• Unique values",
        saved.path("answerText").asText());
  }

  @Test
  void postCategoryIsIndependentOfQuestionsAndAnswers() {
    var draft =
        s.object(
            "technology",
            "Core Java",
            "module",
            "Collections",
            "topic",
            "Lists",
            "raw",
            "How do lists grow?",
            "category",
            "  Java   Backend  ");
    var post = intake.post(draft);
    long id = post.get("id").asLong();
    assertEquals("Java Backend", intake.get(id).get("category").asText());
    assertFalse(post.path("items").get(0).has("category"));
    intake.saveAnswers(id, new InboxService.PostAnswers(0, "Resize"));
    intake.approve(id);
    var before = intake.get(id);
    intake.changeCategory(id, new InboxService.PostCategory("System Design"));
    var after = intake.get(id);
    assertEquals("System Design", after.get("category").asText());
    assertEquals(before.get("items"), after.get("items"));
    assertTrue(after.path("approved").asBoolean());
    assertThrows(
        IllegalArgumentException.class,
        () -> intake.changeCategory(id, new InboxService.PostCategory("x".repeat(61))));
    intake.changeCategory(id, new InboxService.PostCategory(""));
    assertTrue(intake.get(id).get("category").asText().isEmpty());
  }
}

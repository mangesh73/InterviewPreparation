package com.interviewprep.linkedin;

import static com.interviewprep.shared.Validation.check;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.node.ObjectNode;
import com.interviewprep.imports.ImportReviewService;
import com.interviewprep.questions.QuestionBank;
import com.interviewprep.shared.RecordStore;
import java.util.List;
import java.util.StringJoiner;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional
public class InboxService {
  private final QuestionBank bank;
  private final RecordStore store;
  private final ImportReviewService review;

  InboxService(QuestionBank bank, RecordStore store, ImportReviewService review) {
    this.bank = bank;
    this.store = store;
    this.review = review;
  }

  public record PostCategory(String category) {}

  // A category groups an entire saved post; it is independent of the study tree.
  String normalizeCategory(String category) {
    check(category != null, "Supply a category or an empty string");
    var name = category.strip().replaceAll("[\\p{Z}\\s]+", " ");
    check(name.length() <= 60, "Use at most 60 characters for the category");
    return name;
  }

  public ObjectNode changeCategory(long id, PostCategory input) {
    var post = get(id);
    var name = normalizeCategory(input.category());
    store.update("linkedin", id, post.put("category", name));
    return store.object("category", name);
  }

  public ObjectNode post(ObjectNode o) {
    check(!o.path("raw").asText().isBlank(), "Paste post first");
    boolean extract = o.path("extractQuestions").asBoolean(false);
    o.remove(
        List.of(
            "approved",
            "id",
            "items",
            "answerVersion",
            "answerPoints",
            "answerText",
            "extractQuestions"));
    o.put("category", normalizeCategory(o.path("category").asText("")));
    String raw = o.path("raw").asText();
    var questions = extract ? ImportReviewService.split(raw) : List.of(raw);
    var list =
        questions.stream()
            .map(
                q ->
                    bank.defaults()
                        .<ObjectNode>setAll(
                            o.deepCopy().<ObjectNode>without(List.of("raw", "category")))
                        .put("source", "LinkedIn")
                        .put("question", q))
            .toList();
    check(!list.isEmpty(), "Enter at least one question");
    review.preview(o, list);
    return o.put("id", store.add("linkedin", o));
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

  public List<ObjectNode> savedPosts() {
    var posts = store.list("linkedin");
    posts.forEach(InboxService::withAnswers);
    return posts;
  }

  public Object inbox() {
    return savedPosts();
  }

  public ObjectNode get(long id) {
    return withAnswers(store.get("linkedin", id));
  }

  public Object extract(long id) {
    return get(id).path("items");
  }

  public record PostAnswers(long version, String text) {}

  public ObjectNode saveAnswers(long id, PostAnswers input) {
    var post = get(id);
    check(
        input.text() != null && input.text().length() <= 200_000,
        "Use up to 200,000 characters per post");
    long version = post.path("answerVersion").asLong();
    check(version == input.version(), "Answers changed. Reopen this post before saving.");
    post.put("answerText", input.text()).put("answerVersion", version + 1);
    store.update("linkedin", id, post);
    return store.object("answerText", input.text(), "answerVersion", version + 1);
  }

  public ObjectNode edit(long id, List<ObjectNode> items, long answerVersion) {
    var o = get(id);
    check(
        o.path("answerVersion").asLong() == answerVersion,
        "This post has changed. Reopen it before editing.");
    check(!o.has("approved"), "Already imported");
    for (var item : items)
      item.remove(
          List.of(
              "raw",
              "issue",
              "existing",
              "existingText",
              "id",
              "items",
              "answerPoints",
              "answerText",
              "answerVersion"));
    review.preview(o, items);
    o.put("answerVersion", answerVersion + 1);
    store.update("linkedin", id, o);
    return o;
  }

  public ObjectNode approve(long id) {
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
        bank.save(
            null,
            item.deepCopy()
                .<ObjectNode>without(List.of("answerPoints", "answerText", "answerVersion")));
      } else {
        check(
            item.path("existing").asLong() == q.id()
                && item.path("decision").asText().equals("Attach"),
            "Review duplicates first");
        var data = q.data().deepCopy();
        data.withArray("sources")
            .add(
                store.object(
                    "source",
                    "LinkedIn",
                    "inbox",
                    id,
                    "url",
                    item.path("url"),
                    "company",
                    item.path("company")));
        q.replaceData(data);
      }
    }
    store.update("linkedin", id, o.put("approved", true));
    return o;
  }
}

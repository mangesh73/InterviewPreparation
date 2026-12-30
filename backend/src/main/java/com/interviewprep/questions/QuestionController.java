package com.interviewprep.questions;

import com.fasterxml.jackson.databind.node.ObjectNode;
import java.util.Map;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1")
public class QuestionController {
  private final QuestionService service;

  QuestionController(QuestionService service) {
    this.service = service;
  }

  @GetMapping("/questions")
  public ObjectNode page(
      @RequestParam Map<String, String> filters,
      @RequestParam(defaultValue = "0") int page,
      @RequestParam(defaultValue = "25") int size,
      @RequestParam(defaultValue = "id") String sort) {
    return service.page(filters, page, size, sort);
  }

  @GetMapping("/questions/{id}/history")
  public Object questionHistory(@PathVariable long id) {
    return service.questionHistory(id);
  }

  @GetMapping("/questions/{id}")
  public ObjectNode detail(@PathVariable long id) {
    return service.detail(id);
  }

  @PostMapping("/questions")
  public ObjectNode create(@RequestBody ObjectNode input) {
    return service.create(input);
  }

  @PutMapping("/questions/{id}")
  public ObjectNode edit(@PathVariable long id, @RequestBody ObjectNode input) {
    return service.edit(id, input);
  }

  @DeleteMapping("/questions/{id}")
  public void archive(@PathVariable long id) {
    service.archive(id);
  }

  @PatchMapping("/questions/{id}/progress")
  public ObjectNode progress(@PathVariable long id, @RequestBody ObjectNode input) {
    return service.progress(id, input);
  }

  @PutMapping("/questions/{id}/notes")
  public ObjectNode notes(@PathVariable long id, @RequestBody ObjectNode input) {
    return service.notes(id, input);
  }

  @PostMapping("/questions/{id}/restore")
  public void restore(@PathVariable long id) {
    service.restore(id);
  }

  @GetMapping("/archive")
  public Object archived() {
    return service.archived();
  }

  @PostMapping("/questions/bulk-progress")
  public void bulk(@RequestBody ObjectNode input) {
    service.bulk(input);
  }
}

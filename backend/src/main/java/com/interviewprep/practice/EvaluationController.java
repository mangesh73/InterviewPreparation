package com.interviewprep.practice;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.node.ObjectNode;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1")
public class EvaluationController {
  private final EvaluationService service;

  EvaluationController(EvaluationService service) {
    this.service = service;
  }

  @PostMapping("/tests/{id}/evaluation/preview")
  public ObjectNode preview(@PathVariable long id, @RequestBody ObjectNode input) {
    return service.preview(id, input);
  }

  @PostMapping("/tests/{id}/evaluation")
  public ObjectNode confirm(@PathVariable long id, @RequestBody ObjectNode input) {
    return service.confirm(id, input);
  }

  @GetMapping("/tests/{id}/evaluation")
  public JsonNode evaluation(@PathVariable long id) {
    return service.evaluation(id);
  }
}

package com.interviewprep.practice;

import com.fasterxml.jackson.databind.node.ObjectNode;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1")
public class PracticeController {
  private final PracticeService service;

  PracticeController(PracticeService service) {
    this.service = service;
  }

  @PostMapping("/tests")
  public ObjectNode generate(@RequestBody ObjectNode config) {
    return service.generate(config);
  }

  @GetMapping({"/tests", "/analytics/test-history"})
  public Object history() {
    return service.history();
  }

  @GetMapping("/tests/{id}")
  public ObjectNode detail(@PathVariable long id) {
    return service.detail(id);
  }

  @PostMapping("/tests/{id}/start")
  public ObjectNode start(@PathVariable long id) {
    return service.start(id);
  }

  @PutMapping("/tests/{id}/answers/{qid}")
  public ObjectNode save(
      @PathVariable long id, @PathVariable long qid, @RequestBody PracticeService.Save body) {
    return service.save(id, qid, body);
  }

  @PatchMapping("/tests/{id}/questions/{qid}/review")
  public void review(@PathVariable long id, @PathVariable long qid, @RequestBody ObjectNode input) {
    service.review(id, qid, input);
  }

  @PostMapping("/tests/{id}/submit")
  public ObjectNode submit(@PathVariable long id) {
    return service.submit(id);
  }
}

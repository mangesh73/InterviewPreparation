package com.interviewprep.linkedin;

import com.fasterxml.jackson.databind.node.ObjectNode;
import java.util.List;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1")
public class InboxController {
  private final InboxService service;

  InboxController(InboxService service) {
    this.service = service;
  }

  @PutMapping("/linkedin/inbox/{id}/category")
  public ObjectNode changeCategory(
      @PathVariable long id, @RequestBody InboxService.PostCategory input) {
    return service.changeCategory(id, input);
  }

  @PostMapping("/linkedin/inbox")
  public ObjectNode post(@RequestBody ObjectNode o) {
    return service.post(o);
  }

  @GetMapping("/linkedin/inbox")
  public Object inbox() {
    return service.inbox();
  }

  @GetMapping("/linkedin/inbox/{id}")
  public ObjectNode get(@PathVariable long id) {
    return service.get(id);
  }

  @PostMapping("/linkedin/inbox/{id}/extract")
  public Object extract(@PathVariable long id) {
    return service.extract(id);
  }

  @PutMapping("/linkedin/inbox/{id}/answers")
  public ObjectNode saveAnswers(
      @PathVariable long id, @RequestBody InboxService.PostAnswers input) {
    return service.saveAnswers(id, input);
  }

  @PutMapping("/linkedin/inbox/{id}/items")
  public ObjectNode edit(
      @PathVariable long id,
      @RequestBody List<ObjectNode> items,
      @RequestParam(defaultValue = "0") long answerVersion) {
    return service.edit(id, items, answerVersion);
  }

  @PostMapping("/linkedin/inbox/{id}/approve")
  public ObjectNode approve(@PathVariable long id) {
    return service.approve(id);
  }
}

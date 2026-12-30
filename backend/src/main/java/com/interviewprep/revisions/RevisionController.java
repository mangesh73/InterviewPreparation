package com.interviewprep.revisions;

import com.fasterxml.jackson.databind.node.ObjectNode;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1")
public class RevisionController {
  private final RevisionService service;

  RevisionController(RevisionService service) {
    this.service = service;
  }

  @GetMapping("/revisions")
  public Object revisions() {
    return service.revisions();
  }

  @PatchMapping("/revisions/{id}")
  public void move(@PathVariable long id, @RequestBody ObjectNode o) {
    service.move(id, o);
  }

  @PostMapping("/revisions/{id}/complete")
  public void complete(@PathVariable long id) {
    service.complete(id);
  }
}

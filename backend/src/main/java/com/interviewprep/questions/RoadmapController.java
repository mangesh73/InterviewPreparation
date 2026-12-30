package com.interviewprep.questions;

import com.fasterxml.jackson.databind.node.ObjectNode;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1")
public class RoadmapController {
  private final RoadmapService service;

  RoadmapController(RoadmapService service) {
    this.service = service;
  }

  @PutMapping("/topics/{id}/completion")
  public void completeTopic(@PathVariable long id, @RequestBody RoadmapService.TopicChange change) {
    service.completeTopic(id, change);
  }

  @GetMapping({"/technologies", "/technologies/{id}/modules", "/modules/{id}/topics"})
  public Object nodes(@PathVariable(required = false) Long id) {
    return service.nodes(id);
  }

  @PostMapping({"/technologies", "/modules", "/topics"})
  public Object add(@RequestBody ObjectNode o) {
    return service.add(o);
  }

  @PutMapping({"/technologies/{id}", "/modules/{id}", "/topics/{id}"})
  public void rename(@PathVariable long id, @RequestBody ObjectNode o) {
    service.rename(id, o);
  }
}

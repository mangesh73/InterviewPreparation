package com.interviewprep.projects;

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
public class ProjectController {
  private final ProjectService service;

  ProjectController(ProjectService service) {
    this.service = service;
  }

  @GetMapping("/projects")
  public Object projects() {
    return service.projects();
  }

  @GetMapping("/projects/{id}")
  public Object project(@PathVariable long id) {
    return service.project(id);
  }

  @PostMapping("/projects")
  public Object createProject(@RequestBody ObjectNode o) {
    return service.createProject(o);
  }

  @PutMapping("/projects/{id}")
  public void project(@PathVariable long id, @RequestBody ObjectNode o) {
    service.project(id, o);
  }

  @PostMapping("/projects/{id}/questions")
  public void link(@PathVariable long id, @RequestBody ObjectNode o) {
    service.link(id, o);
  }
}

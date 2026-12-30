package com.interviewprep.dashboard;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1")
public class DashboardController {
  private final DashboardService service;

  DashboardController(DashboardService service) {
    this.service = service;
  }

  @GetMapping("/analytics/weak-topics")
  public Object weakTopics() {
    return service.weakTopics();
  }

  @GetMapping({"/dashboard", "/analytics/technologies"})
  public Object dashboard() {
    return service.dashboard();
  }
}

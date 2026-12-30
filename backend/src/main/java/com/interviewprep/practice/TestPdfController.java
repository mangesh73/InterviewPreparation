package com.interviewprep.practice;

import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1")
public class TestPdfController {
  private final TestPdfService service;

  TestPdfController(TestPdfService service) {
    this.service = service;
  }

  @GetMapping("/tests/{id}/pdf")
  public ResponseEntity<byte[]> pdf(@PathVariable long id) throws Exception {
    return ResponseEntity.ok()
        .contentType(MediaType.APPLICATION_PDF)
        .header("Content-Disposition", "attachment; filename=InterviewPrep_TEST-" + id + ".pdf")
        .body(service.pdf(id));
  }
}

package com.interviewprep.excel;

import java.io.IOException;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1")
public class WorkbookExportController {
  private final WorkbookExportService service;

  WorkbookExportController(WorkbookExportService service) {
    this.service = service;
  }

  @GetMapping({"/exports/excel", "/exports/template"})
  public ResponseEntity<byte[]> export(jakarta.servlet.http.HttpServletRequest req)
      throws IOException {
    boolean full = req.getRequestURI().endsWith("excel");
    return ResponseEntity.ok()
        .header(
            "Content-Disposition",
            "attachment; filename=InterviewPrep-" + (full ? "Master" : "Template") + ".xlsx")
        .contentType(
            MediaType.parseMediaType(
                "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"))
        .body(service.export(full));
  }
}

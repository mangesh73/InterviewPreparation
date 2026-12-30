package com.interviewprep.excel;

import com.fasterxml.jackson.databind.node.ObjectNode;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/api/v1")
public class WorkbookImportController {
  private final WorkbookImportService service;

  WorkbookImportController(WorkbookImportService service) {
    this.service = service;
  }

  @PostMapping("/imports/excel/preview")
  public ObjectNode excel(@RequestParam MultipartFile file) {
    return service.excel(file);
  }

  @GetMapping("/imports/{id}")
  public ObjectNode batch(@PathVariable long id) {
    return service.batch(id);
  }

  @PostMapping("/imports/{id}/confirm")
  public ObjectNode confirm(@PathVariable long id, @RequestBody ObjectNode options) {
    return service.confirm(id, options);
  }
}

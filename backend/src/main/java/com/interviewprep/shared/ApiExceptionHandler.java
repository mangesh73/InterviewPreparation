package com.interviewprep.shared;

import jakarta.servlet.http.HttpServletRequest;
import java.time.Instant;
import java.util.Map;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.dao.EmptyResultDataAccessException;
import org.springframework.dao.OptimisticLockingFailureException;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

@RestControllerAdvice
class ApiExceptionHandler {
  @ExceptionHandler(Exception.class)
  ResponseEntity<?> error(Exception e, HttpServletRequest r) {
    int status =
        e instanceof EmptyResultDataAccessException
            ? 404
            : e instanceof DataIntegrityViolationException
                    || e instanceof OptimisticLockingFailureException
                ? 409
                : e instanceof java.time.DateTimeException
                        || e
                            instanceof
                            org.springframework.web.method.annotation
                                .MethodArgumentTypeMismatchException
                        || e instanceof IllegalArgumentException
                        || e
                            instanceof
                            org.springframework.http.converter.HttpMessageNotReadableException
                        || e instanceof org.springframework.web.multipart.MultipartException
                        || e instanceof org.springframework.web.bind.ServletRequestBindingException
                    ? 400
                    : 500;
    if (status == 500)
      org.slf4j.LoggerFactory.getLogger(ApiExceptionHandler.class).error("Request failed", e);
    return ResponseEntity.status(status)
        .body(
            Map.of(
                "status",
                status,
                "code",
                "HUB_" + status,
                "path",
                r.getRequestURI(),
                "timestamp",
                Instant.now(),
                "message",
                e instanceof IllegalArgumentException
                    ? String.valueOf(e.getMessage())
                    : switch (status) {
                      case 409 -> "Duplicate or stale change. Refresh and review.";
                      case 404 -> "Record missing";
                      case 400 -> "Check request format and upload size";
                      default -> "Operation failed. Check server log";
                    }));
  }
}

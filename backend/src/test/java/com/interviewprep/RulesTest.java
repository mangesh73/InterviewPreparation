package com.interviewprep;

import static org.junit.jupiter.api.Assertions.*;

import com.interviewprep.imports.ImportReviewService;
import com.interviewprep.practice.EvaluationService;
import com.interviewprep.questions.QuestionBank;
import java.util.*;
import org.junit.jupiter.api.Test;

class RulesTest {
  @Test
  void revisionBoundaries() {
    assertArrayEquals(
        new int[] {1, 1, 2, 2, 4, 4, 7, 7, 15, 15},
        java.util.stream.DoubleStream.of(0, 39.9, 40, 59, 60, 79, 80, 89, 90, 100)
            .mapToInt(EvaluationService::days)
            .toArray());
  }

  @Test
  void normalizedText() {
    assertEquals(QuestionBank.norm("HéLLo   World?"), QuestionBank.norm(" héllo\u00a0world! "));
    assertNotEquals(QuestionBank.norm("C++"), QuestionBank.norm("C#"));
  }

  @Test
  void extract() {
    assertEquals(
        List.of("First?", "Second?", "Third\ncontinued"),
        ImportReviewService.split("1. First?\n• Second?\n3) Third\ncontinued"));
  }
}

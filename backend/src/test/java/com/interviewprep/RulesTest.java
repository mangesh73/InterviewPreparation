package com.interviewprep;

import static org.junit.jupiter.api.Assertions.*;

import java.util.*;
import org.junit.jupiter.api.Test;

class RulesTest {
  @Test
  void revisionBoundaries() {
    assertArrayEquals(
        new int[] {1, 1, 2, 2, 4, 4, 7, 7, 15, 15},
        java.util.stream.DoubleStream.of(0, 39.9, 40, 59, 60, 79, 80, 89, 90, 100)
            .mapToInt(Exams::days)
            .toArray());
  }

  @Test
  void normalizedText() {
    assertEquals(Bank.norm("HéLLo   World?"), Bank.norm(" héllo\u00a0world! "));
    assertNotEquals(Bank.norm("C++"), Bank.norm("C#"));
  }

  @Test
  void extract() {
    assertEquals(
        List.of("First?", "Second?", "Third\ncontinued"),
        Intake.split("1. First?\n• Second?\n3) Third\ncontinued"));
  }
}

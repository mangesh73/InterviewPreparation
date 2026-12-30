package com.interviewprep.shared;

public final class Validation {
  private Validation() {}

  public static void check(boolean ok, String message) {
    if (!ok) throw new IllegalArgumentException(message);
  }
}

package com.interviewprep.excel;

final class WorkbookColumns {
  private WorkbookColumns() {}

  static final String[] KEYS =
      "code technology module topic question shortAnswer detailedAnswer internalWorking example codeExample followUp additional source url company difficulty status confidence important notes score due type advantages disadvantages sourceId"
          .split(" ");
  static final String[] HEADERS =
      "Question ID|Technology|Module|Topic|Interview Question|Short Answer|Detailed Answer|Internal Working|Practical Example|Code Example|Follow-up Questions|LinkedIn Questions / Additional Questions|Source Type|Source URL|Company|Difficulty|Status|Confidence|Important|My Notes|Last Test Score|Next Revision Date|Question Type|Advantages|Disadvantages|Original ID"
          .split("\\|");
}

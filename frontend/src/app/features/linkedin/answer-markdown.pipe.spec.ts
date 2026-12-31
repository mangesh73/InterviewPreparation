import { describe, expect, it } from "vitest";
import { AnswerMarkdownPipe } from "./answer-markdown.pipe";

describe("saved answer display", () => {
  const pipe = new AnswerMarkdownPipe();

  it("preserves the plain-text path for numbered answers", () => {
    expect(pipe.transform("1. One\n   Continue\n\n2. Two")).toBeNull();
  });

  it("renders copied headings, bullets and spaces around inline code", () => {
    const html = pipe.transform(
      "## **Notes**\n\n**2. String&#x20;**`a`**&#x20;and&#x20;**`b`\n\n\\- Compare",
    );
    expect(html).toContain("<h2><strong>Notes</strong></h2>");
    expect(html).toContain(
      "<strong>2. String</strong> <code>a</code> <strong>and</strong> <code>b</code>",
    );
    expect(html).toContain("<li>Compare</li>");
  });

  it("keeps pasted HTML and remote images inactive", () => {
    const html = pipe.transform(
      "## Notes\n<img src=x>\n\n![tracking](https://example.org/pixel)",
    );
    expect(html).not.toContain("<img");
  });
});

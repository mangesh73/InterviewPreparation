import { Pipe, PipeTransform } from "@angular/core";
import { Marked } from "marked";

function escapeText(text: string) {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}

// Pasted HTML and remote images are study material, not active page content.
const markdown = new Marked({
  breaks: true,
  renderer: {
    html: ({ text }) => escapeText(text),
    image: ({ text }) => escapeText(text),
  },
});

@Pipe({ name: "answerMarkdown" })
export class AnswerMarkdownPipe implements PipeTransform {
  transform(text: string): string | null {
    // Keep the exact spacing and numbering of ordinary text answers.
    if (!/^(?:#{1,6}\s|\s*~~~)|\*\*|__|\x60|\[[^\n]+\]\(|&#x20;/im.test(text)) {
      return null;
    }
    // Rich-text editors sometimes encode spaces inside bold delimiters.
    const notes = text
      .replace(/\*\*([^*\n]+)\*\*/g, (_, content: string) =>
        content
          .replace(/&#x20;/gi, " ")
          .replace(/^( *)(.+?)( *)$/, "$1**$2**$3"),
      )
      .replace(/&#x20;/gi, " ")
      .replace(/^([ \t]*)\\-(?=\s)/gm, "$1-");
    return markdown.parse(notes, { async: false });
  }
}

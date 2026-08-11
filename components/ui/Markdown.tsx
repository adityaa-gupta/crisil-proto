import ReactMarkdown from "react-markdown";
import rehypeSanitize, { type Options as Schema } from "rehype-sanitize";

// DATA_MODEL.md §1: methodology_* fields "accept markdown. Render with a
// sanitising markdown parser that permits only headings, paragraphs, lists,
// links, emphasis. No raw HTML." This schema is deliberately narrower than
// rehype-sanitize's GitHub-style default.
const METHODOLOGY_SCHEMA: Schema = {
  tagNames: ["h1", "h2", "h3", "h4", "p", "ul", "ol", "li", "a", "em", "strong"],
  attributes: {
    a: ["href", "title"],
  },
  protocols: {
    href: ["https"],
  },
};

export function Markdown({ content }: { content: string }) {
  return (
    <div className="prose-methodology max-w-none">
      <ReactMarkdown rehypePlugins={[[rehypeSanitize, METHODOLOGY_SCHEMA]]}>{content}</ReactMarkdown>
    </div>
  );
}

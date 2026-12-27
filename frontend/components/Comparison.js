const LINE_STYLES = {
  same: "border-transparent",
  edited: "border-amber-400",
  added: "border-emerald-600 bg-emerald-50",
  removed: "border-red-500 bg-red-50",
};

const PART_TAGS = { same: "span", added: "ins", removed: "del" };
const MARK_TAGS = { bold: "strong", italic: "em", underline: "u" };

/** Shows the result of compareDocuments as one readable page. */
export default function Comparison({ lines }) {
  return (
    <div className="comparison page document-text">
      {lines.map((line, index) => (
        <Line key={index} line={line} />
      ))}
    </div>
  );
}

function Line({ line }) {
  const Tag = line.style;
  const isEmpty = line.parts.length === 0;
  if (isEmpty && line.change === "same") return <p aria-hidden="true">&nbsp;</p>;

  return (
    <div
      className={`comparison-line -ml-4 border-l-4 py-0.5 pl-3 ${LINE_STYLES[line.change]}`}
      data-style={line.marker || line.depth ? "list" : line.style}
    >
      {line.restyledFrom && (
        <p className="font-sans text-xs text-muted">
          Style changed: {line.restyledFrom} → {line.restyledTo}
        </p>
      )}
      <div className="flex gap-2" style={{ marginLeft: `${line.depth * 1.5}em` }}>
        {line.marker && <span className="shrink-0">{line.marker}</span>}
        <Tag className="min-w-0 whitespace-pre-wrap">
          {isEmpty ? (
            <span className="font-sans text-sm text-muted">
              {line.change === "removed" ? "Empty line removed" : "Empty line added"}
            </span>
          ) : (
            line.parts.map((part, index) => <Part key={index} part={part} />)
          )}
        </Tag>
      </div>
    </div>
  );
}

function Part({ part }) {
  const Tag = PART_TAGS[part.change];
  const formatted = part.marks.reduce((content, mark) => {
    const Mark = MARK_TAGS[mark];
    return <Mark>{content}</Mark>;
  }, part.text);
  return <Tag>{formatted}</Tag>;
}

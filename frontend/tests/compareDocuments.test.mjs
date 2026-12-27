import assert from "node:assert/strict";
import { test } from "node:test";
import { compareDocuments, countWords } from "../lib/compareDocuments.js";

const text = (value, ...marks) => ({
  type: "text",
  text: value,
  ...(marks.length && { marks: marks.map((type) => ({ type })) }),
});
const p = (...content) => ({
  type: "paragraph",
  content: content.map((item) => (typeof item === "string" ? text(item) : item)),
});
const h = (level, value) => ({ ...p(value), type: "heading", attrs: { level } });
const list = (type, ...items) => ({
  type,
  attrs: { start: 1 },
  content: items.map((item) => ({ type: "listItem", content: [p(item)] })),
});
const doc = (...content) => ({ type: "doc", content });

/** Compact form: "[-removed-]" and "{+added+}". */
const show = (line) =>
  line.parts
    .map(({ text, change }) =>
      change === "added" ? `{+${text}+}` : change === "removed" ? `[-${text}-]` : text,
    )
    .join("");

test("shows changed words inside an otherwise unchanged line", () => {
  const lines = compareDocuments(
    doc(p("Intro"), p("We ship on Monday morning.")),
    doc(p("Intro"), p("We ship on Friday morning.")),
  );

  assert.deepEqual(lines.map((line) => line.change), ["same", "edited"]);
  assert.equal(show(lines[1]), "We ship on [-Monday-]{+Friday+} morning.");
  assert.deepEqual(countWords(lines), { added: 1, removed: 1 });
});

test("matches an edited line even when new lines surround it", () => {
  const lines = compareDocuments(
    doc(p("The budget is approved by finance.")),
    doc(p("Brand new opening."), p("The budget is approved by the board."), p("Closing.")),
  );

  assert.deepEqual(lines.map((line) => line.change), ["added", "edited", "added"]);
});

test("unrelated lines are a removal and an addition, not an edit", () => {
  const lines = compareDocuments(doc(p("Old topic")), doc(p("Something else entirely")));
  assert.deepEqual(lines.map((line) => line.change), ["removed", "added"]);
});

test("shows formatting-only changes", () => {
  const [line] = compareDocuments(
    doc(p("Read this carefully please")),
    doc(p("Read this ", text("carefully", "bold"), " please")),
  );

  assert.equal(show(line), "Read this [-carefully-]{+carefully+} please");
  assert.deepEqual(line.parts.find((part) => part.change === "added").marks, ["bold"]);
});

test("names a changed text style", () => {
  const [line] = compareDocuments(doc(p("Goals")), doc(h(2, "Goals")));

  assert.equal(line.restyledFrom, "Normal text");
  assert.equal(line.restyledTo, "Heading 2");
  assert.equal(show(line), "Goals");
});

test("adding a list item does not mark the items after it", () => {
  const lines = compareDocuments(
    doc(list("orderedList", "Build", "Release")),
    doc(list("orderedList", "Build", "Test everything", "Release")),
  );

  assert.deepEqual(
    lines.map((line) => [line.marker, line.change]),
    [
      ["1.", "same"],
      ["2.", "added"],
      ["3.", "same"],
    ],
  );
});

test("nested numbered lists use letters, like the editor", () => {
  const text = (value) => ({
    type: "paragraph",
    content: [{ type: "text", text: value }],
  });
  const numbered = (...items) => ({
    type: "orderedList",
    content: items.map((content) => ({ type: "listItem", content })),
  });
  const inner = numbered(...Array.from({ length: 27 }, () => [text("step")]));
  const document = { type: "doc", content: [numbered([text("outer"), inner])] };

  const markers = compareDocuments(document, document).map((line) => line.marker);
  assert.deepEqual(markers.slice(0, 3), ["1.", "a.", "b."]);
  assert.deepEqual(markers.slice(-2), ["z.", "aa."]);
});

test("the comparison never loses or invents text", () => {
  let seed = 7;
  const random = (limit) => {
    seed = (seed * 48271) % 2147483647;
    return seed % limit;
  };
  const vocabulary = ["plan", "team", "ships", "کراچی", "it's", "v2.0", "🚀", "a", "the"];
  const line = () =>
    p(
      ...Array.from({ length: random(7) }, () =>
        random(4)
          ? text(`${vocabulary[random(vocabulary.length)]} `)
          : text(`${vocabulary[random(vocabulary.length)]}, `, "bold"),
      ),
    );
  const plain = (document) =>
    document.content.map((block) => block.content.map((node) => node.text).join(""));
  const side = (lines, hidden) =>
    lines
      .filter((item) => item.change !== hidden)
      .map((item) =>
        item.parts
          .filter((part) => part.change !== hidden)
          .map((part) => part.text)
          .join(""),
      );

  for (let round = 0; round < 300; round++) {
    const before = doc(...Array.from({ length: 1 + random(8) }, line));
    const kept = before.content.filter(() => random(4));
    kept.splice(random(kept.length + 1), 0, line());
    const after = doc(...kept.map((block) => (random(4) ? block : line())));

    const lines = compareDocuments(before, after);
    assert.deepEqual(side(lines, "added"), plain(before));
    assert.deepEqual(side(lines, "removed"), plain(after));
  }
});

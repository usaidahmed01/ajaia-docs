import { diffArrays } from "diff";

/**
 * Compare two editor documents line by line, then word by word.
 *
 * Returns lines in reading order. Each line has a `change` ("same", "added",
 * "removed" or "edited") and `parts`: runs of formatted text with their own
 * `change`. A formatting change shows up as the old words removed and the
 * same words added with the new formatting.
 */
export function compareDocuments(before, after) {
  const oldLines = toLines(before);
  const newLines = toLines(after);
  const result = [];

  for (const chunk of pairChunks(diffLists(oldLines, newLines, (line) => line.key))) {
    if (chunk.same) {
      result.push(...chunk.after.map((line) => wholeLine(line, "same")));
    } else {
      result.push(...compareChunk(chunk.before, chunk.after));
    }
  }
  return result;
}

/** Count changed words, for a short summary. */
export function countWords(lines) {
  const count = (change) =>
    lines
      .flatMap((line) => line.parts)
      .filter((part) => part.change === change)
      .reduce((total, part) => total + words(part.text).length, 0);
  return { added: count("added"), removed: count("removed") };
}

const words = (text) => text.match(/\S+/g) ?? [];

/** Flatten a document into lines, one per paragraph, heading or list item. */
function toLines(document) {
  const lines = [];

  function visit(blocks, list) {
    let marker = list?.marker ?? null;
    for (const block of blocks ?? []) {
      if (block.type === "bulletList" || block.type === "orderedList") {
        const start = block.attrs?.start ?? 1;
        const isOrdered = block.type === "orderedList";
        block.content.forEach((item, index) =>
          visit(item.content, {
            depth: (list?.depth ?? 0) + 1,
            type: block.type,
            inOrdered: isOrdered || list?.inOrdered,
            marker: isOrdered ? itemLabel(start + index, list?.inOrdered) : "•",
          }),
        );
        continue;
      }
      const style = block.type === "heading" ? `h${block.attrs.level}` : "p";
      const tokens = toTokens(block.content);
      const depth = list?.depth ?? 0;
      // Item numbers are left out of the key: adding one item to a list
      // should not mark every item below it as changed.
      const key = JSON.stringify([
        style,
        depth,
        marker && list.type,
        tokens.map((token) => token.key),
      ]);
      lines.push({ style, depth, marker, listType: marker && list.type, tokens, key });
      marker = null; // Only the first paragraph of an item has a marker.
    }
  }

  visit(document.content, null);
  return lines;
}

/** "1." or, inside another numbered list, "a.", the same as the editor shows. */
function itemLabel(number, isNested) {
  if (!isNested || number < 1) return `${number}.`;
  let label = "";
  for (let rest = number; rest > 0; rest = Math.floor((rest - 1) / 26)) {
    label = String.fromCharCode(97 + ((rest - 1) % 26)) + label;
  }
  return `${label}.`;
}

/** Split text into words, spaces and punctuation that keep their formatting. */
function toTokens(content = []) {
  return content.flatMap((node) => {
    const text = node.type === "hardBreak" ? "\n" : node.text;
    const marks = (node.marks ?? []).map((mark) => mark.type).sort();
    const pieces = text.match(/\s+|[\p{L}\p{N}\p{M}_'’]+|[^\s\p{L}\p{N}\p{M}_]/gu) ?? [];
    return pieces.map((piece) => ({
      text: piece,
      marks,
      key: `${marks.join()}|${piece}`,
    }));
  });
}

/** Diff two lists. Very different lists are treated as fully replaced. */
function diffLists(before, after, keyOf) {
  const changes = diffArrays(before, after, {
    comparator: (left, right) => keyOf(left) === keyOf(right),
    maxEditLength: 3000,
  });
  return (
    changes ?? [
      { removed: true, value: before },
      { added: true, value: after },
    ]
  );
}

/** Join neighbouring removals and additions into one changed chunk. */
function pairChunks(changes) {
  const chunks = [];
  for (const change of changes) {
    if (!change.added && !change.removed) {
      chunks.push({ same: true, after: change.value });
      continue;
    }
    let chunk = chunks.at(-1);
    if (!chunk || chunk.same) {
      chunk = { same: false, before: [], after: [] };
      chunks.push(chunk);
    }
    (change.removed ? chunk.before : chunk.after).push(...change.value);
  }
  return chunks;
}

/** Match edited lines with their originals. The rest were added or removed. */
function compareChunk(before, after) {
  const result = [];
  let oldIndex = 0;
  let newIndex = 0;
  const addUpTo = (oldEnd, newEnd) => {
    while (oldIndex < oldEnd) result.push(wholeLine(before[oldIndex++], "removed"));
    while (newIndex < newEnd) result.push(wholeLine(after[newIndex++], "added"));
  };

  for (const [oldMatch, newMatch] of matchSimilar(before, after)) {
    addUpTo(oldMatch, newMatch);
    result.push(editedLine(before[oldIndex++], after[newIndex++]));
  }
  addUpTo(before.length, after.length);
  return result;
}

/** Find the pairs of lines, in order, that share the most words. */
function matchSimilar(before, after) {
  if (before.length * after.length > 40_000) return [];

  // best[i][j] is the highest total similarity for before[i..] and after[j..].
  const best = Array.from({ length: before.length + 1 }, () =>
    new Array(after.length + 1).fill(0),
  );
  const scores = before.map((left) => after.map((right) => similarity(left, right)));
  for (let i = before.length - 1; i >= 0; i--) {
    for (let j = after.length - 1; j >= 0; j--) {
      const paired = scores[i][j] > 0 ? scores[i][j] + best[i + 1][j + 1] : 0;
      best[i][j] = Math.max(paired, best[i + 1][j], best[i][j + 1]);
    }
  }

  const pairs = [];
  let i = 0;
  let j = 0;
  while (i < before.length && j < after.length) {
    if (scores[i][j] > 0 && best[i][j] === scores[i][j] + best[i + 1][j + 1]) {
      pairs.push([i++, j++]);
    } else if (best[i][j] === best[i + 1][j]) {
      i++;
    } else {
      j++;
    }
  }
  return pairs;
}

/** 0 for unrelated lines, up to 1 for the same words. */
function similarity(left, right) {
  const leftWords = lineWords(left);
  const rightWords = lineWords(right);
  const total = leftWords.length + rightWords.length;
  if (total === 0) return 0;

  const remaining = new Map();
  for (const word of leftWords) remaining.set(word, (remaining.get(word) ?? 0) + 1);
  let shared = 0;
  for (const word of rightWords) {
    const count = remaining.get(word) ?? 0;
    if (count > 0) {
      shared++;
      remaining.set(word, count - 1);
    }
  }
  const score = (2 * shared) / total;
  return score >= 0.4 ? score : 0;
}

const lineWords = (line) =>
  line.tokens.map((token) => token.text.toLowerCase()).filter((text) => /[\p{L}\p{N}]/u.test(text));

function describe({ style, depth, marker }) {
  return { style, depth, marker };
}

function wholeLine(line, change) {
  return { ...describe(line), change, parts: toParts(line.tokens, change) };
}

function editedLine(before, after) {
  const parts = diffLists(before.tokens, after.tokens, (token) => token.key).flatMap(
    (change) =>
      toParts(
        change.value,
        change.added ? "added" : change.removed ? "removed" : "same",
      ),
  );
  const restyled =
    before.style !== after.style ||
    before.depth !== after.depth ||
    before.listType !== after.listType;
  return {
    ...describe(after),
    change: "edited",
    ...(restyled && { restyledFrom: styleName(before), restyledTo: styleName(after) }),
    parts,
  };
}

function styleName({ style, depth, listType }) {
  const name = style === "p" ? "Normal text" : `Heading ${style[1]}`;
  if (!listType) return name;
  const list = listType === "bulletList" ? "Bulleted list" : "Numbered list";
  return depth > 1 ? `${list}, level ${depth}` : list;
}

/** Join neighbouring tokens that look the same into one run. */
function toParts(tokens, change) {
  const parts = [];
  for (const { text, marks } of tokens) {
    const last = parts.at(-1);
    if (last && last.marks.join() === marks.join()) last.text += text;
    else parts.push({ text, marks, change });
  }
  return parts;
}

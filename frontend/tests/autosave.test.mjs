import assert from "node:assert/strict";
import { test } from "node:test";
import { createAutosave } from "../lib/autosave.js";

function setup(save) {
  const statuses = [];
  const autosave = createAutosave({
    version: 1,
    save,
    delay: 5,
    onStatus: (status) => statuses.push(status),
  });
  return { autosave, statuses };
}

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

test("groups quick edits into one save of the newest content", async () => {
  const saved = [];
  const { autosave, statuses } = setup(async (content, version) => {
    saved.push([content, version]);
    return { version: version + 1 };
  });

  autosave.changed(() => "a");
  autosave.changed(() => "ab");
  await wait(40);

  assert.deepEqual(saved, [["ab", 1]]);
  assert.equal(statuses.at(-1), "saved");
  assert.equal(autosave.hasUnsavedChanges(), false);
});

test("typing during a save is saved next, with the new version", async () => {
  const saved = [];
  const { autosave } = setup(async (content, version) => {
    saved.push([content, version]);
    if (saved.length === 1) autosave.changed(() => "second");
    await wait(10);
    return { version: version + 1 };
  });

  autosave.changed(() => "first");
  assert.equal(await autosave.flush(), true);

  assert.deepEqual(saved, [
    ["first", 1],
    ["second", 2],
  ]);
});

test("a failed save keeps the changes and can be retried", async () => {
  let online = false;
  const { autosave, statuses } = setup(async (_content, version) => {
    if (!online) throw new Error("offline");
    return { version: version + 1 };
  });

  autosave.changed(() => "text");
  assert.equal(await autosave.flush(), false);
  assert.equal(statuses.at(-1), "error");
  assert.equal(autosave.hasUnsavedChanges(), true);

  online = true;
  assert.equal(await autosave.flush(), true);
  assert.equal(autosave.hasUnsavedChanges(), false);
});

test("a conflict stops all further saving", async () => {
  let calls = 0;
  const { autosave, statuses } = setup(async () => {
    calls += 1;
    throw Object.assign(new Error("changed"), { status: 409 });
  });

  autosave.changed(() => "mine");
  await autosave.flush();
  autosave.changed(() => "more");
  await wait(40);
  await autosave.flush();

  assert.equal(calls, 1);
  assert.equal(statuses.at(-1), "conflict");
  assert.equal(autosave.hasUnsavedChanges(), true);
});

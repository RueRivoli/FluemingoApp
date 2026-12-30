/**
 * @file Unit tests for useTranscriptEditor.
 *
 * Covers:
 * - load: sentences to review first, the first one open
 * - Editing never moves a sentence; changing the order does sort again
 * - Risks follow the edits: a corrected sentence is no longer at risk
 * - Undoing an edit by hand is not a change
 * - Problems and invalid JSON prevent saving; invalid JSON keeps the sentence open
 * - discard, and markSaved: the edits become the new original
 */
import { transcriptContent } from "~~/tests/fixtures/transcript";
import { useTranscriptEditor } from "./useTranscriptEditor";

function setup() {
  const editor = useTranscriptEditor();
  editor.load(transcriptContent());
  return editor;
}

/** Same, with sentence 3 (timestamps flagged by the pipeline) open. */
function setupOnThird() {
  const editor = setup();
  editor.select("1-0");
  return editor;
}

const numbers = (editor: ReturnType<typeof setup>) =>
  editor.entries.value.map((entry) => entry.number);

/** Changes fields of the open sentence. */
function edit(editor: ReturnType<typeof setup>, changes: Record<string, unknown>) {
  const sentence = editor.selected.value?.sentence;
  if (sentence) editor.update({ ...sentence, ...changes });
}

describe("useTranscriptEditor", () => {
  it("opens the first sentence to review", () => {
    const editor = setup();

    expect(numbers(editor)).toEqual([4, 2, 3, 1]);
    expect(editor.selected.value?.number).toBe(4);
    expect(editor.canSave.value).toBe(false);
  });

  it("does not move a sentence while it is edited", () => {
    const editor = setupOnThird();

    edit(editor, { end: 4.9, checkTimeStamps: false });

    expect(numbers(editor)).toEqual([4, 2, 3, 1]);
    expect(editor.selected.value?.sentence.end).toBe(4.9);
    expect(editor.changeCount.value).toBe(1);
    expect(editor.canSave.value).toBe(true);
  });

  it("sorts again when the order changes, keeping the open sentence", () => {
    const editor = setupOnThird();

    editor.setOrder("video");

    expect(numbers(editor)).toEqual([1, 2, 3, 4]);
    expect(editor.selected.value?.number).toBe(3);
  });

  it("forgets a change typed back to the original", () => {
    const editor = setupOnThird();

    edit(editor, { text: "Autre." });
    edit(editor, { text: "Cinq." });

    expect(editor.changeCount.value).toBe(0);
  });

  it("cannot save a sentence that ends before it starts", () => {
    const editor = setupOnThird();

    edit(editor, { end: 1 });

    expect(editor.problems.value.get("1-0")).toContain("after the start");
    expect(editor.canSave.value).toBe(false);
  });

  it("stays on the sentence while its JSON is invalid", () => {
    const editor = setupOnThird();
    edit(editor, { end: 4.9 });
    editor.jsonError.value = "Invalid JSON";

    expect(editor.select("0-0")).toBe(false);
    expect(editor.selectedKey.value).toBe("1-0");
    expect(editor.canSave.value).toBe(false);
  });

  it("discards every edit", () => {
    const editor = setupOnThird();
    edit(editor, { end: 4.9 });

    editor.discard();

    expect(editor.changeCount.value).toBe(0);
    expect(editor.selected.value?.sentence.end).toBe(4.1);
  });

  it("starts from the saved transcript after a save", () => {
    const editor = setupOnThird();
    edit(editor, { end: 4.9 });
    const content = editor.buildContent();

    editor.markSaved(content);

    expect(editor.original.value).toBe(content);
    expect(editor.changeCount.value).toBe(0);
    expect(editor.selected.value?.sentence.end).toBe(4.9);
    expect(numbers(editor)).toEqual([4, 2, 3, 1]);
  });

  it("rates a sentence again once its times are corrected", () => {
    const editor = setupOnThird();
    editor.setOrder("timestamps");
    expect(numbers(editor)[0]).toBe(3);
    expect(editor.risks.value.get("1-0")?.level).toBe("high");

    edit(editor, { end: 4.9 });

    expect(editor.risks.value.get("1-0")?.level).not.toBe("high");
    expect(numbers(editor)[0]).toBe(3);
  });
});

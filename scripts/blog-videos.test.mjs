import assert from "node:assert/strict";
import { test } from "node:test";
import { checkArticle, extractVideoIds, readField, tweetLength } from "./blog-videos.mjs";

const article = (id, extra = "") => `---
title: How to Order Food in French Like a Local
description:
  ${"d".repeat(130)}
videos:
  - id: "${id}"
    title: T
    uploadDate: "2026-01-01"
---
[a](/blog/one/) [b](/blog/two/)
::youtube-embed{id="${id}" title="T"}
::
${extra}`;
const others = [
  { slug: "one", markdown: "" },
  { slug: "two", markdown: '::youtube-embed{id="usedusedus1"}\n::' },
];
const tweet = "Hi https://fluemingo-app.com/blog/food/";

test("extracts declared and embedded ids", () => {
  assert.deepEqual(extractVideoIds(article("abcdefghij-")), {
    declared: ["abcdefghij-"],
    embedded: ["abcdefghij-"],
  });
});

test("reads folded frontmatter fields", () => {
  assert.equal(readField("---\ntitle: a\ndescription:\n  b\n  c\ndate: x\n---", "description"), "b c");
});

test("counts links as 23 and emoji as 2", () => {
  assert.equal(tweetLength("é https://example.com/a/very/long/path/that/is/long"), 25);
  assert.equal(tweetLength("🇫🇷"), 2);
  assert.equal(tweetLength("👨‍👩‍👧"), 2);
});

test("accepts a valid article", () => {
  assert.deepEqual(checkArticle("food", [...others, { slug: "food", markdown: article("newnewnewn1") }], tweet), []);
});

test("rejects a reused video, a dead link and a missing tweet", () => {
  const markdown = article("usedusedus1", "[c](/blog/nope/)");
  const problems = checkArticle("food", [...others, { slug: "food", markdown }], null).join("\n");
  assert.match(problems, /already used in two/);
  assert.match(problems, /no such article/);
  assert.match(problems, /tweets\/food\.md not found/);
});

import {
  check,
  enabled,
  integer,
  number,
  present,
  splitLines,
  utf8,
} from "./shared.js";
const regexWords = (input) =>
  input.match(/[\p{L}\p{M}\p{N}]+(?:['’][\p{L}\p{M}]+)*/gu) ?? [];
const segmenters = new Map();
function segment(input, granularity) {
  if (!segmenters.has(granularity))
    segmenters.set(granularity, new Intl.Segmenter(undefined, { granularity }));
  return segmenters.get(granularity).segment(input);
}
const words = (input) => {
  if (typeof Intl.Segmenter !== "function") return regexWords(input).length;
  let count = 0;
  for (const item of segment(input, "word")) if (item.isWordLike) count++;
  return count;
};
const sentences = (input) =>
  typeof Intl.Segmenter === "function"
    ? [...segment(input, "sentence")]
        .map((s) => s.segment.trim())
        .filter(Boolean)
    : input
        .split(/[.!?]+/)
        .map((s) => s.trim())
        .filter(Boolean);
const paragraphs = (input) =>
  input.trim() ? input.trim().split(/(?:\r?\n[ \t]*){2,}/) : [];
function chars(input) {
  const items =
    typeof Intl.Segmenter === "function" ? segment(input, "grapheme") : input;
  let count = 0;
  for (const item of items) count++;
  return count;
}
const wordsPerMinute = number(
  "reading",
  "Reading words per minute",
  225,
  10,
  2000,
);
const speechRate = number(
  "speaking",
  "Speaking words per minute",
  130,
  10,
  2000,
);
const stopWords = new Set(
  "a an and are as at be been but by do for from had has have he her him his i in is it its me my nor not of on or our she so than that the their them they this to too up us was we were what when where which who will with you your".split(
    " ",
  ),
);
const analysisSettings = [
  wordsPerMinute,
  speechRate,
  check("ignoreCommon", "Exclude common English words from frequency", true),
];

function reading(input, v, count = words(input)) {
  return {
    words: count,
    readingSeconds: Math.ceil((count / integer(v.reading, 10, 2000)) * 60),
    speakingSeconds: Math.ceil((count / integer(v.speaking, 10, 2000)) * 60),
  };
}

function lineStats(input) {
  const parts = splitLines(input);
  return {
    lines: parts.length,
    blankLines: parts.filter((line) => !line.trim()).length,
    longestLine: parts.reduce((max, line) => Math.max(max, chars(line)), 0),
  };
}
function charStats(input) {
  return {
    characters: chars(input),
    excludingWhitespace: chars(input.replace(/\s/gu, "")),
    codePoints: [...input].length,
    utf8Bytes: utf8(input).length,
  };
}

function sentenceStats(input) {
  const parts = sentences(input);
  const count = words(input);
  return {
    sentences: parts.length,
    averageWords: parts.length ? count / parts.length : 0,
  };
}
function paragraphStats(input) {
  const parts = paragraphs(input);
  return {
    paragraphs: parts.length,
    averageWords: parts.length ? words(input) / parts.length : 0,
  };
}
const round = (value) => Math.round(value * 10) / 10;
function readability(
  input,
  count = words(input),
  sentenceCount = sentences(input).length || 1,
) {
  const english = input.toLowerCase().match(/\b[a-z]+(?:'[a-z]+)?\b/g) ?? [];
  if (!english.length || english.length < count * 0.8) return null;
  const syllables = english.reduce((total, word) => {
    const stem = /[^aeiouy]le$/.test(word) ? word : word.replace(/e$/, "");
    return total + Math.max(1, stem.match(/[aeiouy]+/g)?.length ?? 0);
  }, 0);
  return {
    method: "Approximate English Flesch scores",
    readingEase: round(
      206.835 -
        (1.015 * english.length) / sentenceCount -
        (84.6 * syllables) / english.length,
    ),
    gradeLevel: round(
      (0.39 * english.length) / sentenceCount +
        (11.8 * syllables) / english.length -
        15.59,
    ),
  };
}
function textAnalysis(input, v) {
  const count = words(input),
    sentenceCount = sentences(input).length;
  const counts = new Map();
  for (const word of regexWords(input.toLocaleLowerCase())) {
    if (!enabled(v.ignoreCommon) || !stopWords.has(word))
      counts.set(word, (counts.get(word) ?? 0) + 1);
  }
  return present({
    ...reading(input, v, count),
    ...charStats(input),
    ...lineStats(input),
    sentences: sentenceCount,
    paragraphs: paragraphs(input).length,
    readability: readability(input, count, sentenceCount || 1),
    frequentWords: [...counts]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 20)
      .map(([word, count]) => ({ word, count })),
  });
}

export {
  regexWords,
  words,
  chars,
  stopWords,
  analysisSettings,
  reading,
  lineStats,
  charStats,
  sentenceStats,
  paragraphStats,
  textAnalysis,
};

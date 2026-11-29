import { charIn, createRegExp, digit, exactly, oneOrMore, whitespace } from "magic-regexp";

const numberCapture = () => oneOrMore(digit).grouped();
const decimalChannel = oneOrMore(charIn("0123456789.")).grouped();
const floatCapture = () => decimalChannel;
const percentCapture = () => exactly(decimalChannel, "%");

export const RGB_RE = createRegExp(
  exactly(
    "rgb(",
    numberCapture(),
    ",",
    numberCapture(),
    ",",
    numberCapture(),
    ")",
  ).at.lineStart().at.lineEnd(),
);

export const HSL_RE = createRegExp(
  exactly(
    "hsl(",
    floatCapture(),
    ",",
    percentCapture(),
    ",",
    percentCapture(),
    ")",
  ).at.lineStart().at.lineEnd(),
);

export const OKLCH_RE = createRegExp(
  exactly(
    "oklch(",
    floatCapture(),
    whitespace.times.any(),
    ",",
    whitespace.times.any(),
    floatCapture(),
    whitespace.times.any(),
    ",",
    whitespace.times.any(),
    floatCapture(),
    ")",
  ).at.lineStart().at.lineEnd(),
);

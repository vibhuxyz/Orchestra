const TRUNCATION_MARK = "\n(truncated)";
const OMITTED_TRAILER_BYTES = 16;
const HEAD_SHARE = 0.5;
const UTF8_CONTINUATION_MASK = 0xc0;
const UTF8_CONTINUATION_BITS = 0x80;

export interface CutText {
  readonly text: string;
  readonly cutBytes: number;
}

function middleMark(cutBytes: number): string {
  return `\n[… ${cutBytes} bytes cut from the middle by Weave …]\n`;
}

function isContinuationByte(byte: number | undefined): boolean {
  return byte !== undefined && (byte & UTF8_CONTINUATION_MASK) === UTF8_CONTINUATION_BITS;
}

function charStartAtOrBefore(bytes: Buffer, index: number): number {
  let start = index;
  while (start > 0 && isContinuationByte(bytes[start])) start -= 1;
  return start;
}

function charStartAtOrAfter(bytes: Buffer, index: number): number {
  let start = index;
  while (start < bytes.length && isContinuationByte(bytes[start])) start += 1;
  return start;
}

export function keepHeadAndTail(text: string, maxBytes: number): CutText {
  const bytes = Buffer.from(text, "utf8");
  if (bytes.length <= maxBytes) return { text, cutBytes: 0 };
  const room = maxBytes - Buffer.byteLength(middleMark(bytes.length), "utf8");
  if (room <= 0) {
    const end = charStartAtOrBefore(bytes, Math.max(0, maxBytes));
    return { text: bytes.subarray(0, end).toString("utf8"), cutBytes: bytes.length - end };
  }
  const headRoom = Math.floor(room * HEAD_SHARE);
  const headEnd = charStartAtOrBefore(bytes, headRoom);
  const tailStart = charStartAtOrAfter(bytes, bytes.length - (room - headRoom));
  const cutBytes = tailStart - headEnd;
  const head = bytes.subarray(0, headEnd).toString("utf8");
  const tail = bytes.subarray(tailStart).toString("utf8");
  return { text: `${head}${middleMark(cutBytes)}${tail}`, cutBytes };
}

export function capBytes(text: string, maxBytes: number): string {
  if (Buffer.byteLength(text, "utf8") <= maxBytes) return text;
  const markBytes = Buffer.byteLength(TRUNCATION_MARK, "utf8");
  const kept = Buffer.from(text, "utf8").subarray(0, Math.max(0, maxBytes - markBytes));
  return `${kept.toString("utf8").replace(/�+$/, "")}${TRUNCATION_MARK}`;
}

export function capLines(lines: readonly string[], maxBytes: number): string {
  if (Buffer.byteLength(lines.join("\n"), "utf8") <= maxBytes) return lines.join("\n");

  const kept: string[] = [];
  let usedBytes = 0;
  for (const line of lines) {
    const lineBytes = Buffer.byteLength(line, "utf8") + 1;
    if (usedBytes + lineBytes > maxBytes - OMITTED_TRAILER_BYTES) break;
    kept.push(line);
    usedBytes += lineBytes;
  }
  return [...kept, `(+${lines.length - kept.length} more)`].join("\n");
}

export function escapeClosingTag(text: string, tag: string): string {
  return text.replaceAll(`</${tag}>`, `<\\/${tag}>`);
}

export function flatten(text: string): string {
  return text.replace(/\s+/g, " ").trim();
}

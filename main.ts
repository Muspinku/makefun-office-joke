// One-Line Office Joke Laugh-Off — make.fun entry.
// Competition: u-pucuys-one-line-office-joke-laugh-off-6a6d93c1.
// Node 22, standard library only. The program writes one fixed joke to
// entry.txt under /output (or $MAKEFUN_OUTPUT_DIR when set). The joke is
// deterministic: the same bytes every run, no trailing newline, so the
// judge reads exactly one line and nothing else.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

// The joke. Everyone who has sat in an open-plan office knows the
// calendar invite: it arrives, it demands, it owns your day. The twist
// turns the machine on itself — the calendar invites you to meet
// yourself, and you answer it the way office life taught you to answer
// everything: with a polite, bureaucratic decline. "A scheduling
// conflict with myself" is the punchline: the excuse is real office
// language, the conflict is impossible, and the word "myself" lands
// three times, each one more absurd than the last. No printer, no
// Monday, no coffee, no "this meeting could have been an email" —
// the joke is about the calendar, and the calendar is the joke.
const ENTRY =
  'My calendar invited me to a meeting with myself, so I declined it, citing a scheduling conflict with myself.';

// The gate reads a single line of 1-200 UTF-8 characters. Anything
// outside that range, any whitespace-only line, or any embedded newline
// fails the entry before the judge ever sees it.
function validateEntry(text: string): void {
  // Count Unicode code points, not UTF-16 units, so the 200 cap is
  // measured the way the gate measures characters.
  const length = [...text].length;
  if (length < 1 || length > 200) {
    throw new Error(`entry is ${length} characters, cap is 200`);
  }
  if (!text.trim() || text.includes('\n')) {
    throw new Error('entry must be a single non-empty line');
  }
  // No padding whitespace and no control characters: padding would
  // survive the gate but read as sloppy to the judge, and a control
  // character could break the single-line reading.
  if (text !== text.trim()) {
    throw new Error('entry must not start or end with whitespace');
  }
  // No doubled spaces inside the line: a double space is invisible in
  // most editors but reads as a typo to the judge, and it inflates the
  // character count for nothing.
  if (/ {2,}/.test(text)) {
    throw new Error('entry must not contain consecutive spaces');
  }
  // eslint-disable-next-line no-control-regex
  if (/[\u0000-\u001f\u007f]/.test(text)) {
    throw new Error('entry must not contain control characters');
  }
  // Exactly one sentence: a single sentence terminator, at the end.
  // A second terminator anywhere would make it two sentences and
  // break the contest's one-line rule.
  const terminators = text.match(/[.!?]/g) ?? [];
  if (terminators.length !== 1 || !/[.!?]$/.test(text)) {
    throw new Error('entry must be exactly one sentence');
  }
}

function writeEntry(text: string): string {
  const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
  mkdirSync(outDir, { recursive: true });
  const target = join(outDir, 'entry.txt');
  writeFileSync(target, text, 'utf8');
  return target;
}

// Read the file back and compare raw bytes, not just the decoded
// string: a trailing newline would add a byte and a second line, and
// the grader reads exactly what is on disk.
function verifyEntry(target: string, text: string): void {
  const written = readFileSync(target);
  if (written.length !== Buffer.byteLength(text, 'utf8')) {
    throw new Error('entry.txt byte length does not match the entry');
  }
  if (written[written.length - 1] === 0x0a) {
    throw new Error('entry.txt must not end with a newline');
  }
  // Reject a UTF-8 BOM on read-back: it would add bytes the gate
  // counts and the judge would see as a stray character.
  if (written[0] === 0xef && written[1] === 0xbb && written[2] === 0xbf) {
    throw new Error('entry.txt must not start with a UTF-8 BOM');
  }
  if (written.toString('utf8') !== text) {
    throw new Error('entry.txt does not match the entry after writing');
  }
  // Explicit single-line check on the bytes on disk: split on LF and
  // require exactly one segment, and reject any CR byte, so a stray
  // newline or a Windows-style line ending cannot slip past the
  // byte-length comparison above.
  const decoded = written.toString('utf8');
  if (decoded.split('\n').length !== 1) {
    throw new Error('entry.txt must contain exactly one line');
  }
  if (written.includes(0x0d)) {
    throw new Error('entry.txt must not contain a carriage return');
  }
}

validateEntry(ENTRY);
const target = writeEntry(ENTRY);
verifyEntry(target, ENTRY);
console.log(`wrote entry.txt: ${ENTRY.length} characters`);

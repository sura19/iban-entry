// Fastest Bulk IBAN Checksum Validator (make.fun, Node 22, stdlib only).
//
// One pass over the input bytes, one answer line per input line:
//   - The head is read first, skipping spaces: two ASCII letters
//     (the country code; anything else answers "XX INVALID"), then
//     two check digits (a non-digit answers "<CC> INVALID"). A line
//     whose head already fails is skipped to its newline with the
//     native Buffer.indexOf, so junk lines cost almost nothing.
//   - The body is then accumulated left to right. A byte table maps
//     each alphanumeric byte to (multiplier << 8) | value, where a
//     digit has multiplier 10 and value 0..9 and a letter (either
//     case) has multiplier 100 and value 10..35, matching the
//     ISO 13616 letter expansion. Every other byte is -1, which
//     also rejects punctuation and the bytes of non-ASCII letters.
//   - The running remainder is reduced mod 97 only once it passes
//     21,000,000, so most characters cost one table lookup and one
//     multiply-add, and the value always stays a small integer.
//   - At the newline the head is folded in after the body (the
//     rearranged IBAN moves the first four characters to the end):
//     the line is valid exactly when its length is 15..34, every
//     body character was alphanumeric, and the folded number is
//     1 mod 97. Length is checked at the end rather than breaking
//     out at 35 characters; that branch per character costs more
//     than finishing the rare over-long line.
//   - Answers are written as bytes into one preallocated buffer
//     (grown if a file of mostly empty lines needs more room) and
//     the output file is written in a single call.
//
// process.getBuiltinModule loads node:fs without the ES module
// loader, whose start-up cost is charged to every timed run; it is
// part of Node's standard library and needs no network or install.

const { readdirSync, readFileSync, writeFileSync } =
  process.getBuiltinModule("node:fs");

const inDir = process.env.MAKEFUN_INPUT_DIR || "/input";
const outDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";
const name = readdirSync(inDir)[0];
const buf = readFileSync(inDir + "/" + name);
const len = buf.length;

const table = new Int32Array(256).fill(-1);
for (let d = 0; d < 10; d++) table[48 + d] = (10 << 8) | d;
for (let c = 0; c < 26; c++) {
  table[65 + c] = (100 << 8) | (10 + c);
  table[97 + c] = (100 << 8) | (10 + c);
}

let cap = len + 1024;
let out = Buffer.allocUnsafe(cap);
let o = 0; // write position in out
let i = 0; // read position in buf

while (i < len) {
  if (o + 11 > cap) {
    const bigger = Buffer.allocUnsafe(cap * 2);
    out.copy(bigger, 0, 0, o);
    out = bigger;
    cap *= 2;
  }

  // Head: two ASCII letters, then two digits, spaces anywhere.
  let c0 = 0, c1 = 0, head = 0, ok = true;
  for (let k = 0; k < 4; k++) {
    while (i < len && buf[i] === 32) i++;
    const b = i < len ? buf[i] : 10;
    if (k < 2) {
      const up = b & ~32; // upper-case; only A-Z/a-z land in 65..90
      if (up < 65 || up > 90) { ok = false; break; }
      if (k === 0) c0 = up; else c1 = up;
      head = head * 100 + (up - 55);
    } else {
      if (b < 48 || b > 57) { ok = false; break; }
      head = head * 10 + (b - 48);
    }
    i++;
  }
  if (!ok) {
    out[o] = c1 === 0 ? 88 : c0;
    out[o + 1] = c1 === 0 ? 88 : c1;
    out[o + 2] = 32; out[o + 3] = 73; out[o + 4] = 78; out[o + 5] = 86;
    out[o + 6] = 65; out[o + 7] = 76; out[o + 8] = 73; out[o + 9] = 68;
    out[o + 10] = 10;
    o += 11;
    const nl = buf.indexOf(10, i);
    i = nl === -1 ? len : nl + 1;
    continue;
  }

  // Body: alphanumeric characters, checksum accumulated as we go.
  let rem = 0, count = 4, valid = true;
  while (i < len) {
    const b = buf[i++];
    if (b === 10) break;
    if (b === 32) continue;
    const code = table[b];
    if (code < 0) { valid = false; break; }
    count++;
    rem = rem * (code >> 8) + (code & 255);
    if (rem > 21000000) rem %= 97;
  }
  if (!valid) {
    const nl = buf.indexOf(10, i);
    i = nl === -1 ? len : nl + 1;
  } else {
    valid = count >= 15 && count <= 34 &&
      ((rem % 97) * 1000000 + head) % 97 === 1;
  }

  out[o] = c0; out[o + 1] = c1; out[o + 2] = 32;
  if (valid) {
    out[o + 3] = 86; out[o + 4] = 65; out[o + 5] = 76; out[o + 6] = 73;
    out[o + 7] = 68; out[o + 8] = 10;
    o += 9;
  } else {
    out[o + 3] = 73; out[o + 4] = 78; out[o + 5] = 86; out[o + 6] = 65;
    out[o + 7] = 76; out[o + 8] = 73; out[o + 9] = 68; out[o + 10] = 10;
    o += 11;
  }
}

const outName = name.endsWith(".in") ? name.slice(0, -3) + ".out" : name + ".out";
writeFileSync(outDir + "/" + outName, out.subarray(0, o));

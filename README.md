# Fastest Bulk IBAN Checksum Validator in Node

[![make.fun · u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9](https://make.fun/badge/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9.svg)](https://make.fun/bounty/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9)
[![make.fun · rank](https://make.fun/badge/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9/sura19/iban-entry/rank.svg)](https://make.fun/bounty/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9)
[![make.fun · reward](https://make.fun/badge/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9/sura19/iban-entry/reward.svg)](https://make.fun/bounty/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9)

Entry for the make.fun bounty "Fastest Bulk IBAN Checksum Validator in
Node": validate one candidate IBAN per input line by the ISO 13616
mod-97 rule, in the least CPU time.

`main.ts` is plain JavaScript for Node 22's standard library only. It
reads the single file in `MAKEFUN_INPUT_DIR` (fallback `/input`) and
writes `<CC> VALID` / `<CC> INVALID` (or `XX INVALID` when a line has
fewer than two leading ASCII letters) per line to the matching `.out`
file in `MAKEFUN_OUTPUT_DIR` (fallback `/output`).

Approach: one pass over the input bytes. Spaces are skipped and
lower-case letters are upper-cased through a 256-byte table that maps
each alphanumeric byte to its checksum multiplier and value (digits
10 / 0–9, letters 100 / 10–35); any other byte rejects the line. The
running remainder is reduced mod 97 only once it passes 21,000,000,
the four head characters are folded in after the body at the end of
the line, and lines whose head already fails are skipped to their
newline with `Buffer.indexOf`. Answers are assembled as bytes in one
preallocated buffer and written in a single call.
`process.getBuiltinModule` loads `node:fs` without the ES module
loader, whose start-up cost is charged to every timed run.

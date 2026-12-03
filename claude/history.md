# history

- 2026-11-30: shared progress with Familiar (#46). Audiobook and reading positions go to ares with `at`; the api keeps the most recent (kosync for books on the Kindle, the phone spot otherwise). Opening a book or the reader takes the newest of the phone's spot (`book-spots.json`, `reads.json`) and ares's; a paused book catches up on foreground. An unchanged spot isn't re-sent, so backgrounding can't stamp an old position over a newer one. Merge rule in `src/progress.ts` (tests in `tests/progress.test.mjs`).

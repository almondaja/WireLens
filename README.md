# WireLens

**Understand the data behind every byte.**

WireLens is a 100% client-side serial data analysis toolkit. Paste raw HEX, import binary captures, inspect every byte, detect patterns, decode values, compare captures, visualize streams, compute checksums, and export results — all in the browser. No backend, no API, no database, no API keys, no telemetry.

## Features

| Workspace | What it does |
| --- | --- |
| **Analyzer** | HEX input in many formats (`7B 01`, `7B:01`, `7B-01`, `7B,01`, `7B0102`, `0x7B`, newlines), strict validation with error positions, byte count, HEX / Decimal / Binary / ASCII / UTF-8 views, export to TXT / HEX / BIN / CSV / JSON, file import (.txt, .hex, .bin), checksum calculator (XOR, SUM mod 256, two's complement, CRC-8, CRC-16/MODBUS, CRC-16/CCITT-FALSE, CRC-32), HEX converter, data generator, local saved sessions. |
| **Byte Inspector** | Virtualized per-byte table: offset, HEX, decimal, binary, ASCII, signed. Click / Shift+click / Ctrl+click selection, byte-by-byte navigation, search & filter by byte value, multi-byte range summary and copy. |
| **Pattern Detection** | Byte frequency table + chart, consecutive repeated runs, repeated sequences (2/3/4/custom bytes, overlapping windows), Shannon entropy with interpretation and caveat. Runs in a Web Worker. |
| **Stream Visualizer** | Virtualized byte timeline with offsets, zoom, bytes-per-row, search highlight, repeat highlighting, hover readout, click-to-inspect. |
| **Comparison** | Capture A vs Capture B with prefix/suffix stripping + LCS alignment (insertions/deletions do not shift following bytes), stats (changed / added / removed / matched / similarity / first differing offset), virtualized diff view, CSV/JSON export. |
| **Decoder** | u8, i8, u16, i16, u32, i32, Float32, Float64, ASCII, UTF-8, Binary. Little/big endian, configurable offset and length, DataView-based, refuses out-of-bounds reads. |
| **Samples** | Built-in simulated datasets (clearly labelled as simulated), loadable into the analyzer or the comparison workspace. |

Additional: dark/light theme, docs and settings dialogs, optional autosave (off by default), localStorage sessions (save / restore / rename / delete) with error handling.

## Getting started

```bash
npm install
npm run dev        # http://localhost:3000
npm run lint
npm run typecheck
npm run test       # Vitest unit tests (46)
npm run test:e2e   # Playwright E2E (7 tests, uses the local Edge browser)
npm run build      # static export → out/
```

Requires Node 20+.

## Architecture

```
src/
  app/           layout, page (client-only dynamic import), globals.css (Tailwind v4 theme)
  components/    layout / analyzer / inspector / analysis / visualizer / comparison / decoder / samples / shared
  hooks/         workspace context, useAnalysis (Web Worker + sync fallback)
  lib/           pure, React-free logic:
    parser/hex.ts        HEX parsing & validation       (tested)
    format.ts            HEX/DEC/BIN/ASCII/UTF-8 views   (tested)
    analyzer/            frequency, runs, sequences, entropy (tested)
    decoder/decode.ts    DataView decoding               (tested)
    checksum/index.ts    checksums & CRC parameters      (tested)
    comparison/diff.ts   LCS capture diff                (tested)
    storage/sessions.ts  localStorage sessions/settings
    import.ts / export.ts / converter.ts / generator.ts / byte-query.ts (tested where logic is non-trivial)
  workers/analyze.worker.ts  off-main-thread analysis
  data/samples.ts        simulated datasets
tests/           Vitest unit tests with known vectors
e2e/             Playwright end-to-end tests
```

- Core parsing/analysis code never imports React.
- All analysis runs locally; the UI is static (`output: 'export'`).
- Tables and the stream timeline are virtualized; heavy analysis runs in a Web Worker (with an inline fallback).
- Theme, settings and sessions live in `localStorage`; nothing is stored unless you save it (or enable autosave).

## Test vectors covered

- `7B` → decimal 123, binary 01111011, ASCII `{`
- `48 65 6C 6C 6F` → ASCII `Hello`
- `"123456789"` (31..39) → CRC-16/MODBUS `0x4B37`, CRC-16/CCITT-FALSE `0x29B1`, CRC-32 `0xCBF43926`, CRC-8/SMBUS `0xF4`

## Deployment (Vercel)

Static export — no environment variables, no server functions.

1. Push this folder to a Git repository.
2. In Vercel: **Add New → Project**, import the repo.
3. Framework preset: **Next.js** (auto-detected). Build command `npm run build`, output directory `out` (Vercel detects the export automatically; if asked, set Output Directory to `out`).
4. Deploy. Any static host (GitHub Pages, Netlify, S3) works with the same `out/` folder.

## Known limitations

- **End-to-end tests**: `e2e/wirelens.spec.ts` (Playwright, 7 tests: parsing, error state, CRC vectors, tab navigation, sample pair comparison, sample loading, TXT download). The config uses the installed Microsoft Edge (`channel: "msedge"`) because the Chromium download is blocked in this environment; run `npx playwright install chromium` (and drop the channel) where download works.
- **Comparison**: the middle differing region uses an LCS DP table capped at 4,000,000 cells; larger differing regions fall back to positional comparison and the UI says so.
- **Entropy** measures byte diversity only; it cannot identify encryption or protocols.
- **Decoder** outputs possible interpretations, not protocol meanings.
- **Samples** are simulated data, not real industrial protocols.
- Byte tables/stream show hex offsets in the UI; CSV/JSON exports contain the full data.

"use client";

import { Modal } from "@/components/shared/ui";

export function DocsDialog({ onClose }: { onClose: () => void }) {
  return (
    <Modal title="Documentation — methods, formats and limits" onClose={onClose}>
      <section className="space-y-1">
        <h3 className="text-zinc-100 font-medium">HEX input formats</h3>
        <p>
          Accepted separators: space, newline, tab, comma, colon, dash. Prefixed bytes (<span className="mono">0x7B</span>) and
          contiguous runs (<span className="mono">7B0102</span>) work. Contiguous runs must have an even number of digits. Any
          invalid character is reported with its position — nothing is silently dropped.
        </p>
      </section>
      <section className="space-y-1">
        <h3 className="text-zinc-100 font-medium">Pattern detection methods</h3>
        <p>
          <strong>Runs:</strong> consecutive identical bytes (length ≥ 2). <strong>Repeated sequences:</strong> for each
          requested length L (2, 3, 4 or custom), every window of L bytes is indexed; windows seen 2+ times are reported.
          Matches are <strong>overlapping</strong> (offsets are counted individually). <strong>Entropy:</strong> Shannon entropy
          of the byte histogram in bits/byte, range 0–8.
        </p>
        <p className="text-zinc-400">
          Entropy cannot identify encryption, compression or a protocol on its own; it only measures byte diversity.
        </p>
      </section>
      <section className="space-y-1">
        <h3 className="text-zinc-100 font-medium">Capture comparison algorithm</h3>
        <p>
          Common prefix and suffix are stripped first. The remaining middle region is aligned with a Longest Common
          Subsequence (LCS) table, so insertions/deletions do not shift later bytes. If the middle region exceeds 4,000,000
          cells, WireLens falls back to positional comparison and says so in the result. Similarity = matched ÷
          max(lenA, lenB) × 100.
        </p>
      </section>
      <section className="space-y-1">
        <h3 className="text-zinc-100 font-medium">Checksum parameters</h3>
        <ul className="list-disc pl-5 space-y-0.5">
          <li>XOR — XOR of all bytes.</li>
          <li>SUM — sum mod 256.</li>
          <li>Two&apos;s complement — (256 − sum) mod 256.</li>
          <li>CRC-8/SMBUS — poly 0x07, init 0x00, non-reflected, xorout 0x00.</li>
          <li>CRC-16/MODBUS — poly 0x8005 reflected (0xA001), init 0xFFFF, xorout 0x0000, low byte sent first.</li>
          <li>CRC-16/CCITT-FALSE — poly 0x1021, init 0xFFFF, non-reflected, xorout 0x0000, high byte sent first.</li>
          <li>CRC-32/ISO-HDLC — poly 0x04C11DB7 reflected, init 0xFFFFFFFF, xorout 0xFFFFFFFF.</li>
        </ul>
        <p className="text-zinc-400">Test vector for all CRCs: ASCII &quot;123456789&quot; → CRC-16/MODBUS = 0x4B37.</p>
      </section>
      <section className="space-y-1">
        <h3 className="text-zinc-100 font-medium">Decoder note</h3>
        <p>
          Decoded values are possible interpretations of raw bytes, not guaranteed protocol meanings. Numeric decoding uses
          DataView with the selected endianness; reads are refused when they would exceed the buffer.
        </p>
      </section>
      <section className="space-y-1">
        <h3 className="text-zinc-100 font-medium">Privacy &amp; limits</h3>
        <p>
          Everything runs in your browser. Nothing is uploaded. Saved sessions live in localStorage and are only written
          when you click Save. Analyses run in a Web Worker; the byte table and stream view are virtualized. Very large
          captures (&gt; 100 KB) still work but comparison switches to the positional fallback.
        </p>
      </section>
    </Modal>
  );
}

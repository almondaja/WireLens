import { generateBytes } from "@/lib/generator";
import { toHex } from "@/lib/format";

export interface Sample {
  id: string;
  name: string;
  hex: string;
  description: string;
  /** True for the paired B-side capture. */
  comparisonOnly?: boolean;
}

/** All samples are simulated examples for testing WireLens — they are not real industrial protocols. */
export const SAMPLES: Sample[] = [
  {
    id: "repeated",
    name: "Repeated Bytes",
    hex: "7B 7B 7B 7B 01 02 03 04",
    description: "Four consecutive 0x7B bytes followed by an ascending counter. Good for run-length and frequency checks.",
  },
  {
    id: "sensor",
    name: "Sensor-Like Data",
    hex: "AA 55 01 10 00 1E 00 2D 7E",
    description: "Simulated frame with a sync word (0xAA 0x55), channel byte, and 16-bit readings. Not a real protocol.",
  },
  {
    id: "ascii",
    name: "ASCII Message",
    hex: "48 65 6C 6C 6F 20 57 69 72 65 4C 65 6E 73",
    description: "The text \"Hello WireLens\" encoded as ASCII bytes.",
  },
  {
    id: "random",
    name: "Random Binary Data",
    hex: toHex(generateBytes({ mode: "random", length: 64, seed: 0x5151 })),
    description: "64 deterministically generated pseudo-random bytes (fixed seed 0x5151) — high entropy reference.",
  },
  {
    id: "capture-a",
    name: "Capture A — Original Frame",
    hex: "AA 55 01 10 00 1E 00 2D 7E",
    description: "First capture of a sample pair. Contains five known differences versus Capture B.",
  },
  {
    id: "capture-b",
    name: "Capture B — Modified Frame",
    hex: "AA 55 01 11 00 1E 01 2D 00 7E",
    description: "Second capture of the sample pair: one changed byte (0x10→0x11), one changed byte (0x00→0x01), and one inserted byte (0x00) before 0x7E.",
  },
];

export function sampleById(id: string): Sample | undefined {
  return SAMPLES.find((s) => s.id === id);
}

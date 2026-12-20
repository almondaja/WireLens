"use client";

export function ByteFields({ items }: { items: Array<{ label: string; value: string }> }) {
  return (
    <div className="grid grid-cols-2 gap-2">
      {items.map((item) => (
        <div key={item.label} className="bg-panel-2 border border-border rounded px-2 py-1.5">
          <div className="text-[10px] uppercase tracking-[0.1em] text-zinc-500">{item.label}</div>
          <div className="mono text-xs text-zinc-200 break-all">{item.value}</div>
        </div>
      ))}
    </div>
  );
}

export function ByteDetail({ index, value, upper }: { index: number; value: number; upper: boolean }) {
  const hex = value.toString(16).padStart(2, "0");
  const hexOut = upper ? hex.toUpperCase() : hex;
  const offsetHex = "0x" + index.toString(16).toUpperCase().padStart(index > 0xffff ? 8 : 4, "0");
  return (
    <div className="space-y-2">
      <ByteFields
        items={[
          { label: "Offset (hex)", value: offsetHex },
          { label: "Offset (dec)", value: String(index) },
          { label: "HEX", value: `0x${hexOut}` },
          { label: "Decimal", value: String(value) },
          { label: "Binary", value: value.toString(2).padStart(8, "0") },
          { label: "ASCII", value: value >= 32 && value <= 126 ? JSON.stringify(String.fromCharCode(value)) : "non-printable" },
          { label: "Signed 8-bit", value: String(value > 127 ? value - 256 : value) },
          { label: "Bits (b7..b0)", value: [7, 6, 5, 4, 3, 2, 1, 0].map((i) => ((value >> i) & 1).toString()).join("") },
        ]}
      />
      <p className="text-[11px] text-zinc-500">
        Click other rows (Shift+click for a range, Ctrl/Cmd+click to toggle) to build a multi-byte selection.
      </p>
    </div>
  );
}

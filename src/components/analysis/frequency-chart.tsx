"use client";

import { Bar, BarChart, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { FrequencyResult } from "@/lib/analyzer/frequency";
import { hexByte, asciiChar } from "@/lib/format";

const BAR_COLORS = ["#22d3ee", "#38bdf8", "#3b82f6", "#60a5fa", "#818cf8", "#a78bfa", "#c084fc", "#e879f9"];

export function FrequencyChart({ frequency, upperHex }: { frequency: FrequencyResult; upperHex: boolean }) {
  const chartData = frequency.entries.slice(0, 12).map((e) => ({
    label: "0x" + hexByte(e.value, upperHex),
    count: e.count,
    percentage: e.percentage,
    ascii: asciiChar(e.value),
  }));

  return (
    <div className="space-y-3">
      <div className="h-56 w-full" aria-label="Top byte frequencies chart" role="img">
        {chartData.length > 0 ? (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} margin={{ top: 4, right: 8, bottom: 4, left: -18 }}>
              <XAxis dataKey="label" tick={{ fontSize: 10, fill: "#8b98a8", fontFamily: "monospace" }} interval={0} angle={-30} height={44} textAnchor="end" />
              <YAxis allowDecimals={false} tick={{ fontSize: 10, fill: "#8b98a8" }} />
              <Tooltip
                cursor={{ fill: "rgba(255,255,255,0.04)" }}
                contentStyle={{ background: "#0f141b", border: "1px solid #1f2a36", borderRadius: 6, fontSize: 12 }}
                formatter={(value: unknown, name: unknown, item: { payload?: { percentage?: number; ascii?: string } }) => [
                  `${String(value)} bytes (${item.payload?.percentage?.toFixed(1)}%) ascii "${item.payload?.ascii ?? ""}"`,
                  String(name),
                ]}
              />
              <Bar dataKey="count" radius={[2, 2, 0, 0]}>
                {chartData.map((entry, i) => (
                  <Cell key={entry.label} fill={BAR_COLORS[i % BAR_COLORS.length]} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        ) : (
          <p className="text-xs text-zinc-500">No bytes.</p>
        )}
      </div>
      <div className="overflow-x-auto max-h-64 overflow-y-auto border border-border rounded-md">
        <table className="w-full min-w-[380px]">
          <thead className="sticky top-0 bg-panel">
            <tr className="border-b border-border">
              <th className="th">Byte</th>
              <th className="th">ASCII</th>
              <th className="th">Count</th>
              <th className="th">Share</th>
              <th className="th w-[38%]">Distribution</th>
            </tr>
          </thead>
          <tbody>
            {frequency.entries.map((e) => (
              <tr key={e.value} className="border-b border-border/50 last:border-0">
                <td className="td mono text-zinc-100">0x{hexByte(e.value, upperHex)}</td>
                <td className="td mono text-zinc-400">{asciiChar(e.value)}</td>
                <td className="td mono text-zinc-300">{e.count}</td>
                <td className="td mono text-zinc-400">{e.percentage.toFixed(1)}%</td>
                <td className="td">
                  <div className="h-1.5 bg-panel-2 rounded overflow-hidden">
                    <div className="h-full bg-accent/70" style={{ width: `${Math.min(100, e.percentage)}%` }} />
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

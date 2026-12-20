import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatOffset(offset: number): string {
  const width = offset > 0xffff ? 8 : 4;
  return "0x" + offset.toString(16).toUpperCase().padStart(width, "0");
}

export function formatCount(n: number): string {
  return n.toLocaleString("en-US");
}

export function formatBytesLength(n: number): string {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / 1024 / 1024).toFixed(2)} MB`;
}

"use client";

import React, { useMemo, useState } from "react";
import { FiDownload, FiPrinter, FiTag } from "react-icons/fi";
import { API_BASE_URL, getAccessToken } from "@/lib/api";
import { Button } from "./Button";
import { Modal } from "./Modal";
import { useToast } from "./ToastProvider";

export interface LabelTarget {
  kind: "product" | "location";
  id: number;
  title: string;
  code: string;
  subtitle?: string;
  meta?: string;
}

function buildBarcodeBars(value: string): number[] {
  const safe = value || "000000";
  const widths: number[] = [2, 1, 2, 1];
  for (let i = 0; i < safe.length; i++) {
    const ch = safe.charCodeAt(i);
    widths.push(((ch >> 4) & 3) + 1);
    widths.push((ch & 3) + 1);
    widths.push(((ch >> 2) & 1) + 1);
    widths.push(1);
  }
  widths.push(2, 1, 2);
  return widths;
}

function buildQrCells(value: string, size = 15): boolean[][] {
  const grid: boolean[][] = Array.from({ length: size }, () =>
    Array.from({ length: size }, () => false)
  );
  const drawFinder = (r0: number, c0: number) => {
    for (let r = 0; r < 5; r++) {
      for (let c = 0; c < 5; c++) {
        const border = r === 0 || r === 4 || c === 0 || c === 4;
        const center = r === 2 && c === 2;
        grid[r0 + r][c0 + c] = border || center;
      }
    }
  };
  drawFinder(0, 0);
  drawFinder(0, size - 5);
  drawFinder(size - 5, 0);

  let hash = 2166136261;
  for (let i = 0; i < value.length; i++) {
    hash ^= value.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      const inFinder =
        (r < 6 && c < 6) || (r < 6 && c >= size - 6) || (r >= size - 6 && c < 6);
      if (inFinder) continue;
      hash ^= (r * 31 + c * 17) & 0xff;
      hash = Math.imul(hash, 16777619);
      grid[r][c] = (hash & 1) === 1;
    }
  }
  return grid;
}

export function LabelPrintModal({
  target,
  onClose,
}: {
  target: LabelTarget | null;
  onClose: () => void;
}) {
  const toast = useToast();
  const [downloading, setDownloading] = useState(false);

  const bars = useMemo(() => {
    const widths = buildBarcodeBars(target?.code ?? "");
    const rects: Array<{ x: number; width: number }> = [];
    let x = 0;
    for (let idx = 0; idx < widths.length; idx++) {
      const width = widths[idx] * 2;
      if (idx % 2 === 0) {
        rects.push({ x, width });
      }
      x += width;
    }
    return { rects, totalWidth: x };
  }, [target?.code]);
  const qr = useMemo(() => buildQrCells(target?.code ?? ""), [target?.code]);

  if (!target) return null;

  const handleDownloadZpl = async () => {
    setDownloading(true);
    try {
      const token = getAccessToken();
      const path =
        target.kind === "product"
          ? `/api/labels/product/${target.id}/zpl`
          : `/api/labels/location/${target.id}/zpl`;
      const res = await fetch(`${API_BASE_URL}${path}`, {
        cache: "no-store",
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (!res.ok) {
        throw new Error(`Failed to generate ZPL (${res.status})`);
      }
      const zpl = await res.text();
      const blob = new Blob([zpl], { type: "text/plain;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${target.kind}-${target.code.replace(/[^a-zA-Z0-9_-]/g, "_")}.zpl`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      toast.success("Zebra ZPL II label file downloaded.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to download ZPL label");
    } finally {
      setDownloading(false);
    }
  };

  return (
    <Modal
      open={Boolean(target)}
      onClose={onClose}
      title={target.kind === "product" ? "Product Barcode Label" : "Warehouse Bin QR Label"}
      subtitle="Print directly on thermal/desktop printers or export Zebra ZPL II commands."
      size="md"
    >
      <div className="space-y-5">
        {/* Printable Label Preview */}
        <div className="label-preview-light mx-auto max-w-sm rounded-xl border-2 border-dashed border-slate-300 bg-white p-5 text-center shadow-xs">
          <div className="mb-2 flex items-center justify-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-indigo-600">
            <FiTag className="h-3.5 w-3.5" />
            <span>{target.kind === "product" ? "INVENTORY SKU LABEL" : "BIN LOCATION LABEL"}</span>
          </div>
          <p className="text-base font-bold text-slate-900">{target.title}</p>
          {target.subtitle && <p className="mt-0.5 text-xs text-slate-500">{target.subtitle}</p>}

          <div className="my-4 flex justify-center">
            {target.kind === "product" ? (
              <svg
                viewBox={`0 0 ${bars.totalWidth} 60`}
                className="h-16 w-full max-w-[280px]"
                role="img"
                aria-label={`Barcode ${target.code}`}
              >
                {bars.rects.map((rect, idx) => (
                  <rect key={idx} x={rect.x} y={0} width={rect.width} height={60} fill="#0f172a" />
                ))}
              </svg>
            ) : (
              <svg
                viewBox="0 0 150 150"
                className="h-32 w-32 rounded border border-slate-200 p-1"
                role="img"
                aria-label={`QR ${target.code}`}
              >
                {qr.map((row, r) =>
                  row.map((filled, c) =>
                    filled ? (
                      <rect key={`${r}-${c}`} x={c * 10} y={r * 10} width={10} height={10} fill="#0f172a" />
                    ) : null
                  )
                )}
              </svg>
            )}
          </div>

          <p className="font-mono text-sm font-bold tracking-widest text-slate-900">{target.code}</p>
          {target.meta && <p className="mt-1 text-[11px] text-slate-500">{target.meta}</p>}
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2 border-t border-slate-100 pt-4">
          <Button variant="secondary" onClick={onClose}>
            Close
          </Button>
          <Button variant="secondary" loading={downloading} onClick={handleDownloadZpl}>
            <FiDownload className="h-4 w-4" />
            Download ZPL
          </Button>
          <Button onClick={() => window.print()}>
            <FiPrinter className="h-4 w-4" />
            Print Label
          </Button>
        </div>
      </div>
    </Modal>
  );
}

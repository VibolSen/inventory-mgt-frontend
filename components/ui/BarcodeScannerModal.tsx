"use client";

import React, { useEffect, useRef, useState } from "react";
import { FiCamera, FiX } from "react-icons/fi";
import { Button, Input, Modal } from "@/components/ui";

interface BarcodeDetectorLike {
  detect: (source: ImageBitmapSource) => Promise<Array<{ rawValue: string }>>;
}

declare global {
  interface Window {
    BarcodeDetector?: new (options?: { formats?: string[] }) => BarcodeDetectorLike;
  }
}

export function BarcodeScannerModal({
  open,
  onClose,
  onDetected,
  title = "Scan Barcode / QR",
}: {
  open: boolean;
  onClose: () => void;
  onDetected: (code: string) => void;
  title?: string;
}) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [manualCode, setManualCode] = useState("");
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [cameraActive, setCameraActive] = useState(false);

  useEffect(() => {
    if (!open) return;
    let stream: MediaStream | null = null;
    let rafId = 0;
    let cancelled = false;

    const startCamera = async () => {
      setCameraError(null);
      if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
        setCameraError("Camera access is not available in this browser. Enter barcode manually below.");
        return;
      }
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: "environment" },
        });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
          setCameraActive(true);
        }

        if (typeof window !== "undefined" && window.BarcodeDetector) {
          const detector = new window.BarcodeDetector({
            formats: ["ean_13", "ean_8", "code_128", "code_39", "upc_a", "qr_code"],
          });
          const tick = async () => {
            if (cancelled || !videoRef.current) return;
            try {
              const codes = await detector.detect(videoRef.current);
              if (codes.length > 0 && codes[0].rawValue) {
                onDetected(codes[0].rawValue);
                onClose();
                return;
              }
            } catch {
              // ignore frame errors
            }
            rafId = requestAnimationFrame(tick);
          };
          rafId = requestAnimationFrame(tick);
        } else {
          setCameraError("Camera preview active (USB scanner or manual entry supported below).");
        }
      } catch {
        setCameraError("Unable to open camera (permission denied or no camera). Use manual or USB scanner entry below.");
      }
    };

    startCamera();

    return () => {
      cancelled = true;
      setCameraActive(false);
      if (rafId) cancelAnimationFrame(rafId);
      if (stream) stream.getTracks().forEach((t) => t.stop());
    };
  }, [open, onDetected, onClose]);

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualCode.trim()) return;
    onDetected(manualCode.trim());
    setManualCode("");
    onClose();
  };

  return (
    <Modal open={open} onClose={onClose} title={title} subtitle="Point camera at a barcode/QR code or scan with a USB/Bluetooth handheld scanner.">
      <div className="space-y-4">
        <div className="relative overflow-hidden rounded-xl border border-slate-200 bg-slate-900">
          <video ref={videoRef} muted playsInline className="h-56 w-full object-cover" />
          {!cameraActive && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-slate-900/80 text-slate-300">
              <FiCamera className="h-8 w-8" />
              <span className="text-xs">Camera Preview</span>
            </div>
          )}
        </div>

        {cameraError && (
          <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
            {cameraError}
          </p>
        )}

        <form onSubmit={handleManualSubmit} className="flex items-end gap-2">
          <div className="flex-1">
            <Input
              label="Manual / USB Scanner Input"
              autoFocus
              placeholder="Scan or type barcode / SKU..."
              value={manualCode}
              onChange={(e) => setManualCode(e.target.value)}
            />
          </div>
          <Button type="submit">Apply</Button>
          <Button type="button" variant="secondary" onClick={onClose}>
            <FiX className="h-4 w-4" />
          </Button>
        </form>
      </div>
    </Modal>
  );
}

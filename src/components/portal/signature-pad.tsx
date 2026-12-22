'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Undo2, Eraser } from 'lucide-react';
import { Button } from '@/components/ui/button';

export function SignaturePad({
  onChangeDataUrl,
}: {
  onChangeDataUrl: (dataUrl: string | null) => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [drawing, setDrawing] = useState(false);
  const [snapshots, setSnapshots] = useState<ImageData[]>([]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = canvas.getBoundingClientRect();
    canvas.width = Math.max(rect.width * dpr, 300 * dpr);
    canvas.height = 140 * dpr;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.scale(dpr, dpr);
      ctx.lineWidth = 2;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.strokeStyle = '#111827';
    }
  }, []);

  function getPoint(e: React.PointerEvent<HTMLCanvasElement>) {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    };
  }

  function handlePointerDown(e: React.PointerEvent<HTMLCanvasElement>) {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;

    const snap = ctx.getImageData(0, 0, canvas.width, canvas.height);
    setSnapshots((prev) => [...prev.slice(-15), snap]);

    const pt = getPoint(e);
    ctx.beginPath();
    ctx.moveTo(pt.x, pt.y);
    setDrawing(true);
    e.currentTarget.setPointerCapture(e.pointerId);
  }

  function handlePointerMove(e: React.PointerEvent<HTMLCanvasElement>) {
    if (!drawing) return;
    const ctx = canvasRef.current?.getContext('2d');
    if (!ctx) return;
    const pt = getPoint(e);
    ctx.lineTo(pt.x, pt.y);
    ctx.stroke();
  }

  function handlePointerUp() {
    if (!drawing) return;
    setDrawing(false);
    const canvas = canvasRef.current;
    if (canvas) {
      onChangeDataUrl(canvas.toDataURL('image/png'));
    }
  }

  function handleClear() {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    setSnapshots([]);
    onChangeDataUrl(null);
  }

  function handleUndo() {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx || snapshots.length === 0) return;
    const prev = snapshots[snapshots.length - 1];
    ctx.putImageData(prev, 0, 0);
    const nextSnaps = snapshots.slice(0, -1);
    setSnapshots(nextSnaps);
    onChangeDataUrl(nextSnaps.length > 0 ? canvas.toDataURL('image/png') : null);
  }

  return (
    <div className="space-y-2">
      <div className="rounded-xl bg-[#F7F8FA] border border-slate-200 overflow-hidden touch-none">
        <canvas
          ref={canvasRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          className="w-full h-[140px] block cursor-crosshair"
        />
      </div>
      <div className="flex items-center justify-between text-xs">
        <span className="text-[11px] font-mono text-slate-400">
          Draw signature above (mouse or touch)
        </span>
        <div className="flex gap-2">
          <Button
            type="button"
            size="sm"
            variant="ghost"
            onClick={handleUndo}
            disabled={snapshots.length === 0}
          >
            <Undo2 className="w-3.5 h-3.5" />
            Undo
          </Button>
          <Button type="button" size="sm" variant="ghost" onClick={handleClear}>
            <Eraser className="w-3.5 h-3.5" />
            Clear
          </Button>
        </div>
      </div>
    </div>
  );
}


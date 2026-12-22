'use client';

import React from 'react';

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en">
      <body className="bg-[#F4F5F7] text-slate-900 min-h-screen flex items-center justify-center p-6">
        <div className="max-w-md w-full rounded-2xl bg-white border border-slate-200 p-8 text-center space-y-4 shadow-xl">
          <p className="font-mono text-xs uppercase text-rose-600">Critical Error</p>
          <h1 className="text-lg font-bold">Application Recovery</h1>
          <button
            type="button"
            onClick={() => reset()}
            className="px-4 py-2 rounded-xl bg-[#C4F468] text-slate-900 font-semibold text-sm"
          >
            Reload Workspace
          </button>
        </div>
      </body>
    </html>
  );
}

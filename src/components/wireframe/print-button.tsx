'use client';

export function PrintTriggerButton({ label = 'Print / Save PDF' }: { label?: string }) {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="bg-gray-900 text-white px-4 py-1.5 rounded text-xs font-mono"
    >
      {label}
    </button>
  );
}


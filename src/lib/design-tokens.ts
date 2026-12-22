// Obsidian Design System Tokens
export const obsidian = {
  // Canvas backgrounds
  bg: {
    primary: '#07090E',
    elevated: '#0D111A',
    surface: '#111827',
    card: 'rgba(15, 23, 42, 0.4)',
  },
  // Glass surface classes
  glass: {
    surface: 'bg-slate-900/40 backdrop-blur-xl border border-white/[0.08] shadow-[0_8px_32px_0_rgba(0,0,0,0.6)]',
    surfaceHover: 'hover:border-indigo-500/40 hover:bg-slate-900/60 transition-all duration-300',
    card: 'bg-slate-900/30 backdrop-blur-lg border border-white/[0.06] shadow-[0_4px_16px_0_rgba(0,0,0,0.4)]',
    input: 'bg-slate-900/50 backdrop-blur-sm border border-white/[0.1] focus:border-indigo-500/50 focus:ring-1 focus:ring-indigo-500/20',
    modal: 'bg-slate-900/80 backdrop-blur-2xl border border-white/[0.1] shadow-[0_24px_64px_0_rgba(0,0,0,0.8)]',
  },
  // Accent gradients
  gradient: {
    brand: 'bg-gradient-to-r from-indigo-500 via-purple-500 to-violet-600',
    brandText: 'bg-gradient-to-r from-indigo-400 via-purple-400 to-violet-500 bg-clip-text text-transparent',
    success: 'bg-gradient-to-r from-emerald-400 to-teal-500',
    successText: 'bg-gradient-to-r from-emerald-400 to-teal-500 bg-clip-text text-transparent',
    warning: 'bg-gradient-to-r from-amber-400 to-orange-500',
    warningText: 'bg-gradient-to-r from-amber-400 to-orange-500 bg-clip-text text-transparent',
    danger: 'bg-gradient-to-r from-rose-500 to-red-600',
    dangerText: 'bg-gradient-to-r from-rose-500 to-red-600 bg-clip-text text-transparent',
  },
} as const;


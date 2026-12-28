export default function AppLoading() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="space-y-2">
        <div className="h-3 w-20 rounded-full bg-slate-200/80" />
        <div className="h-8 w-52 rounded-xl bg-slate-200/90" />
        <div className="h-4 w-80 max-w-full rounded-lg bg-slate-200/70" />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {[1, 2, 3, 4].map((i) => (
          <div
            key={i}
            className="h-28 rounded-2xl bg-white border border-[#E5E7EB] p-5 space-y-3"
          >
            <div className="h-3 w-24 rounded bg-slate-200/80" />
            <div className="h-7 w-28 rounded-lg bg-slate-200/90" />
          </div>
        ))}
      </div>

      <div className="h-72 rounded-2xl bg-white border border-[#E5E7EB] p-6 space-y-4">
        <div className="h-5 w-40 rounded-lg bg-slate-200/90" />
        <div className="space-y-3 pt-2">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-10 rounded-xl bg-slate-100" />
          ))}
        </div>
      </div>
    </div>
  );
}


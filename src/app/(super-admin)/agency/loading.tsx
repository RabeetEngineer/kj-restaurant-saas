export default function AgencyLoading() {
  return (
    <div className="p-4 lg:p-6 space-y-5 max-w-[1440px] mx-auto animate-pulse">
      <div className="h-36 sm:h-40 rounded-2xl bg-[#0E2F24]/80" />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {Array.from({ length: 4 }).map((_, i) => (
          <div
            key={i}
            className="h-24 rounded-[14px] bg-white dark:bg-[#14201B] border border-[#DCE5DE] dark:border-[#25372E]"
          />
        ))}
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {Array.from({ length: 6 }).map((_, i) => (
          <div
            key={i}
            className="h-44 rounded-[14px] bg-white dark:bg-[#14201B] border border-[#DCE5DE] dark:border-[#25372E]"
          />
        ))}
      </div>
    </div>
  );
}

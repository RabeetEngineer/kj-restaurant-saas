export default function KitchenLoading() {
  return (
    <div className="p-4 lg:p-6 space-y-4 bg-[#F1F3EE] dark:bg-[#0D1512] min-h-[calc(100vh-4rem)] animate-pulse">
      <div className="h-9 w-40 rounded-lg bg-white dark:bg-[#14201B] border border-[#DCE5DE] dark:border-[#25372E]" />
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        {Array.from({ length: 4 }).map((_, i) => (
          <div
            key={i}
            className="h-16 rounded-[13px] bg-white dark:bg-[#14201B] border border-[#DCE5DE] dark:border-[#25372E]"
          />
        ))}
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {Array.from({ length: 6 }).map((_, i) => (
          <div
            key={i}
            className="h-60 rounded-[14px] bg-white dark:bg-[#14201B] border border-[#DCE5DE] dark:border-[#25372E]"
          />
        ))}
      </div>
    </div>
  );
}

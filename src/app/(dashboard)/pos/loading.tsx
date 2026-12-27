export default function PosLoading() {
  return (
    <div className="flex flex-col lg:flex-row flex-1 min-h-[calc(100vh-4rem)] bg-[#F1F3EE] dark:bg-[#0D1512] animate-pulse">
      <div className="hidden lg:flex flex-col w-[180px] xl:w-[196px] shrink-0 bg-white dark:bg-[#14201B] border-r border-[#DCE5DE] dark:border-[#25372E] p-2.5 gap-2">
        <div className="h-6 rounded bg-[#E6ECE7] dark:bg-[#1B2A23]" />
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="h-9 rounded-[10px] bg-[#EEF3EF] dark:bg-[#1B2A23]" />
        ))}
      </div>
      <div className="flex-1 p-4 space-y-4">
        <div className="h-16 rounded-[14px] bg-white dark:bg-[#14201B] border border-[#DCE5DE] dark:border-[#25372E]" />
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2.5">
          {Array.from({ length: 8 }).map((_, i) => (
            <div
              key={i}
              className="h-44 rounded-[14px] bg-white dark:bg-[#14201B] border border-[#DCE5DE] dark:border-[#25372E]"
            />
          ))}
        </div>
      </div>
      <div className="w-full lg:w-[340px] xl:w-[380px] shrink-0 bg-white dark:bg-[#14201B] border-l border-[#DCE5DE] dark:border-[#25372E] p-4 space-y-3">
        <div className="h-10 rounded-[10px] bg-[#EEF3EF] dark:bg-[#1B2A23]" />
        <div className="h-9 rounded-[10px] bg-[#EEF3EF] dark:bg-[#1B2A23]" />
        <div className="h-48 rounded-[12px] bg-[#F4F8F5] dark:bg-[#111C17]" />
        <div className="h-28 rounded-[12px] bg-[#EEF3EF] dark:bg-[#1B2A23]" />
      </div>
    </div>
  );
}

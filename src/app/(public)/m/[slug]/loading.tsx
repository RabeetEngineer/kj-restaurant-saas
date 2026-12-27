export default function StorefrontLoading() {
  return (
    <div className="min-h-screen bg-[#F1F3EE] animate-pulse">
      <div className="max-w-[1380px] w-full mx-auto px-3 sm:px-5 py-3 sm:py-4 space-y-3">
        <div className="h-14 rounded-[14px] bg-white border border-[#DCE5DE]" />
        <div className="flex flex-col lg:flex-row gap-4">
          <div className="flex-1 space-y-3">
            <div className="h-10 rounded-full bg-white border border-[#DCE5DE]" />
            <div className="flex gap-2 overflow-hidden">
              {Array.from({ length: 5 }).map((_, i) => (
                <div
                  key={i}
                  className="h-8 w-24 shrink-0 rounded-full bg-white border border-[#DCE5DE]"
                />
              ))}
            </div>
            <div className="grid grid-cols-2 xl:grid-cols-3 gap-2.5 sm:gap-3">
              {Array.from({ length: 6 }).map((_, i) => (
                <div
                  key={i}
                  className="h-52 rounded-[14px] bg-white border border-[#DCE5DE]"
                />
              ))}
            </div>
          </div>
          <div className="hidden lg:block w-[340px] xl:w-[380px] shrink-0 h-[460px] rounded-[16px] bg-white border border-[#DCE5DE]" />
        </div>
      </div>
    </div>
  );
}

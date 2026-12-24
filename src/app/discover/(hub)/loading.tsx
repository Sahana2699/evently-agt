/**
 * Shown while a Discover page loads: the header and eight card-shaped
 * placeholders, so nothing shifts when the real cards arrive.
 */
export default function DiscoverLoading() {
  return (
    <div className="flex min-h-full justify-center p-4 sm:p-8" aria-busy="true" aria-label="Loading Discover">
      <div className="w-full max-w-[1280px] rounded-[20px] bg-[var(--sf)] p-6 nm-4 lg:pl-[230px]">
        <div className="skeleton mb-7 h-[190px] rounded-3xl" />
        <div className="grid grid-cols-1 gap-5 min-[375px]:grid-cols-2 md:grid-cols-3 xl:grid-cols-4">
          {Array.from({ length: 8 }, (_, i) => (
            <div key={i} className="skeleton h-[290px] rounded-3xl nm-2" />
          ))}
        </div>
      </div>
    </div>
  );
}

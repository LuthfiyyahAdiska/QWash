export default function DashboardLoading() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="space-y-2">
        <div className="h-7 w-56 rounded-md bg-[#e5e7e3]" />
        <div className="h-4 w-80 max-w-full rounded-md bg-[#eceee9]" />
      </div>

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <div className="h-24 rounded-xl border border-[rgba(17,24,28,0.06)] bg-white" />
        <div className="h-24 rounded-xl border border-[rgba(17,24,28,0.06)] bg-white" />
        <div className="h-24 rounded-xl border border-[rgba(17,24,28,0.06)] bg-white" />
        <div className="h-24 rounded-xl border border-[rgba(17,24,28,0.06)] bg-white" />
      </div>

      <div className="h-72 rounded-xl border border-[rgba(17,24,28,0.06)] bg-white" />
    </div>
  );
}

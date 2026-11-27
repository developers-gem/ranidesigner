import Sidebar from "./sidebar";

export default function AdminLayout({ children }: any) {
  return (
    <div className="min-h-screen bg-white">
      {/* Fixed Sidebar */}
      <aside className="fixed top-0 left-0 bottom-0 z-50 w-64">
        <Sidebar />
      </aside>

      {/* Main Content */}
      <main className="ml-64 min-h-screen w-[calc(100%-16rem)] p-10">
        {children}
      </main>
    </div>
  );
}
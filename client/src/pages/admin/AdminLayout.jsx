
import { Outlet } from "react-router-dom";
import AdminSidebar from "../../components/admin/AdminSidebar";

const AdminLayout = () => {
  return (
    <div className="admin-3d flex min-h-screen w-full items-stretch">
      {/* Sidebar */}
      <AdminSidebar />

      {/* Main Content */}
      <div className="flex min-h-screen min-w-0 flex-1 flex-col">
        {/* Admin Header */}
        <header className="sticky top-0 z-40 flex min-h-16 shrink-0 items-center justify-between border-b border-white/10 bg-[#0b1222]/95 px-4 py-3 shadow-sm backdrop-blur-xl sm:px-6">
          <div className="min-w-0">
            <h1 className="text-base font-semibold text-white sm:text-lg">
              MKS Crackers Admin
            </h1>

            <p className="text-xs text-gray-400">
              Store Management Panel
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-3">
            <div className="hidden text-right sm:block">
              <p className="text-sm font-semibold text-gray-200">
                Administrator
              </p>

              <p className="text-xs text-gray-400">
                Admin Account
              </p>
            </div>

            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-red-100 text-lg">
              👤
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main className="admin-page-content min-h-0 min-w-0 flex-1 p-3 sm:p-5 lg:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default AdminLayout;

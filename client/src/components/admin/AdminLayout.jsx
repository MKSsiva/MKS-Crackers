import { NavLink, Outlet } from "react-router-dom";

const navigation = [
  {
    label: "Dashboard",
    path: "/admin",
    icon: "⌂",
    end: true,
  },
  {
    label: "Orders",
    path: "/admin/orders",
    icon: "📦",
  },
  {
    label: "Products",
    path: "/admin/products",
    icon: "🛍️",
  },
  {
    label: "Categories",
    path: "/admin/categories",
    icon: "🗂️",
  },
  {
    label: "Homepage Hero",
    path: "/admin/homepage/hero",
    icon: "🎨",
  },
  {
    label: "Homepage Promo",
    path: "/admin/homepage/promo",
    icon: "🎁",
  },
  {
    label: "Homepage Features",
    path: "/admin/homepage/features",
    icon: "✨",
  },
];

const AdminLayout = () => {
  return (
    <div className="admin-3d min-h-screen text-white">
      {/* Header */}
      <header className="sticky top-0 z-40 border-b border-white/10 bg-[#080d20]/95 px-4 py-3 backdrop-blur-xl sm:px-6 sm:py-4">
        <div className="mx-auto flex max-w-[1600px] items-center justify-between">
          <div>
            <h1 className="text-lg font-black tracking-wide sm:text-2xl">
              <span className="bg-gradient-to-r from-orange-400 to-yellow-300 bg-clip-text text-transparent">
                MKS Crackers
              </span>
            </h1>
            <p className="text-[10px] text-gray-400 sm:text-xs">
              Administration Panel
            </p>
          </div>

          <div className="rounded-full border border-orange-400/30 bg-orange-400/10 px-3 py-1.5 text-xs font-semibold text-orange-300 sm:px-4 sm:py-2 sm:text-sm">
            Admin
          </div>
        </div>
      </header>

      {/* Main Layout */}
      <div className="mx-auto flex max-w-[1600px] gap-6 px-3 py-4 sm:px-6 sm:py-6 lg:flex-row">

        {/* Desktop Sidebar - Hidden on Mobile */}
        <aside className="hidden w-64 shrink-0 lg:block">
          <div className="admin-3d-card sticky top-28 rounded-2xl p-4">
            <p className="mb-4 px-3 text-xs font-bold uppercase tracking-[0.2em] text-gray-500">
              Main Menu
            </p>

            <nav className="flex flex-col gap-2">
              {navigation.map((item) => (
                <NavLink
                  key={item.path}
                  to={item.path}
                  end={item.end}
                  className={({ isActive }) =>
                    `flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold transition-all duration-300 ${
                      isActive
                        ? "bg-gradient-to-r from-orange-500 to-amber-400 text-[#17101a] shadow-lg shadow-orange-500/20"
                        : "text-gray-400 hover:bg-white/10 hover:text-white hover:translate-x-1"
                    }`
                  }
                >
                  <span className="text-lg">{item.icon}</span>
                  <span>{item.label}</span>
                </NavLink>
              ))}
            </nav>
          </div>
        </aside>

        {/* Mobile Navigation - Only Visible on Mobile */}
        <div className="fixed bottom-0 left-0 z-50 w-full border-t border-white/10 bg-[#080d20]/95 p-2 backdrop-blur-xl lg:hidden">
          <nav className="flex items-center gap-2 overflow-x-auto pb-1">
            {navigation.map((item) => (
              <NavLink
                key={item.path}
                to={item.path}
                end={item.end}
                className={({ isActive }) =>
                  `flex min-w-[76px] shrink-0 flex-col items-center justify-center gap-1 rounded-xl px-3 py-2 text-center text-[10px] font-semibold transition-all duration-300 ${
                    isActive
                      ? "bg-gradient-to-r from-orange-500 to-amber-400 text-[#17101a] shadow-lg shadow-orange-500/20"
                      : "text-gray-400 hover:bg-white/10 hover:text-white"
                  }`
                }
              >
                <span className="text-lg">{item.icon}</span>
                <span>{item.label}</span>
              </NavLink>
            ))}
          </nav>
        </div>

        {/* Page Content */}
        <main className="min-w-0 flex-1 p-6 pb-24 lg:pb-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default AdminLayout;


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
      <header className="sticky top-0 z-40 border-b border-white/10 bg-[#080d20]/90 px-4 py-4 backdrop-blur-xl sm:px-6">
        <div className="mx-auto flex max-w-[1600px] items-center justify-between">
          <div>
            <h1 className="text-xl font-black tracking-wide sm:text-2xl">
              <span className="bg-gradient-to-r from-orange-400 to-yellow-300 bg-clip-text text-transparent">
                MKS Crackers
              </span>
            </h1>
            <p className="text-xs text-gray-400">
              Administration Panel
            </p>
          </div>

          <div className="rounded-full border border-orange-400/30 bg-orange-400/10 px-4 py-2 text-sm font-semibold text-orange-300">
            Admin
          </div>
        </div>
      </header>

      <div className="mx-auto flex max-w-[1600px] flex-col gap-6 px-4 py-6 sm:px-6 lg:flex-row">
        {/* Navigation */}
        <aside className="w-full shrink-0 lg:w-64">
          <div className="admin-3d-card rounded-2xl p-4">
            <p className="mb-4 px-3 text-xs font-bold uppercase tracking-[0.2em] text-gray-500">
              Main Menu
            </p>

            <nav className="flex gap-2 lg:flex-col">
              {navigation.map((item) => (
                <NavLink
                  key={item.path}
                  to={item.path}
                  end={item.end}
                  className={({ isActive }) =>
                    `flex flex-1 items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold transition-all duration-300 ${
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
        </aside>

        {/* Page Content */}
        <main className="min-w-0 flex-1">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default AdminLayout;

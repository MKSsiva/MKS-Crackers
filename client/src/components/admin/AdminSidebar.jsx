import { NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";

const AdminSidebar = () => {
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  const menuItems = [
    { name: "Dashboard", shortName: "Home", path: "/admin", icon: "📊" },
    { name: "Hero", shortName: "Hero", path: "/admin/homepage/hero", icon: "🖼️" },
    { name: "Promo Banner", shortName: "Promo", path: "/admin/homepage/promo", icon: "🎁" },
    { name: "Homepage Features", shortName: "Features", path: "/admin/homepage/features", icon: "⭐" },
    { name: "Categories", shortName: "Categories", path: "/admin/categories", icon: "📂" },
    { name: "Products", shortName: "Products", path: "/admin/products", icon: "🎆" },
    { name: "Orders", shortName: "Orders", path: "/admin/orders", icon: "📦" },
    { name: "Customers", shortName: "Customers", path: "/admin/customers", icon: "👥" },
    { name: "Offers", shortName: "Offers", path: "/admin/offers", icon: "🎁" },
    { name: "Settings", shortName: "Settings", path: "/admin/settings", icon: "⚙️" },
  ];

  const handleLogout = () => {
    logout();
    navigate("/admin/login", { replace: true });
  };

  return (
    <>
      {/* DESKTOP SIDEBAR */}
      <aside className="hidden min-h-screen w-64 shrink-0 flex-col border-r border-white/10 bg-[#0b1222] text-white lg:flex">
        {/* Logo */}
        <div className="flex h-16 items-center border-b border-gray-800 px-5">
          <div className="mr-3 flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-red-500 to-orange-500 text-xl shadow-lg">
            🎆
          </div>

          <div>
            <h2 className="text-lg font-bold">MKS Crackers</h2>
            <p className="text-xs text-gray-400">Admin Panel</p>
          </div>
        </div>

        {/* Admin Information */}
        <div className="border-b border-gray-800 px-5 py-5">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-red-600 text-lg">
              👤
            </div>

            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-white">
                {user?.name || "Administrator"}
              </p>
              <p className="truncate text-xs text-gray-400">
                {user?.email || "Admin Account"}
              </p>
            </div>
          </div>
        </div>

        {/* Desktop Navigation */}
        <nav className="flex-1 overflow-y-auto px-3 py-5">
          <p className="mb-3 px-3 text-xs font-semibold uppercase tracking-wider text-gray-500">
            Management
          </p>

          <div className="space-y-1">
            {menuItems.map((item) => (
              <NavLink
                key={item.path}
                to={item.path}
                end={item.path === "/admin"}
                className={({ isActive }) =>
                  `group flex items-center gap-3 rounded-lg px-3 py-3 text-sm font-medium transition-all duration-300 ${
                    isActive
                      ? "bg-gradient-to-r from-red-600 to-orange-500 text-white shadow-lg shadow-red-500/20"
                      : "text-gray-300 hover:translate-x-1 hover:bg-gray-800 hover:text-white"
                  }`
                }
              >
                <span className="flex w-6 justify-center text-lg">
                  {item.icon}
                </span>
                <span>{item.name}</span>
              </NavLink>
            ))}
          </div>
        </nav>

        {/* Desktop Bottom Actions */}
        <div className="border-t border-gray-800 p-3">
          <button
            type="button"
            onClick={() => navigate("/")}
            className="mb-1 flex w-full items-center gap-3 rounded-lg px-3 py-3 text-sm font-medium text-gray-300 transition hover:bg-gray-800 hover:text-white"
          >
            <span className="w-6 text-center">🌐</span>
            <span>View Store</span>
          </button>

          <button
            type="button"
            onClick={handleLogout}
            className="flex w-full items-center gap-3 rounded-lg px-3 py-3 text-sm font-medium text-gray-300 transition hover:bg-red-600 hover:text-white"
          >
            <span className="w-6 text-center">🚪</span>
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* MOBILE BOTTOM NAVIGATION */}
      <div className="fixed bottom-0 left-0 z-[100] w-full border-t border-white/10 bg-[#080d20]/95 px-2 pb-[max(8px,env(safe-area-inset-bottom))] pt-2 shadow-[0_-8px_30px_rgba(0,0,0,0.35)] backdrop-blur-xl lg:hidden">
        <nav className="flex items-center gap-2 overflow-x-auto overscroll-x-contain pb-1">
          {menuItems.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.path === "/admin"}
              className={({ isActive }) =>
                `flex min-w-[68px] shrink-0 flex-col items-center justify-center gap-1 rounded-xl px-2 py-2 text-center transition-all duration-300 ${
                  isActive
                    ? "bg-gradient-to-br from-red-600 to-orange-500 text-white shadow-lg shadow-red-500/20"
                    : "text-gray-400 active:bg-white/10"
                }`
              }
            >
              <span className="text-lg">{item.icon}</span>
              <span className="whitespace-nowrap text-[10px] font-semibold">
                {item.shortName}
              </span>
            </NavLink>
          ))}

          {/* Mobile View Store */}
          <button
            type="button"
            onClick={() => navigate("/")}
            className="flex min-w-[68px] shrink-0 flex-col items-center justify-center gap-1 rounded-xl px-2 py-2 text-gray-400"
          >
            <span className="text-lg">🌐</span>
            <span className="whitespace-nowrap text-[10px] font-semibold">
              Store
            </span>
          </button>

          {/* Mobile Logout */}
          <button
            type="button"
            onClick={handleLogout}
            className="flex min-w-[68px] shrink-0 flex-col items-center justify-center gap-1 rounded-xl px-2 py-2 text-red-400"
          >
            <span className="text-lg">🚪</span>
            <span className="whitespace-nowrap text-[10px] font-semibold">
              Logout
            </span>
          </button>
        </nav>
      </div>
    </>
  );
};

export default AdminSidebar;

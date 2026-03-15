import { NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import { useLang } from "../contexts/LanguageContext";

const navKeys = [
  { to: "/dashboard", key: "home", icon: HomeIcon, page: "dashboard" },
  { to: "/students", key: "students", icon: StudentsIcon, page: "students" },
  { to: "/absences", key: "absences", icon: AbsencesIcon, page: "absences" },
  { to: "/grades", key: "grades", icon: GradesIcon, page: "grades" },
  { to: "/reports", key: "reports", icon: ReportsIcon, page: "reports" },
  { to: "/users", key: "users", icon: UsersIcon, page: "users" },
];

export default function Layout({ children, pageTitle }) {
  const { user, logout, canAccess } = useAuth();
  const { t, lang, toggleLang, isRTL } = useLang();
  const navigate = useNavigate();

  const roleLabels = { admin: t.roleAdmin, teacher: t.roleTeacher, secretary: t.roleSecretary };

  const handleLogout = async () => {
    await logout();
    navigate("/login", { replace: true });
  };

  return (
    <div className="flex min-h-screen bg-gray-50">
      <aside
        className={`fixed top-0 z-30 flex h-screen w-60 flex-col bg-white ${
          isRTL ? "right-0 border-l border-gray-200" : "left-0 border-r border-gray-200"
        }`}
      >
        <div className="h-[3px] bg-[#1B8F5A]" />

        <div className="flex flex-col items-center gap-2 border-b border-gray-100 px-4 py-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#1B8F5A] text-sm font-bold text-white">
            ع ب خ
          </div>
          <p className="text-center text-xs leading-relaxed text-gray-500">
            {t.schoolNameSidebar}<br />{t.schoolNameSidebar2}
          </p>

          {/* Language toggle pill */}
          <div className="flex w-full overflow-hidden rounded-full border border-gray-200">
            <button
              onClick={() => lang !== "ar" && toggleLang()}
              className={`flex-1 px-3 py-1.5 text-xs font-medium transition ${
                lang === "ar"
                  ? "bg-[#1B8F5A] text-white"
                  : "bg-white text-gray-500 hover:bg-gray-50"
              }`}
            >
              {lang === "ar" ? "🇲🇦 العربية ✓" : "العربية"}
            </button>
            <button
              onClick={() => lang !== "fr" && toggleLang()}
              className={`flex-1 px-3 py-1.5 text-xs font-medium transition ${
                lang === "fr"
                  ? "bg-[#1B8F5A] text-white"
                  : "bg-white text-gray-500 hover:bg-gray-50"
              }`}
            >
              {lang === "fr" ? "🇫🇷 Français ✓" : "Français"}
            </button>
          </div>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4">
          <ul className="space-y-1">
            {navKeys.filter((item) => canAccess(item.page)).map((item) => (
              <li key={item.to}>
                <NavLink
                  to={item.to}
                  className={({ isActive }) =>
                    `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition ${
                      isActive
                        ? "bg-[#1B8F5A]/10 text-[#1B8F5A]"
                        : "text-gray-600 hover:bg-gray-50 hover:text-gray-900"
                    }`
                  }
                >
                  <item.icon />
                  {t[item.key]}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>

        <div className="border-t border-gray-100 px-4 py-4">
          <div className="mb-3">
            <p className="text-sm font-medium text-gray-800">
              {user?.first_name} {user?.last_name}
            </p>
            <p className="text-xs text-gray-400">{roleLabels[user?.role] ?? user?.role}</p>
          </div>
          <button
            onClick={handleLogout}
            className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-red-500 transition hover:bg-red-50"
          >
            <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>
            {t.logout}
          </button>
        </div>
      </aside>

      <div className={`flex-1 ${isRTL ? "mr-60" : "ml-60"}`}>
        {pageTitle && (
          <header className="sticky top-0 z-20 border-b border-gray-200 bg-white px-8 py-4">
            <h1 className="text-xl font-bold text-gray-800">{pageTitle}</h1>
          </header>
        )}
        <main className="p-6">{children}</main>
      </div>
    </div>
  );
}

function HomeIcon() {
  return (<svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-4 0a1 1 0 01-1-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 01-1 1h-2z" /></svg>);
}
function StudentsIcon() {
  return (<svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M23 21v-2a4 4 0 00-3-3.87" /><path d="M16 3.13a4 4 0 010 7.75" /></svg>);
}
function AbsencesIcon() {
  return (<svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="4" width="18" height="18" rx="2" /><line x1="16" y1="2" x2="16" y2="6" /><line x1="8" y1="2" x2="8" y2="6" /><line x1="3" y1="10" x2="21" y2="10" /><line x1="10" y1="14" x2="14" y2="18" /><line x1="14" y1="14" x2="10" y2="18" /></svg>);
}
function GradesIcon() {
  return (<svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z" /><polyline points="14 2 14 8 20 8" /><line x1="16" y1="13" x2="8" y2="13" /><line x1="16" y1="17" x2="8" y2="17" /><line x1="10" y1="9" x2="8" y2="9" /></svg>);
}
function ReportsIcon() {
  return (<svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="20" x2="18" y2="10" /><line x1="12" y1="20" x2="12" y2="4" /><line x1="6" y1="20" x2="6" y2="14" /></svg>);
}
function UsersIcon() {
  return (<svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M12 15c-4.42 0-8 1.79-8 4v1h16v-1c0-2.21-3.58-4-8-4z" /><circle cx="12" cy="7" r="4" /><path d="M20 8v4m2-2h-4" /></svg>);
}

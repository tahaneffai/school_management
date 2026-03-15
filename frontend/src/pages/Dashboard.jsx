import { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from "recharts";
import { useLang } from "../contexts/LanguageContext";
import { useAuth } from "../contexts/AuthContext";
import { getDashboardStats } from "../api/dashboard";

export default function Dashboard() {
  const { t, lang } = useLang();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(false);
    try {
      const res = await getDashboardStats();
      setData(res);
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  if (loading) return <SkeletonDashboard />;

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center gap-4 rounded-xl border border-gray-100 bg-white py-20 shadow-sm">
        <svg className="h-12 w-12 text-gray-300" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
          <circle cx="12" cy="12" r="10" />
          <line x1="12" y1="8" x2="12" y2="12" />
          <line x1="12" y1="16" x2="12.01" y2="16" />
        </svg>
        <p className="text-gray-500">{t.dashLoadError}</p>
        <button
          onClick={fetchData}
          className="rounded-lg bg-[#1B8F5A] px-6 py-2 text-sm font-medium text-white transition hover:bg-[#0F5C3A]"
        >
          {t.dashRetry}
        </button>
      </div>
    );
  }

  if (!data) return null;

  const { students, absences, grades, classes } = data;

  const shortLevelName = (name) => {
    const parts = name.split(" ");
    return parts.length >= 2 ? parts[1] : name;
  };

  const rateColor =
    absences.attendance_rate >= 90
      ? "text-green-600"
      : absences.attendance_rate >= 75
      ? "text-amber-500"
      : "text-red-500";

  const todayFormatted = new Date().toLocaleDateString(
    lang === "ar" ? "ar-MA" : "fr-FR",
    { weekday: "long", year: "numeric", month: "long", day: "numeric" }
  );

  return (
    <div className="space-y-6">
      {/* Greeting */}
      <div className="flex items-center gap-4">
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#1B8F5A] text-sm font-bold text-white">
          ع ب خ
        </div>
        <div>
          <h2 className="text-xl font-bold text-gray-800">
            {t.dashGreeting.replace("{name}", user?.first_name || user?.username)}
          </h2>
          <p className="text-sm text-gray-400">{todayFormatted}</p>
        </div>
      </div>

      {/* SECTION 1 — Stat cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          icon={<UsersIcon />}
          iconBg="bg-green-100 text-[#1B8F5A]"
          borderColor="border-s-[#1B8F5A]"
          title={t.dashTotalStudents}
          value={students.total}
          sub={`${t.dashActiveColon} ${students.active} | ${t.dashInactiveColon} ${students.inactive}`}
        />
        <StatCard
          icon={<CalendarIcon />}
          iconBg="bg-blue-100 text-blue-600"
          borderColor="border-s-blue-500"
          title={t.dashAttendanceRate}
          value={`${absences.attendance_rate}%`}
          valueClass={rateColor}
          sub={`${t.dashAbsencesMonth} ${absences.total_this_month}`}
        />
        <StatCard
          icon={<StarIcon />}
          iconBg="bg-amber-100 text-amber-600"
          borderColor="border-s-amber-500"
          title={t.dashOverallAvg}
          value={grades.overall_average != null ? `${grades.overall_average}/20` : "—"}
          sub={`${t.dashAcademicYear} ${grades.current_year || "—"}`}
        />
        <StatCard
          icon={<SchoolIcon />}
          iconBg="bg-purple-100 text-purple-600"
          borderColor="border-s-purple-500"
          title={t.dashClassesLevels}
          value={`${classes.total} ${t.dashClasses}`}
          sub={t.dashInLevels.replace("{x}", classes.total_levels)}
        />
      </div>

      {/* SECTION 2 — Charts */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <ChartCard title={t.dashStudentsByLevel}>
          <ResponsiveContainer width="100%" height={280}>
            <BarChart
              data={(students.by_level || []).map((l) => ({
                name: shortLevelName(l.level_name),
                value: l.count,
              }))}
              margin={{ top: 10, right: 10, left: 0, bottom: 0 }}
            >
              <CartesianGrid strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="name" tick={{ fontSize: 12 }} />
              <YAxis tick={{ fontSize: 12 }} />
              <Tooltip
                formatter={(val) => [val, t.dashStudentCount]}
                contentStyle={{ direction: lang === "ar" ? "rtl" : "ltr", fontFamily: "inherit" }}
              />
              <Bar dataKey="value" fill="#1B8F5A" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title={t.dashAbsencesByLevel}>
          <ResponsiveContainer width="100%" height={280}>
            <BarChart
              data={(absences.by_level || []).map((l) => ({
                name: shortLevelName(l.level_name),
                value: l.absences,
              }))}
              margin={{ top: 10, right: 10, left: 0, bottom: 0 }}
            >
              <CartesianGrid strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="name" tick={{ fontSize: 12 }} />
              <YAxis tick={{ fontSize: 12 }} />
              <Tooltip
                formatter={(val) => [val, t.dashAbsenceCount]}
                contentStyle={{ direction: lang === "ar" ? "rtl" : "ltr", fontFamily: "inherit" }}
              />
              <Bar dataKey="value" fill="#EF4444" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>

      {/* SECTION 3 — Tables */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="rounded-xl border border-gray-100 bg-white p-5 shadow-sm">
          <h3 className="mb-4 text-sm font-bold text-gray-700">{t.dashMostAbsent}</h3>
          {absences.most_absent_students?.length > 0 ? (
            <table className="w-full text-sm">
              <thead className="text-gray-400">
                <tr>
                  <th className="pb-2 text-start font-medium">#</th>
                  <th className="pb-2 text-start font-medium">{t.dashName}</th>
                  <th className="pb-2 text-start font-medium">{t.dashLevel}</th>
                  <th className="pb-2 text-center font-medium">{t.dashAbsCount}</th>
                </tr>
              </thead>
              <tbody>
                {absences.most_absent_students.map((s, i) => (
                  <tr key={s.student_id} className="border-t border-gray-100">
                    <td className="py-2 text-gray-500">{i + 1}</td>
                    <td className="py-2 font-medium text-gray-800">{s.full_name}</td>
                    <td className="py-2 text-gray-500">{s.level}</td>
                    <td className="py-2 text-center">
                      <span
                        className={`inline-block min-w-[28px] rounded-full px-2 py-0.5 text-xs font-bold ${
                          i === 0 ? "bg-red-100 text-red-600" : "bg-gray-100 text-gray-600"
                        }`}
                      >
                        {s.count}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p className="py-6 text-center text-gray-400">{t.noAbsences}</p>
          )}
        </div>

        <div className="rounded-xl border border-gray-100 bg-white p-5 shadow-sm">
          <h3 className="mb-4 text-sm font-bold text-gray-700">{t.dashTopStudents}</h3>
          {grades.top_students?.length > 0 ? (
            <table className="w-full text-sm">
              <thead className="text-gray-400">
                <tr>
                  <th className="pb-2 text-start font-medium">#</th>
                  <th className="pb-2 text-start font-medium">{t.dashName}</th>
                  <th className="pb-2 text-start font-medium">{t.dashLevel}</th>
                  <th className="pb-2 text-center font-medium">{t.dashAvg}</th>
                </tr>
              </thead>
              <tbody>
                {grades.top_students.map((s, i) => (
                  <tr key={s.student_id} className="border-t border-gray-100">
                    <td className="py-2 text-lg">
                      {i === 0 ? "🥇" : i === 1 ? "🥈" : i === 2 ? "🥉" : i + 1}
                    </td>
                    <td className="py-2 font-medium text-gray-800">{s.full_name}</td>
                    <td className="py-2 text-gray-500">{s.level}</td>
                    <td className="py-2 text-center">
                      <span className="inline-block min-w-[40px] rounded-full bg-green-100 px-2 py-0.5 text-xs font-bold text-green-700">
                        {s.average.toFixed(2)}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p className="py-6 text-center text-gray-400">{t.noGradesYet}</p>
          )}
        </div>
      </div>

      {/* SECTION 4 — Quick actions */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <ActionButton icon={<PlusIcon />} label={t.dashAddStudent} onClick={() => navigate("/students")} />
        <ActionButton icon={<CheckListIcon />} label={t.dashMarkAttendance} onClick={() => navigate("/absences")} />
        <ActionButton icon={<EditIcon />} label={t.dashEnterGrades} onClick={() => navigate("/grades")} />
      </div>
    </div>
  );
}

function StatCard({ icon, iconBg, borderColor, title, value, valueClass, sub }) {
  return (
    <div className={`flex items-center gap-4 rounded-xl border border-gray-100 bg-white p-5 shadow-sm transition hover:shadow-md border-s-4 ${borderColor}`}>
      <div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${iconBg}`}>{icon}</div>
      <div className="min-w-0">
        <p className="text-xs font-medium text-gray-400">{title}</p>
        <p className={`text-2xl font-bold ${valueClass || "text-gray-800"}`}>{value}</p>
        <p className="truncate text-xs text-gray-400">{sub}</p>
      </div>
    </div>
  );
}

function ChartCard({ title, children }) {
  return (
    <div className="rounded-xl border border-gray-100 bg-white p-5 shadow-sm">
      <h3 className="mb-3 text-sm font-bold text-gray-700">{title}</h3>
      {children}
    </div>
  );
}

function ActionButton({ icon, label, onClick }) {
  return (
    <button onClick={onClick} className="flex items-center justify-center gap-2 rounded-xl border-2 border-[#1B8F5A] bg-white px-4 py-3.5 text-sm font-medium text-[#1B8F5A] transition hover:bg-[#1B8F5A] hover:text-white">
      {icon}{label}
    </button>
  );
}

function SkeletonDashboard() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[1, 2, 3, 4].map((i) => <div key={i} className="h-28 rounded-xl bg-gray-200" />)}
      </div>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="h-80 rounded-xl bg-gray-200" />
        <div className="h-80 rounded-xl bg-gray-200" />
      </div>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="h-56 rounded-xl bg-gray-200" />
        <div className="h-56 rounded-xl bg-gray-200" />
      </div>
    </div>
  );
}

function UsersIcon() { return (<svg className="h-6 w-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M23 21v-2a4 4 0 00-3-3.87" /><path d="M16 3.13a4 4 0 010 7.75" /></svg>); }
function CalendarIcon() { return (<svg className="h-6 w-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="4" width="18" height="18" rx="2" /><line x1="16" y1="2" x2="16" y2="6" /><line x1="8" y1="2" x2="8" y2="6" /><line x1="3" y1="10" x2="21" y2="10" /><path d="M9 16l2 2 4-4" /></svg>); }
function StarIcon() { return (<svg className="h-6 w-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" /></svg>); }
function SchoolIcon() { return (<svg className="h-6 w-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M2 22h20" /><path d="M6 18V9" /><path d="M18 18V9" /><path d="M2 10l10-8 10 8" /><rect x="10" y="14" width="4" height="4" /></svg>); }
function PlusIcon() { return (<svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10" /><line x1="12" y1="8" x2="12" y2="16" /><line x1="8" y1="12" x2="16" y2="12" /></svg>); }
function CheckListIcon() { return (<svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 11l3 3L22 4" /><path d="M21 12v7a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2h11" /></svg>); }
function EditIcon() { return (<svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7" /><path d="M18.5 2.5a2.12 2.12 0 013 3L12 15l-4 1 1-4 9.5-9.5z" /></svg>); }

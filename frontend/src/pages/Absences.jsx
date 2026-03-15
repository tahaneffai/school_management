import { useState, useEffect, useCallback } from "react";
import { useLang } from "../contexts/LanguageContext";
import { useAuth } from "../contexts/AuthContext";
import { useToast } from "../components/ui/Toast";
import { getLevels, getClasses, getStudents } from "../api/students";
import {
  getAbsences,
  bulkMarkAttendance,
  getMonthlyStats,
} from "../api/absences";

export default function Absences() {
  const { t } = useLang();
  const { canEdit } = useAuth();
  const editable = canEdit("absences");
  const toast = useToast();
  const [tab, setTab] = useState("attendance");

  return (
    <div className="space-y-4">
      {/* Tabs */}
      <div className="flex gap-1 rounded-lg bg-gray-100 p-1">
        {["attendance", "stats"].map((key) => (
          <button
            key={key}
            onClick={() => setTab(key)}
            className={`flex-1 rounded-md px-4 py-2 text-sm font-medium transition ${
              tab === key
                ? "bg-white text-[#1B8F5A] shadow-sm"
                : "text-gray-500 hover:text-gray-700"
            }`}
          >
            {key === "attendance" ? t.tabAttendance : t.tabStats}
          </button>
        ))}
      </div>

      {!editable && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-2.5 text-sm text-amber-700">
          {t.absenceReadOnly}
        </div>
      )}

      {tab === "attendance" ? (
        <AttendanceTab t={t} toast={toast} editable={editable} />
      ) : (
        <StatsTab t={t} />
      )}
    </div>
  );
}

/* ═══════════════════════════════════════════════
   TAB 1 — Daily Attendance
   ═══════════════════════════════════════════════ */
function AttendanceTab({ t, toast, editable = true }) {
  const [levels, setLevels] = useState([]);
  const [classes, setClasses] = useState([]);
  const [levelId, setLevelId] = useState("");
  const [classId, setClassId] = useState("");
  const [date, setDate] = useState(() => todayStr());
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [alreadyMarked, setAlreadyMarked] = useState(false);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    getLevels().then(setLevels).catch(() => {});
  }, []);

  useEffect(() => {
    if (levelId) {
      getClasses(levelId).then(setClasses).catch(() => {});
      setClassId("");
    } else {
      setClasses([]);
      setClassId("");
    }
  }, [levelId]);

  const loadList = useCallback(async () => {
    if (!classId || !date) return;
    setLoading(true);
    setLoaded(false);
    try {
      const students = await getStudents({ class: classId, active: "true" });
      const list = Array.isArray(students) ? students : students.results ?? [];

      const existing = await getAbsences({ class: classId, date });
      const existingList = Array.isArray(existing)
        ? existing
        : existing.results ?? [];
      const map = {};
      existingList.forEach((a) => {
        map[a.student] = a;
      });

      const wasMarked = existingList.length > 0;
      setAlreadyMarked(wasMarked);

      setRows(
        list.map((s) => {
          const prev = map[s.id];
          return {
            student_id: s.id,
            full_name: s.full_name,
            registration_number: s.registration_number,
            photo: s.photo,
            status: prev ? prev.status : "present",
            justification: prev ? prev.justification : "none",
            reason: prev ? prev.reason : "",
          };
        })
      );
      setLoaded(true);
    } catch {
      toast.error(t.loadError);
    } finally {
      setLoading(false);
    }
  }, [classId, date, t, toast]);

  const setRowField = (idx, field, value) => {
    setRows((prev) => {
      const copy = [...prev];
      copy[idx] = { ...copy[idx], [field]: value };
      if (field === "status" && value === "present") {
        copy[idx].justification = "none";
        copy[idx].reason = "";
      }
      return copy;
    });
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await bulkMarkAttendance({
        class_id: Number(classId),
        date,
        records: rows.map((r) => ({
          student_id: r.student_id,
          status: r.status,
          justification: r.justification,
          reason: r.reason,
        })),
      });
      toast.success(t.attendanceSaved);
      setAlreadyMarked(true);
    } catch {
      toast.error(t.attendanceSaveError);
    } finally {
      setSaving(false);
    }
  };

  const counts = rows.reduce(
    (acc, r) => {
      acc[r.status] = (acc[r.status] || 0) + 1;
      return acc;
    },
    { present: 0, absent: 0, late: 0 }
  );

  return (
    <div className="space-y-4">
      {/* Controls bar */}
      <div className="flex flex-wrap items-end gap-3 rounded-xl border border-gray-100 bg-white p-4 shadow-sm">
        <Field label={t.dateLabel}>
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="input-base w-44"
          />
        </Field>
        <Field label={t.level}>
          <select
            value={levelId}
            onChange={(e) => setLevelId(e.target.value)}
            className="input-base w-48"
          >
            <option value="">{t.allLevels}</option>
            {levels.map((l) => (
              <option key={l.id} value={l.id}>
                {l.name}
              </option>
            ))}
          </select>
        </Field>
        <Field label={t.classLabel}>
          <select
            value={classId}
            onChange={(e) => setClassId(e.target.value)}
            className="input-base w-48"
            disabled={!levelId}
          >
            <option value="">{t.allClasses}</option>
            {classes.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </Field>
        <button
          onClick={loadList}
          disabled={!classId || loading}
          className="rounded-lg bg-[#1B8F5A] px-5 py-2 text-sm font-medium text-white transition hover:bg-[#0F5C3A] disabled:opacity-50"
        >
          {loading ? <Spinner /> : t.loadList}
        </button>
      </div>

      {/* Banner for already-marked */}
      {alreadyMarked && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-2.5 text-sm text-amber-700">
          {t.alreadyMarkedBanner}
        </div>
      )}

      {/* Table or placeholder */}
      {!loaded && !loading && (
        <div className="rounded-xl border border-gray-100 bg-white p-12 text-center text-gray-400 shadow-sm">
          {t.selectClassFirst}
        </div>
      )}

      {loading && <SkeletonRows />}

      {loaded && rows.length === 0 && !loading && (
        <div className="rounded-xl border border-gray-100 bg-white p-12 text-center text-gray-400 shadow-sm">
          {t.noStudentsInClass}
        </div>
      )}

      {loaded && rows.length > 0 && (
        <>
          <div className="overflow-x-auto rounded-xl border border-gray-100 bg-white shadow-sm">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 text-gray-500">
                <tr>
                  <th className="px-3 py-3 text-start font-medium">{t.thPhoto}</th>
                  <th className="px-3 py-3 text-start font-medium">{t.thFullName}</th>
                  <th className="px-3 py-3 text-start font-medium">{t.thRegNumber}</th>
                  <th className="px-3 py-3 text-center font-medium">{t.statusCol}</th>
                  <th className="px-3 py-3 text-start font-medium">{t.justificationCol}</th>
                  <th className="px-3 py-3 text-start font-medium">{t.reasonCol}</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r, idx) => (
                  <tr
                    key={r.student_id}
                    className="border-b border-gray-100 transition hover:bg-gray-50"
                  >
                    <td className="px-3 py-2">
                      {r.photo ? (
                        <img
                          src={r.photo}
                          className="h-9 w-9 rounded-full object-cover"
                          alt=""
                        />
                      ) : (
                        <div className="flex h-9 w-9 items-center justify-center rounded-full bg-gray-200 text-xs text-gray-500">
                          {r.full_name?.charAt(0)}
                        </div>
                      )}
                    </td>
                    <td className="px-3 py-2 font-medium text-gray-800">
                      {r.full_name}
                    </td>
                    <td className="px-3 py-2 text-gray-500">
                      {r.registration_number}
                    </td>
                    <td className="px-3 py-2">
                      <StatusToggle
                        value={r.status}
                        onChange={(v) => editable && setRowField(idx, "status", v)}
                        t={t}
                        disabled={!editable}
                      />
                    </td>
                    <td className="px-3 py-2">
                      {r.status !== "present" ? (
                        <select
                          value={r.justification}
                          onChange={(e) =>
                            setRowField(idx, "justification", e.target.value)
                          }
                          className="input-base w-32 text-xs"
                          disabled={!editable}
                        >
                          <option value="none">{t.justNone}</option>
                          <option value="justified">{t.justified}</option>
                          <option value="unjustified">{t.unjustified}</option>
                        </select>
                      ) : (
                        <span className="text-gray-300">—</span>
                      )}
                    </td>
                    <td className="px-3 py-2">
                      {r.status !== "present" ? (
                        <input
                          type="text"
                          value={r.reason}
                          onChange={(e) =>
                            setRowField(idx, "reason", e.target.value)
                          }
                          className="input-base w-full text-xs"
                          placeholder="..."
                          disabled={!editable}
                        />
                      ) : (
                        <span className="text-gray-300">—</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Summary + Save */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-gray-100 bg-white p-4 shadow-sm">
            <div className="flex gap-4 text-sm">
              <span className="text-green-600 font-medium">
                {t.summaryPresent} {counts.present}
              </span>
              <span className="text-red-500 font-medium">
                {t.summaryAbsent} {counts.absent}
              </span>
              <span className="text-amber-500 font-medium">
                {t.summaryLate} {counts.late}
              </span>
            </div>
            {editable && (
              <button
                onClick={handleSave}
                disabled={saving}
                className="rounded-lg bg-[#1B8F5A] px-8 py-2.5 text-sm font-medium text-white transition hover:bg-[#0F5C3A] disabled:opacity-50"
              >
                {saving ? <Spinner /> : t.saveAttendance}
              </button>
            )}
          </div>
        </>
      )}
    </div>
  );
}

/* ═══════════════════════════════════════════════
   TAB 2 — Monthly Statistics
   ═══════════════════════════════════════════════ */
function StatsTab({ t }) {
  const [levels, setLevels] = useState([]);
  const [classes, setClasses] = useState([]);
  const [levelId, setLevelId] = useState("");
  const [classId, setClassId] = useState("");
  const [month, setMonth] = useState(() => todayStr().slice(0, 7));
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    getLevels().then(setLevels).catch(() => {});
  }, []);

  useEffect(() => {
    if (levelId) {
      getClasses(levelId).then(setClasses).catch(() => {});
      setClassId("");
    } else {
      setClasses([]);
      setClassId("");
    }
  }, [levelId]);

  const loadStats = useCallback(async () => {
    if (!classId || !month) return;
    setLoading(true);
    try {
      const data = await getMonthlyStats(classId, month);
      setStats(data);
    } catch {
      setStats([]);
    } finally {
      setLoading(false);
    }
  }, [classId, month]);

  const totalStudents = stats?.length ?? 0;
  const totalAbs = stats?.reduce((s, r) => s + r.total_absences, 0) ?? 0;
  const avgAbs =
    totalStudents > 0 ? (totalAbs / totalStudents).toFixed(1) : 0;

  const [, monthNum] = month.split("-").map(Number);
  const daysInMonth = monthNum
    ? new Date(Number(month.split("-")[0]), monthNum, 0).getDate()
    : 30;
  const overallRate =
    totalStudents > 0
      ? Math.round(
          ((totalStudents * daysInMonth - totalAbs) /
            (totalStudents * daysInMonth)) *
            100
        )
      : 100;

  const highestStudent =
    stats && stats.length > 0
      ? stats.reduce((max, r) =>
          r.total_absences > max.total_absences ? r : max
        )
      : null;

  return (
    <div className="space-y-4">
      {/* Controls */}
      <div className="flex flex-wrap items-end gap-3 rounded-xl border border-gray-100 bg-white p-4 shadow-sm">
        <Field label={t.level}>
          <select
            value={levelId}
            onChange={(e) => setLevelId(e.target.value)}
            className="input-base w-48"
          >
            <option value="">{t.allLevels}</option>
            {levels.map((l) => (
              <option key={l.id} value={l.id}>
                {l.name}
              </option>
            ))}
          </select>
        </Field>
        <Field label={t.classLabel}>
          <select
            value={classId}
            onChange={(e) => setClassId(e.target.value)}
            className="input-base w-48"
            disabled={!levelId}
          >
            <option value="">{t.allClasses}</option>
            {classes.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </Field>
        <Field label={t.month}>
          <input
            type="month"
            value={month}
            onChange={(e) => setMonth(e.target.value)}
            className="input-base w-44"
          />
        </Field>
        <button
          onClick={loadStats}
          disabled={!classId || loading}
          className="rounded-lg bg-[#1B8F5A] px-5 py-2 text-sm font-medium text-white transition hover:bg-[#0F5C3A] disabled:opacity-50"
        >
          {loading ? <Spinner /> : t.showStats}
        </button>
      </div>

      {stats === null && !loading && (
        <div className="rounded-xl border border-gray-100 bg-white p-12 text-center text-gray-400 shadow-sm">
          {t.noStatsData}
        </div>
      )}

      {loading && <SkeletonRows />}

      {stats !== null && !loading && (
        <>
          {/* Summary cards */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard
              icon={<UsersIcon />}
              value={totalStudents}
              label={t.cardTotalStudents}
            />
            <StatCard
              icon={<ChartIcon />}
              value={avgAbs}
              label={t.cardAvgAbsences}
            />
            <StatCard
              icon={<AlertIcon />}
              value={
                highestStudent
                  ? `${highestStudent.full_name} (${highestStudent.total_absences})`
                  : "—"
              }
              label={t.cardHighestAbsence}
              small
            />
            <StatCard
              icon={<PercentIcon />}
              value={`${overallRate}%`}
              label={t.cardOverallRate}
            />
          </div>

          {/* Table */}
          <div className="overflow-x-auto rounded-xl border border-gray-100 bg-white shadow-sm">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 text-gray-500">
                <tr>
                  <th className="px-4 py-3 text-start font-medium">{t.thFullName}</th>
                  <th className="px-4 py-3 text-center font-medium">{t.totalAbsences}</th>
                  <th className="px-4 py-3 text-center font-medium">{t.justifiedCol}</th>
                  <th className="px-4 py-3 text-center font-medium">{t.unjustifiedCol}</th>
                  <th className="px-4 py-3 text-center font-medium">{t.lateCol}</th>
                  <th className="px-4 py-3 text-start font-medium">{t.attendanceRate}</th>
                </tr>
              </thead>
              <tbody>
                {[...stats]
                  .sort((a, b) => b.total_absences - a.total_absences)
                  .map((r) => {
                    const rate = Math.round(
                      ((daysInMonth - r.total_absences) / daysInMonth) * 100
                    );
                    return (
                      <tr
                        key={r.student_id}
                        className="border-b border-gray-100 transition hover:bg-gray-50"
                      >
                        <td className="px-4 py-3 font-medium text-gray-800">
                          {r.full_name}
                          {r.total_absences === 0 && (
                            <span className="ms-2 inline-flex items-center rounded-full bg-green-100 px-2 py-0.5 text-xs text-green-700">
                              ✓
                            </span>
                          )}
                          {r.total_absences > 5 && (
                            <span className="ms-2 inline-flex items-center rounded-full bg-red-100 px-2 py-0.5 text-xs text-red-600">
                              !
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-center">{r.total_absences}</td>
                        <td className="px-4 py-3 text-center text-green-600">{r.justified}</td>
                        <td className="px-4 py-3 text-center text-red-500">{r.unjustified}</td>
                        <td className="px-4 py-3 text-center text-amber-500">{r.late_count}</td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            <div className="h-2 flex-1 overflow-hidden rounded-full bg-gray-200">
                              <div
                                className="h-full rounded-full bg-[#1B8F5A] transition-all"
                                style={{ width: `${rate}%` }}
                              />
                            </div>
                            <span className="w-10 text-end text-xs font-medium text-gray-600">
                              {rate}%
                            </span>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}

/* ═══════════════════════════════════════════════
   Shared tiny components
   ═══════════════════════════════════════════════ */

function Field({ label, children }) {
  return (
    <div className="flex flex-col gap-1">
      <label className="text-xs font-medium text-gray-500">{label}</label>
      {children}
    </div>
  );
}

function StatusToggle({ value, onChange, t, disabled }) {
  const opts = [
    { key: "present", label: t.present, color: "green" },
    { key: "absent", label: t.absent, color: "red" },
    { key: "late", label: t.late, color: "amber" },
  ];
  const colorMap = {
    green: "bg-green-500 text-white",
    red: "bg-red-500 text-white",
    amber: "bg-amber-400 text-white",
  };
  return (
    <div className="inline-flex gap-0.5 rounded-lg bg-gray-100 p-0.5">
      {opts.map((o) => (
        <button
          key={o.key}
          type="button"
          onClick={() => !disabled && onChange(o.key)}
          disabled={disabled}
          className={`rounded-md px-2.5 py-1 text-xs font-medium transition ${
            value === o.key ? colorMap[o.color] : "text-gray-400 hover:text-gray-600"
          } ${disabled ? "opacity-60 cursor-not-allowed" : ""}`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

function StatCard({ icon, value, label, small }) {
  return (
    <div className="flex items-center gap-3 rounded-xl border border-gray-100 bg-white p-4 shadow-sm border-s-4 border-s-[#1B8F5A]">
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#1B8F5A]/10 text-[#1B8F5A]">
        {icon}
      </div>
      <div>
        <p className={`font-bold text-gray-800 ${small ? "text-sm" : "text-lg"}`}>
          {value}
        </p>
        <p className="text-xs text-gray-400">{label}</p>
      </div>
    </div>
  );
}

function SkeletonRows() {
  return (
    <div className="space-y-3 rounded-xl border border-gray-100 bg-white p-4 shadow-sm">
      {[1, 2, 3].map((i) => (
        <div key={i} className="flex gap-4 animate-pulse">
          <div className="h-9 w-9 rounded-full bg-gray-200" />
          <div className="flex-1 space-y-2 py-1">
            <div className="h-3 w-3/4 rounded bg-gray-200" />
            <div className="h-3 w-1/2 rounded bg-gray-200" />
          </div>
        </div>
      ))}
    </div>
  );
}

function Spinner() {
  return (
    <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none">
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.4 0 0 5.4 0 12h4z" />
    </svg>
  );
}

function todayStr() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/* ── Stat card icons ── */
function UsersIcon() {
  return (
    <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M23 21v-2a4 4 0 00-3-3.87" />
      <path d="M16 3.13a4 4 0 010 7.75" />
    </svg>
  );
}
function ChartIcon() {
  return (
    <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <line x1="18" y1="20" x2="18" y2="10" />
      <line x1="12" y1="20" x2="12" y2="4" />
      <line x1="6" y1="20" x2="6" y2="14" />
    </svg>
  );
}
function AlertIcon() {
  return (
    <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
      <line x1="12" y1="9" x2="12" y2="13" />
      <line x1="12" y1="17" x2="12.01" y2="17" />
    </svg>
  );
}
function PercentIcon() {
  return (
    <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <line x1="19" y1="5" x2="5" y2="19" />
      <circle cx="6.5" cy="6.5" r="2.5" />
      <circle cx="17.5" cy="17.5" r="2.5" />
    </svg>
  );
}

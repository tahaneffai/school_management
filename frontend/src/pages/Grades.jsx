import { useState, useEffect, useCallback, useRef } from "react";
import { useLang } from "../contexts/LanguageContext";
import { useAuth } from "../contexts/AuthContext";
import { useToast } from "../components/ui/Toast";
import { getLevels, getClasses } from "../api/students";
import {
  getAcademicYears,
  getCurrentYear,
  getClassGrades,
  bulkSaveGrades,
  getSubjects,
  getStudentBulletin,
} from "../api/grades";
import Modal from "../components/ui/Modal";

export default function Grades() {
  const { t } = useLang();
  const [tab, setTab] = useState("entry");

  return (
    <div className="space-y-4">
      <div className="flex gap-1 rounded-lg bg-gray-100 p-1">
        {["entry", "results"].map((key) => (
          <button
            key={key}
            onClick={() => setTab(key)}
            className={`flex-1 rounded-md px-4 py-2 text-sm font-medium transition ${
              tab === key
                ? "bg-white text-[#1B8F5A] shadow-sm"
                : "text-gray-500 hover:text-gray-700"
            }`}
          >
            {key === "entry" ? t.tabGradeEntry : t.tabResults}
          </button>
        ))}
      </div>

      {tab === "entry" ? <GradeEntryTab /> : <ResultsTab />}
    </div>
  );
}

/* ═══════════════════════════════════════
   Shared controls hook
   ═══════════════════════════════════════ */
function useGradeControls() {
  const [levels, setLevels] = useState([]);
  const [classes, setClasses] = useState([]);
  const [years, setYears] = useState([]);
  const [levelId, setLevelId] = useState("");
  const [classId, setClassId] = useState("");
  const [yearId, setYearId] = useState("");
  const [trimester, setTrimester] = useState(1);

  useEffect(() => {
    getLevels().then(setLevels).catch(() => {});
    getAcademicYears().then((data) => {
      const list = Array.isArray(data) ? data : data.results ?? [];
      setYears(list);
      getCurrentYear()
        .then((cur) => setYearId(String(cur.id)))
        .catch(() => {
          if (list.length > 0) setYearId(String(list[0].id));
        });
    });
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

  return {
    levels, classes, years,
    levelId, setLevelId,
    classId, setClassId,
    yearId, setYearId,
    trimester, setTrimester,
  };
}

/* ═══════════════════════════════════════
   TAB 1 — Grade Entry Grid
   ═══════════════════════════════════════ */
function GradeEntryTab() {
  const { t, lang } = useLang();
  const { isTeacher, user } = useAuth();
  const toast = useToast();
  const ctrl = useGradeControls();

  const [subjects, setSubjects] = useState([]);
  const [students, setStudents] = useState([]);
  const [grid, setGrid] = useState({});
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [loaded, setLoaded] = useState(false);

  const loadData = useCallback(async () => {
    if (!ctrl.classId || !ctrl.yearId) return;
    setLoading(true);
    setLoaded(false);
    try {
      const data = await getClassGrades(ctrl.classId, ctrl.yearId, ctrl.trimester);
      setSubjects(data.subjects || []);
      setStudents(data.students || []);

      const g = {};
      (data.students || []).forEach((s) => {
        g[s.student_id] = {};
        (data.subjects || []).forEach((subj) => {
          const val = s.subject_scores?.[subj.id];
          g[s.student_id][subj.id] = val != null ? String(val) : "";
        });
      });
      setGrid(g);
      setLoaded(true);
    } catch {
      toast.error(t.loadError);
    } finally {
      setLoading(false);
    }
  }, [ctrl.classId, ctrl.yearId, ctrl.trimester, t, toast]);

  const setCell = (studentId, subjectId, value) => {
    if (value !== "" && (isNaN(Number(value)) || Number(value) < 0 || Number(value) > 20))
      return;
    setGrid((prev) => ({
      ...prev,
      [studentId]: { ...prev[studentId], [subjectId]: value },
    }));
  };

  const calcAvg = (studentId) => {
    const row = grid[studentId];
    if (!row) return null;
    let totalW = 0;
    let totalC = 0;
    subjects.forEach((s) => {
      const v = parseFloat(row[s.id]);
      if (!isNaN(v)) {
        totalW += v * Number(s.coefficient);
        totalC += Number(s.coefficient);
      }
    });
    return totalC > 0 ? (totalW / totalC).toFixed(2) : null;
  };

  const calcSubjectAvg = (subjectId) => {
    let sum = 0;
    let count = 0;
    Object.values(grid).forEach((row) => {
      const v = parseFloat(row[subjectId]);
      if (!isNaN(v)) {
        sum += v;
        count++;
      }
    });
    return count > 0 ? (sum / count).toFixed(2) : "—";
  };

  const handleSave = async () => {
    setSaving(true);
    let totalSaved = 0;
    try {
      for (const subj of subjects) {
        const grades = [];
        for (const s of students) {
          const val = grid[s.student_id]?.[subj.id];
          if (val !== "" && val != null && !isNaN(Number(val))) {
            grades.push({ student_id: s.student_id, score: Number(val) });
          }
        }
        if (grades.length > 0) {
          const res = await bulkSaveGrades({
            class_id: Number(ctrl.classId),
            subject_id: subj.id,
            academic_year_id: Number(ctrl.yearId),
            trimester: ctrl.trimester,
            grades,
          });
          totalSaved += res.created + res.updated;
        }
      }
      toast.success(t.gradesSaved.replace("{count}", totalSaved));
    } catch {
      toast.error(t.gradesSaveError);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      <ControlsBar ctrl={ctrl} t={t} onLoad={loadData} loading={loading} btnLabel={t.loadGrades} />

      {!loaded && !loading && (
        <Placeholder text={t.selectClassGrades} />
      )}

      {loading && <SkeletonRows />}

      {loaded && students.length === 0 && !loading && (
        <Placeholder text={t.noStudentsInClass} />
      )}

      {loaded && students.length > 0 && (
        <>
          <div className="overflow-x-auto rounded-xl border border-gray-100 bg-white shadow-sm">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 text-gray-500">
                <tr>
                  <th className="sticky start-0 z-10 bg-gray-50 px-3 py-3 text-start font-medium min-w-[180px]">
                    {t.thFullName}
                  </th>
                  {subjects.map((s) => (
                    <th key={s.id} className="px-2 py-3 text-center font-medium min-w-[90px]">
                      <div className="text-xs leading-tight">
                        {lang === "fr" && s.name_fr ? s.name_fr : s.name}
                      </div>
                      <span className="text-[10px] text-gray-400">
                        {t.coeff}{s.coefficient}
                      </span>
                    </th>
                  ))}
                  <th className="px-3 py-3 text-center font-medium min-w-[80px] bg-gray-100">
                    {t.average}
                  </th>
                </tr>
              </thead>
              <tbody>
                {students.map((s) => {
                  const avg = calcAvg(s.student_id);
                  const avgNum = avg ? parseFloat(avg) : null;
                  return (
                    <tr key={s.student_id} className="border-b border-gray-100">
                      <td className="sticky start-0 z-10 bg-white px-3 py-2 font-medium text-gray-800 whitespace-nowrap">
                        {s.full_name}
                      </td>
                      {subjects.map((subj) => {
                        const val = grid[s.student_id]?.[subj.id] ?? "";
                        const num = parseFloat(val);
                        let bg = "";
                        if (val !== "" && !isNaN(num)) {
                          bg = num >= 10 ? "bg-green-50" : "bg-red-50";
                        }
                        return (
                          <td key={subj.id} className={`px-1 py-1 ${bg}`}>
                            <input
                              type="number"
                              min="0"
                              max="20"
                              step="0.25"
                              value={val}
                              onChange={(e) =>
                                setCell(s.student_id, subj.id, e.target.value)
                              }
                              className="w-full rounded border border-gray-200 px-2 py-1.5 text-center text-sm focus:outline-none focus:ring-1 focus:ring-[#1B8F5A]"
                            />
                          </td>
                        );
                      })}
                      <td className="bg-gray-50 px-3 py-2 text-center">
                        <span
                          className={`font-bold ${
                            avgNum != null
                              ? avgNum >= 10
                                ? "text-green-600"
                                : "text-red-500"
                              : "text-gray-400"
                          }`}
                        >
                          {avg ?? "—"}
                        </span>
                      </td>
                    </tr>
                  );
                })}
                {/* Class average row */}
                <tr className="bg-gray-100 font-medium">
                  <td className="sticky start-0 z-10 bg-gray-100 px-3 py-2 text-gray-600">
                    {t.classAverage}
                  </td>
                  {subjects.map((subj) => (
                    <td key={subj.id} className="px-2 py-2 text-center text-gray-600">
                      {calcSubjectAvg(subj.id)}
                    </td>
                  ))}
                  <td className="px-3 py-2" />
                </tr>
              </tbody>
            </table>
          </div>

          {isTeacher() && ctrl.classId && !ctrl.classes.find(c => String(c.id) === String(ctrl.classId) && c.teacher === user?.id) ? (
            <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-center text-sm text-amber-700">
              {t.classNotAssigned}
            </div>
          ) : (
            <button
              onClick={handleSave}
              disabled={saving}
              className="w-full rounded-lg bg-[#1B8F5A] py-3 text-sm font-medium text-white transition hover:bg-[#0F5C3A] disabled:opacity-50"
            >
              {saving ? (
                <span className="flex items-center justify-center gap-2">
                  <Spinner /> {t.savingGrades}
                </span>
              ) : (
                t.saveAllGrades
              )}
            </button>
          )}
        </>
      )}
    </div>
  );
}

/* ═══════════════════════════════════════
   TAB 2 — Results & Ranking
   ═══════════════════════════════════════ */
function ResultsTab() {
  const { t, lang } = useLang();
  const toast = useToast();
  const ctrl = useGradeControls();

  const [subjects, setSubjects] = useState([]);
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(false);
  const [loaded, setLoaded] = useState(false);

  const [bulletin, setBulletin] = useState(null);
  const [bulletinOpen, setBulletinOpen] = useState(false);
  const [bulletinLoading, setBulletinLoading] = useState(false);

  const loadResults = useCallback(async () => {
    if (!ctrl.classId || !ctrl.yearId) return;
    setLoading(true);
    setLoaded(false);
    try {
      const data = await getClassGrades(ctrl.classId, ctrl.yearId, ctrl.trimester);
      setSubjects(data.subjects || []);
      setStudents(data.students || []);
      setLoaded(true);
    } catch {
      toast.error(t.loadError);
    } finally {
      setLoading(false);
    }
  }, [ctrl.classId, ctrl.yearId, ctrl.trimester, t, toast]);

  const openBulletin = async (studentId) => {
    setBulletinLoading(true);
    setBulletinOpen(true);
    try {
      const data = await getStudentBulletin(studentId, ctrl.yearId, ctrl.trimester);
      setBulletin(data);
    } catch {
      toast.error(t.loadError);
      setBulletinOpen(false);
    } finally {
      setBulletinLoading(false);
    }
  };

  const appreciate = (avg) => {
    if (avg == null) return { label: "—", cls: "bg-gray-100 text-gray-500" };
    if (avg >= 18) return { label: t.excellent, cls: "bg-green-700 text-white" };
    if (avg >= 15) return { label: t.veryGood, cls: "bg-green-500 text-white" };
    if (avg >= 12) return { label: t.good, cls: "bg-blue-500 text-white" };
    if (avg >= 10) return { label: t.acceptable, cls: "bg-yellow-400 text-gray-800" };
    return { label: t.weak, cls: "bg-red-500 text-white" };
  };

  const medal = (rank) => {
    if (rank === 1) return "🥇";
    if (rank === 2) return "🥈";
    if (rank === 3) return "🥉";
    return rank;
  };

  return (
    <div className="space-y-4">
      <ControlsBar ctrl={ctrl} t={t} onLoad={loadResults} loading={loading} btnLabel={t.showResults} />

      {!loaded && !loading && <Placeholder text={t.noResultsData} />}
      {loading && <SkeletonRows />}

      {loaded && students.length > 0 && (
        <div className="overflow-x-auto rounded-xl border border-gray-100 bg-white shadow-sm">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-gray-500">
              <tr>
                <th className="px-3 py-3 text-center font-medium w-16">{t.rank}</th>
                <th className="px-3 py-3 text-start font-medium min-w-[180px]">{t.thFullName}</th>
                {subjects.map((s) => (
                  <th key={s.id} className="px-2 py-3 text-center font-medium min-w-[80px]">
                    <div className="text-xs leading-tight">
                      {lang === "fr" && s.name_fr ? s.name_fr : s.name}
                    </div>
                  </th>
                ))}
                <th className="px-3 py-3 text-center font-medium bg-gray-100 min-w-[70px]">
                  {t.average}
                </th>
                <th className="px-3 py-3 text-center font-medium min-w-[90px]">
                  {t.appreciation}
                </th>
                <th className="px-3 py-3 text-center font-medium w-24">
                  {t.thActions}
                </th>
              </tr>
            </thead>
            <tbody>
              {students.map((s) => {
                const avg = s.average;
                const app = appreciate(avg);
                const failed = avg != null && avg < 10;
                return (
                  <tr
                    key={s.student_id}
                    className={`border-b border-gray-100 transition ${
                      failed ? "bg-red-50/50" : "hover:bg-gray-50"
                    }`}
                  >
                    <td className="px-3 py-2.5 text-center text-lg">
                      {medal(s.rank)}
                    </td>
                    <td className="px-3 py-2.5 font-medium text-gray-800 whitespace-nowrap">
                      {s.full_name}
                    </td>
                    {subjects.map((subj) => {
                      const score = s.subject_scores?.[subj.id];
                      return (
                        <td key={subj.id} className="px-2 py-2.5 text-center">
                          {score != null ? (
                            <span className={score >= 10 ? "text-gray-700" : "text-red-500 font-medium"}>
                              {score}
                            </span>
                          ) : (
                            "—"
                          )}
                        </td>
                      );
                    })}
                    <td className="bg-gray-50 px-3 py-2.5 text-center">
                      <span className={`font-bold ${avg != null && avg >= 10 ? "text-green-600" : "text-red-500"}`}>
                        {avg != null ? avg.toFixed(2) : "—"}
                      </span>
                    </td>
                    <td className="px-3 py-2.5 text-center">
                      <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ${app.cls}`}>
                        {app.label}
                      </span>
                    </td>
                    <td className="px-3 py-2.5 text-center">
                      <button
                        onClick={() => openBulletin(s.student_id)}
                        className="rounded-lg bg-[#1B8F5A]/10 px-3 py-1.5 text-xs font-medium text-[#1B8F5A] transition hover:bg-[#1B8F5A]/20"
                      >
                        {t.viewBulletin}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Bulletin Modal */}
      <Modal
        isOpen={bulletinOpen}
        onClose={() => { setBulletinOpen(false); setBulletin(null); }}
        title={t.bulletinTitle}
        size="lg"
      >
        {bulletinLoading ? (
          <div className="flex justify-center py-12"><Spinner lg /></div>
        ) : bulletin ? (
          <BulletinContent bulletin={bulletin} t={t} lang={lang} onPrint={() => {
            const el = document.getElementById("bulletin-print");
            if (!el) return;
            const w = window.open("", "_blank");
            w.document.write(`<html dir="${lang === 'ar' ? 'rtl' : 'ltr'}"><head><title>${t.bulletinTitle}</title><style>
              body{font-family:sans-serif;padding:24px;font-size:14px}
              table{width:100%;border-collapse:collapse;margin:12px 0}
              th,td{border:1px solid #ccc;padding:6px 10px;text-align:center}
              th{background:#f5f5f5}
              .header{text-align:center;margin-bottom:16px}
              .info-grid{display:grid;grid-template-columns:1fr 1fr;gap:4px 20px;margin:12px 0}
              .summary{margin-top:12px;font-weight:bold}
            </style></head><body>${el.innerHTML}</body></html>`);
            w.document.close();
            w.print();
          }} />
        ) : null}
      </Modal>
    </div>
  );
}

/* ═══════════════════════════════════════
   Bulletin Content
   ═══════════════════════════════════════ */
function BulletinContent({ bulletin, t, lang, onPrint }) {
  const b = bulletin;
  const triLabels = { 1: t.trimester1, 2: t.trimester2, 3: t.trimester3 };

  const appreciate = (avg) => {
    if (avg == null) return "—";
    if (avg >= 18) return t.excellent;
    if (avg >= 15) return t.veryGood;
    if (avg >= 12) return t.good;
    if (avg >= 10) return t.acceptable;
    return t.weak;
  };

  return (
    <div>
      <div id="bulletin-print">
        {/* Header */}
        <div className="mb-4 text-center">
          <div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-full bg-[#1B8F5A] text-sm font-bold text-white">
            ع ب خ
          </div>
          <p className="text-sm font-bold text-gray-800">
            {t.schoolNameLine1}
          </p>
          <p className="text-xs text-gray-500">
            {t.academicYearLabel}: {b.academic_year} — {triLabels[b.trimester]}
          </p>
        </div>

        {/* Student info */}
        <div className="mb-4 grid grid-cols-2 gap-x-6 gap-y-1 rounded-lg border border-gray-200 p-3 text-sm">
          <div><span className="text-gray-500">{t.fullName}:</span> <strong>{b.student.full_name}</strong></div>
          <div><span className="text-gray-500">{t.thRegNumber}:</span> <strong>{b.student.registration_number}</strong></div>
          <div><span className="text-gray-500">{t.level}:</span> <strong>{b.student.level}</strong></div>
          <div><span className="text-gray-500">{t.classLabel}:</span> <strong>{b.student.class}</strong></div>
        </div>

        {/* Grades table */}
        <table className="w-full text-sm">
          <thead className="bg-gray-50">
            <tr>
              <th className="border border-gray-200 px-3 py-2 text-start font-medium">{t.subjectCol}</th>
              <th className="border border-gray-200 px-3 py-2 text-center font-medium w-16">{t.coeffCol}</th>
              <th className="border border-gray-200 px-3 py-2 text-center font-medium w-16">{t.scoreCol}</th>
              <th className="border border-gray-200 px-3 py-2 text-center font-medium w-20">{t.classAvgCol}</th>
            </tr>
          </thead>
          <tbody>
            {b.grades.map((g, i) => (
              <tr key={i} className="border-b border-gray-100">
                <td className="border border-gray-200 px-3 py-2">
                  {lang === "fr" && g.subject_name_fr ? g.subject_name_fr : g.subject_name}
                </td>
                <td className="border border-gray-200 px-3 py-2 text-center text-gray-500">{g.coefficient}</td>
                <td className={`border border-gray-200 px-3 py-2 text-center font-medium ${
                  g.score != null ? (g.score >= 10 ? "text-green-600" : "text-red-500") : ""
                }`}>
                  {g.score != null ? g.score : "—"}
                </td>
                <td className="border border-gray-200 px-3 py-2 text-center text-gray-500">
                  {g.class_average ?? "—"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {/* Summary */}
        <div className="mt-4 grid grid-cols-2 gap-3">
          <SummaryBox label={t.trimesterAvg} value={b.trimester_average != null ? `${b.trimester_average}${t.of20}` : "—"} />
          <SummaryBox label={t.annualAvg} value={b.annual_average != null ? `${b.annual_average}${t.of20}` : "—"} />
          <SummaryBox label={t.rankLabel} value={b.rank != null ? `${b.rank}/${b.class_size}` : "—"} />
          <SummaryBox label={t.absencesCount} value={b.absences_count} />
        </div>

        {b.trimester_average != null && (
          <div className="mt-3 rounded-lg border border-gray-200 p-3 text-center">
            <span className="text-sm text-gray-500">{t.appreciation}: </span>
            <span className="font-bold text-[#1B8F5A]">{appreciate(b.trimester_average)}</span>
          </div>
        )}
      </div>

      <div className="mt-4 flex justify-end">
        <button
          onClick={onPrint}
          className="rounded-lg bg-[#1B8F5A] px-6 py-2 text-sm font-medium text-white transition hover:bg-[#0F5C3A]"
        >
          {t.printBulletin}
        </button>
      </div>
    </div>
  );
}

function SummaryBox({ label, value }) {
  return (
    <div className="rounded-lg border border-gray-200 p-3 text-center">
      <p className="text-xs text-gray-500">{label}</p>
      <p className="text-lg font-bold text-gray-800">{value}</p>
    </div>
  );
}

/* ═══════════════════════════════════════
   Shared UI pieces
   ═══════════════════════════════════════ */
function ControlsBar({ ctrl, t, onLoad, loading, btnLabel }) {
  return (
    <div className="flex flex-wrap items-end gap-3 rounded-xl border border-gray-100 bg-white p-4 shadow-sm">
      <Field label={t.level}>
        <select value={ctrl.levelId} onChange={(e) => ctrl.setLevelId(e.target.value)} className="input-base w-48">
          <option value="">{t.allLevels}</option>
          {ctrl.levels.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
        </select>
      </Field>
      <Field label={t.classLabel}>
        <select value={ctrl.classId} onChange={(e) => ctrl.setClassId(e.target.value)} className="input-base w-48" disabled={!ctrl.levelId}>
          <option value="">{t.allClasses}</option>
          {ctrl.classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
      </Field>
      <Field label={t.academicYear}>
        <select value={ctrl.yearId} onChange={(e) => ctrl.setYearId(e.target.value)} className="input-base w-40">
          {ctrl.years.map((y) => <option key={y.id} value={y.id}>{y.name}</option>)}
        </select>
      </Field>
      <Field label={t.trimester}>
        <div className="inline-flex gap-0.5 rounded-lg bg-gray-100 p-0.5">
          {[1, 2, 3].map((n) => (
            <button
              key={n}
              type="button"
              onClick={() => ctrl.setTrimester(n)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition ${
                ctrl.trimester === n
                  ? "bg-[#1B8F5A] text-white"
                  : "text-gray-500 hover:text-gray-700"
              }`}
            >
              {t[`trimester${n}`]}
            </button>
          ))}
        </div>
      </Field>
      <button
        onClick={onLoad}
        disabled={!ctrl.classId || loading}
        className="rounded-lg bg-[#1B8F5A] px-5 py-2 text-sm font-medium text-white transition hover:bg-[#0F5C3A] disabled:opacity-50"
      >
        {loading ? <Spinner /> : btnLabel}
      </button>
    </div>
  );
}

function Field({ label, children }) {
  return (
    <div className="flex flex-col gap-1">
      <label className="text-xs font-medium text-gray-500">{label}</label>
      {children}
    </div>
  );
}

function Placeholder({ text }) {
  return (
    <div className="rounded-xl border border-gray-100 bg-white p-12 text-center text-gray-400 shadow-sm">
      {text}
    </div>
  );
}

function SkeletonRows() {
  return (
    <div className="space-y-3 rounded-xl border border-gray-100 bg-white p-4 shadow-sm">
      {[1, 2, 3].map((i) => (
        <div key={i} className="flex gap-4 animate-pulse">
          <div className="h-4 w-32 rounded bg-gray-200" />
          <div className="flex-1 flex gap-2">
            {[1, 2, 3, 4].map((j) => <div key={j} className="h-4 w-16 rounded bg-gray-200" />)}
          </div>
        </div>
      ))}
    </div>
  );
}

function Spinner({ lg }) {
  return (
    <svg className={`${lg ? "h-8 w-8" : "h-4 w-4"} animate-spin`} viewBox="0 0 24 24" fill="none">
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.4 0 0 5.4 0 12h4z" />
    </svg>
  );
}

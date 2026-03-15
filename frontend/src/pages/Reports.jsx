import { useState, useEffect, useCallback } from "react";
import { useLang } from "../contexts/LanguageContext";
import { useToast } from "../components/ui/Toast";
import { getLevels, getClasses, getStudents } from "../api/students";
import { getAcademicYears, getCurrentYear } from "../api/grades";
import {
  exportStudentsExcel,
  exportAbsencesExcel,
  exportGradesExcel,
  exportBulletinPDF,
  exportClassBulletinsPDF,
  exportClassListPDF,
  importStudentsExcel,
  downloadImportTemplate,
} from "../api/reports";

export default function Reports() {
  const { t } = useLang();
  const [tab, setTab] = useState("export");

  return (
    <div className="space-y-4">
      <div className="flex gap-1 rounded-lg bg-gray-100 p-1">
        {["export", "import", "bulletins"].map((key) => (
          <button
            key={key}
            onClick={() => setTab(key)}
            className={`flex-1 rounded-md px-4 py-2 text-sm font-medium transition ${
              tab === key
                ? "bg-white text-[#1B8F5A] shadow-sm"
                : "text-gray-500 hover:text-gray-700"
            }`}
          >
            {key === "export" ? t.tabExport : key === "import" ? t.tabImport : t.tabBulletins}
          </button>
        ))}
      </div>

      {tab === "export" && <ExportTab />}
      {tab === "import" && <ImportTab />}
      {tab === "bulletins" && <BulletinsTab />}
    </div>
  );
}

/* ═══════════════════════════════════════
   TAB 1 — Export
   ═══════════════════════════════════════ */
function ExportTab() {
  const { t } = useLang();
  const toast = useToast();
  const [levels, setLevels] = useState([]);
  const [classes1, setClasses1] = useState([]);
  const [classes2, setClasses2] = useState([]);
  const [classes3, setClasses3] = useState([]);
  const [classes4, setClasses4] = useState([]);
  const [years, setYears] = useState([]);

  const [f1, setF1] = useState({ level: "", cls: "", active: "" });
  const [f2, setF2] = useState({ level: "", cls: "", month: todayMonth() });
  const [f3, setF3] = useState({ level: "", cls: "", year: "", trimester: 1 });
  const [f4, setF4] = useState({ level: "", cls: "" });

  const [loading, setLoading] = useState({ s: false, a: false, g: false, c: false });

  useEffect(() => {
    getLevels().then(setLevels).catch(() => {});
    getAcademicYears().then((d) => {
      const list = Array.isArray(d) ? d : d.results ?? [];
      setYears(list);
      getCurrentYear()
        .then((c) => setF3((p) => ({ ...p, year: String(c.id) })))
        .catch(() => { if (list.length) setF3((p) => ({ ...p, year: String(list[0].id) })); });
    });
  }, []);

  const loadClasses = (levelId, setter) => {
    if (levelId) getClasses(levelId).then(setter).catch(() => {});
    else setter([]);
  };

  const doExport = async (key, fn) => {
    setLoading((p) => ({ ...p, [key]: true }));
    try {
      await fn();
      toast.success(t.downloadSuccess);
    } catch {
      toast.error(t.downloadError);
    } finally {
      setLoading((p) => ({ ...p, [key]: false }));
    }
  };

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      {/* Students Excel */}
      <ExportCard
        icon={<ExcelIcon />}
        title={t.exportStudentsTitle}
        desc={t.exportStudentsDesc}
        loading={loading.s}
        btnLabel={t.exportExcel}
        btnClass="bg-[#1B8F5A] hover:bg-[#0F5C3A]"
        onExport={() => doExport("s", () => exportStudentsExcel({ level: f1.level || undefined, class: f1.cls || undefined, active: f1.active || undefined }))}
      >
        <Sel label={t.level} value={f1.level} onChange={(v) => { setF1((p) => ({ ...p, level: v, cls: "" })); loadClasses(v, setClasses1); }} options={levels.map((l) => ({ value: l.id, label: l.name }))} placeholder={t.allLevels} />
        <Sel label={t.classLabel} value={f1.cls} onChange={(v) => setF1((p) => ({ ...p, cls: v }))} options={classes1.map((c) => ({ value: c.id, label: c.name }))} placeholder={t.allClasses} disabled={!f1.level} />
        <StatusToggle value={f1.active} onChange={(v) => setF1((p) => ({ ...p, active: v }))} t={t} />
      </ExportCard>

      {/* Absences Excel */}
      <ExportCard
        icon={<ExcelIcon />}
        title={t.exportAbsencesTitle}
        desc={t.exportAbsencesDesc}
        loading={loading.a}
        btnLabel={t.exportExcel}
        btnClass="bg-[#1B8F5A] hover:bg-[#0F5C3A]"
        disabled={!f2.cls || !f2.month}
        onExport={() => doExport("a", () => exportAbsencesExcel(f2.cls, f2.month))}
      >
        <Sel label={t.level} value={f2.level} onChange={(v) => { setF2((p) => ({ ...p, level: v, cls: "" })); loadClasses(v, setClasses2); }} options={levels.map((l) => ({ value: l.id, label: l.name }))} placeholder={t.allLevels} />
        <Sel label={t.classLabel} value={f2.cls} onChange={(v) => setF2((p) => ({ ...p, cls: v }))} options={classes2.map((c) => ({ value: c.id, label: c.name }))} placeholder={t.selectClass} disabled={!f2.level} />
        <Field label={t.month}><input type="month" value={f2.month} onChange={(e) => setF2((p) => ({ ...p, month: e.target.value }))} className="input-base w-full" /></Field>
      </ExportCard>

      {/* Grades Excel */}
      <ExportCard
        icon={<ExcelIcon />}
        title={t.exportGradesTitle}
        desc={t.exportGradesDesc}
        loading={loading.g}
        btnLabel={t.exportExcel}
        btnClass="bg-[#1B8F5A] hover:bg-[#0F5C3A]"
        disabled={!f3.cls || !f3.year}
        onExport={() => doExport("g", () => exportGradesExcel(f3.cls, f3.year, f3.trimester))}
      >
        <Sel label={t.level} value={f3.level} onChange={(v) => { setF3((p) => ({ ...p, level: v, cls: "" })); loadClasses(v, setClasses3); }} options={levels.map((l) => ({ value: l.id, label: l.name }))} placeholder={t.allLevels} />
        <Sel label={t.classLabel} value={f3.cls} onChange={(v) => setF3((p) => ({ ...p, cls: v }))} options={classes3.map((c) => ({ value: c.id, label: c.name }))} placeholder={t.selectClass} disabled={!f3.level} />
        <Sel label={t.academicYear} value={f3.year} onChange={(v) => setF3((p) => ({ ...p, year: v }))} options={years.map((y) => ({ value: y.id, label: y.name }))} />
        <TrimesterToggle value={f3.trimester} onChange={(v) => setF3((p) => ({ ...p, trimester: v }))} t={t} />
      </ExportCard>

      {/* Class list PDF */}
      <ExportCard
        icon={<PdfIcon />}
        title={t.exportClassListTitle}
        desc={t.exportClassListDesc}
        loading={loading.c}
        btnLabel={t.exportPdf}
        btnClass="bg-red-500 hover:bg-red-600"
        disabled={!f4.cls}
        onExport={() => doExport("c", () => exportClassListPDF(f4.cls))}
      >
        <Sel label={t.level} value={f4.level} onChange={(v) => { setF4((p) => ({ ...p, level: v, cls: "" })); loadClasses(v, setClasses4); }} options={levels.map((l) => ({ value: l.id, label: l.name }))} placeholder={t.allLevels} />
        <Sel label={t.classLabel} value={f4.cls} onChange={(v) => setF4((p) => ({ ...p, cls: v }))} options={classes4.map((c) => ({ value: c.id, label: c.name }))} placeholder={t.selectClass} disabled={!f4.level} />
      </ExportCard>
    </div>
  );
}

/* ═══════════════════════════════════════
   TAB 2 — Import
   ═══════════════════════════════════════ */
function ImportTab() {
  const { t } = useLang();
  const toast = useToast();
  const [file, setFile] = useState(null);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [importing, setImporting] = useState(false);
  const [templateLoading, setTemplateLoading] = useState(false);

  const handleDownloadTemplate = async () => {
    setTemplateLoading(true);
    try {
      await downloadImportTemplate();
      toast.success(t.downloadSuccess);
    } catch {
      toast.error(t.downloadError);
    } finally {
      setTemplateLoading(false);
    }
  };

  const handlePreview = async () => {
    if (!file) return;
    setLoading(true);
    setResult(null);
    try {
      const data = await importStudentsExcel(file, true);
      setResult(data);
    } catch {
      toast.error(t.importError);
    } finally {
      setLoading(false);
    }
  };

  const handleImport = async () => {
    if (!file) return;
    setImporting(true);
    try {
      const data = await importStudentsExcel(file, false);
      setResult(null);
      setFile(null);
      toast.success(t.importSuccess.replace("{x}", data.created));
    } catch {
      toast.error(t.importError);
    } finally {
      setImporting(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Step 1 — Template */}
      <div className="rounded-xl border border-gray-100 bg-white p-6 shadow-sm">
        <h3 className="mb-2 text-sm font-bold text-gray-700">{t.importTitle}</h3>
        <div className="mb-4 rounded-lg border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-700">
          {t.importStep1}
        </div>
        <button
          onClick={handleDownloadTemplate}
          disabled={templateLoading}
          className="rounded-lg bg-[#1B8F5A] px-5 py-2 text-sm font-medium text-white transition hover:bg-[#0F5C3A] disabled:opacity-50"
        >
          {templateLoading ? <Spinner /> : t.downloadTemplate}
        </button>
      </div>

      {/* Step 2 — Upload */}
      <div className="rounded-xl border border-gray-100 bg-white p-6 shadow-sm">
        <label
          className="flex cursor-pointer flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed border-gray-300 p-10 transition hover:border-[#1B8F5A] hover:bg-gray-50"
        >
          <UploadIcon />
          <p className="text-sm text-gray-500">{t.importStep2}</p>
          <p className="text-xs text-gray-400">{t.acceptedFiles}</p>
          <input
            type="file"
            accept=".xlsx,.xls"
            className="hidden"
            onChange={(e) => {
              setFile(e.target.files[0] || null);
              setResult(null);
            }}
          />
        </label>
        {file && (
          <div className="mt-3 flex items-center justify-between rounded-lg bg-gray-50 px-4 py-2">
            <span className="text-sm font-medium text-gray-700">{file.name}</span>
            <button
              onClick={handlePreview}
              disabled={loading}
              className="rounded-lg bg-[#1B8F5A] px-4 py-1.5 text-xs font-medium text-white transition hover:bg-[#0F5C3A]"
            >
              {loading ? <Spinner /> : t.preview}
            </button>
          </div>
        )}
      </div>

      {/* Step 3 — Preview / Errors */}
      {result && (
        <div className="rounded-xl border border-gray-100 bg-white p-6 shadow-sm">
          {result.errors?.length > 0 ? (
            <>
              <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                {t.errorsFound.replace("{x}", result.errors.length)}
              </div>
              <div className="mb-4 max-h-48 space-y-1 overflow-y-auto text-sm">
                {result.errors.map((e, i) => (
                  <div key={i} className="rounded bg-red-50 px-3 py-1.5 text-red-600">
                    {t.row} {e.row}: {e.field} — {e.message}
                  </div>
                ))}
              </div>
              <button
                onClick={() => { setResult(null); setFile(null); }}
                className="rounded-lg border border-gray-300 bg-white px-5 py-2 text-sm font-medium text-gray-700 transition hover:bg-gray-50"
              >
                {t.fixAndReupload}
              </button>
            </>
          ) : (
            <>
              <div className="mb-4 rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700">
                {t.validRecords.replace("{x}", result.valid_count)}
              </div>
              {result.preview?.length > 0 && (
                <div className="mb-4 overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="bg-gray-50 text-gray-500">
                      <tr>
                        <th className="px-3 py-2 text-start font-medium">{t.registrationNumber}</th>
                        <th className="px-3 py-2 text-start font-medium">{t.fullName}</th>
                        <th className="px-3 py-2 text-start font-medium">{t.dateOfBirth}</th>
                        <th className="px-3 py-2 text-start font-medium">{t.level}</th>
                        <th className="px-3 py-2 text-start font-medium">{t.classLabel}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {result.preview.map((r, i) => (
                        <tr key={i} className="border-t border-gray-100">
                          <td className="px-3 py-2">{r.registration_number}</td>
                          <td className="px-3 py-2 font-medium">{r.full_name}</td>
                          <td className="px-3 py-2">{r.date_of_birth}</td>
                          <td className="px-3 py-2">{r.level}</td>
                          <td className="px-3 py-2">{r.class}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
              <button
                onClick={handleImport}
                disabled={importing}
                className="rounded-lg bg-[#1B8F5A] px-6 py-2.5 text-sm font-medium text-white transition hover:bg-[#0F5C3A] disabled:opacity-50"
              >
                {importing ? <Spinner /> : t.importNow}
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
}

/* ═══════════════════════════════════════
   TAB 3 — Bulletins
   ═══════════════════════════════════════ */
function BulletinsTab() {
  const { t } = useLang();
  const toast = useToast();

  const [levels, setLevels] = useState([]);
  const [classes, setClasses] = useState([]);
  const [students, setStudents] = useState([]);
  const [years, setYears] = useState([]);

  const [levelId, setLevelId] = useState("");
  const [classId, setClassId] = useState("");
  const [studentId, setStudentId] = useState("");
  const [yearId, setYearId] = useState("");
  const [trimester, setTrimester] = useState(1);

  const [bulkLevelId, setBulkLevelId] = useState("");
  const [bulkClassId, setBulkClassId] = useState("");
  const [bulkClasses, setBulkClasses] = useState([]);
  const [bulkYearId, setBulkYearId] = useState("");
  const [bulkTrimester, setBulkTrimester] = useState(1);

  const [dlLoading, setDlLoading] = useState(false);
  const [bulkLoading, setBulkLoading] = useState(false);

  useEffect(() => {
    getLevels().then(setLevels).catch(() => {});
    getAcademicYears().then((d) => {
      const list = Array.isArray(d) ? d : d.results ?? [];
      setYears(list);
      getCurrentYear()
        .then((c) => { setYearId(String(c.id)); setBulkYearId(String(c.id)); })
        .catch(() => {
          if (list.length) { setYearId(String(list[0].id)); setBulkYearId(String(list[0].id)); }
        });
    });
  }, []);

  useEffect(() => {
    if (levelId) {
      getClasses(levelId).then(setClasses).catch(() => {});
      setClassId(""); setStudentId("");
    } else { setClasses([]); setClassId(""); setStudentId(""); }
  }, [levelId]);

  useEffect(() => {
    if (classId) {
      getStudents({ class: classId, active: "true" }).then((d) => {
        const list = Array.isArray(d) ? d : d.results ?? [];
        setStudents(list);
      }).catch(() => {});
      setStudentId("");
    } else { setStudents([]); setStudentId(""); }
  }, [classId]);

  useEffect(() => {
    if (bulkLevelId) {
      getClasses(bulkLevelId).then(setBulkClasses).catch(() => {});
      setBulkClassId("");
    } else { setBulkClasses([]); setBulkClassId(""); }
  }, [bulkLevelId]);

  const handleDownloadSingle = async () => {
    if (!studentId || !yearId) return;
    setDlLoading(true);
    try {
      await exportBulletinPDF(studentId, yearId, trimester);
      toast.success(t.downloadSuccess);
    } catch {
      toast.error(t.downloadError);
    } finally {
      setDlLoading(false);
    }
  };

  const handleDownloadBulk = async () => {
    if (!bulkClassId || !bulkYearId) return;
    setBulkLoading(true);
    try {
      await exportClassBulletinsPDF(bulkClassId, bulkYearId, bulkTrimester);
      toast.success(t.downloadSuccess);
    } catch {
      toast.error(t.downloadError);
    } finally {
      setBulkLoading(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Individual bulletin */}
      <div className="rounded-xl border border-gray-100 bg-white p-6 shadow-sm">
        <h3 className="mb-4 text-sm font-bold text-gray-700">{t.bulletinTitle}</h3>
        <div className="flex flex-wrap items-end gap-3">
          <Sel label={t.level} value={levelId} onChange={setLevelId} options={levels.map((l) => ({ value: l.id, label: l.name }))} placeholder={t.allLevels} />
          <Sel label={t.classLabel} value={classId} onChange={setClassId} options={classes.map((c) => ({ value: c.id, label: c.name }))} placeholder={t.selectClass} disabled={!levelId} />
          <Sel label={t.selectStudent} value={studentId} onChange={setStudentId} options={students.map((s) => ({ value: s.id, label: s.full_name }))} placeholder="..." disabled={!classId} />
          <Sel label={t.academicYear} value={yearId} onChange={setYearId} options={years.map((y) => ({ value: y.id, label: y.name }))} />
          <TrimesterToggle value={trimester} onChange={setTrimester} t={t} />
          <button
            onClick={handleDownloadSingle}
            disabled={!studentId || dlLoading}
            className="rounded-lg bg-red-500 px-5 py-2 text-sm font-medium text-white transition hover:bg-red-600 disabled:opacity-50"
          >
            {dlLoading ? <Spinner /> : t.downloadPdf}
          </button>
        </div>
      </div>

      {/* Bulk bulletins */}
      <div className="rounded-xl border border-gray-100 bg-white p-6 shadow-sm">
        <h3 className="mb-1 text-sm font-bold text-gray-700">{t.bulkBulletinsTitle}</h3>
        <p className="mb-4 text-xs text-gray-400">{t.bulkBulletinsDesc}</p>
        <div className="flex flex-wrap items-end gap-3">
          <Sel label={t.level} value={bulkLevelId} onChange={setBulkLevelId} options={levels.map((l) => ({ value: l.id, label: l.name }))} placeholder={t.allLevels} />
          <Sel label={t.classLabel} value={bulkClassId} onChange={setBulkClassId} options={bulkClasses.map((c) => ({ value: c.id, label: c.name }))} placeholder={t.selectClass} disabled={!bulkLevelId} />
          <Sel label={t.academicYear} value={bulkYearId} onChange={setBulkYearId} options={years.map((y) => ({ value: y.id, label: y.name }))} />
          <TrimesterToggle value={bulkTrimester} onChange={setBulkTrimester} t={t} />
          <button
            onClick={handleDownloadBulk}
            disabled={!bulkClassId || bulkLoading}
            className="rounded-lg bg-red-500 px-5 py-2 text-sm font-medium text-white transition hover:bg-red-600 disabled:opacity-50"
          >
            {bulkLoading ? <Spinner /> : t.downloadClassBulletins}
          </button>
        </div>
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════
   Shared components
   ═══════════════════════════════════════ */
function ExportCard({ icon, title, desc, loading, btnLabel, btnClass, disabled, onExport, children }) {
  return (
    <div className="rounded-xl border border-gray-100 bg-white p-6 shadow-sm">
      <div className="mb-4 flex items-start gap-3">
        <div className="shrink-0">{icon}</div>
        <div>
          <h3 className="text-sm font-bold text-gray-700">{title}</h3>
          <p className="text-xs text-gray-400">{desc}</p>
        </div>
      </div>
      <div className="mb-4 flex flex-wrap items-end gap-3">{children}</div>
      <button
        onClick={onExport}
        disabled={disabled || loading}
        className={`rounded-lg px-5 py-2 text-sm font-medium text-white transition disabled:opacity-50 ${btnClass}`}
      >
        {loading ? <Spinner /> : btnLabel}
      </button>
    </div>
  );
}

function Sel({ label, value, onChange, options, placeholder, disabled }) {
  return (
    <Field label={label}>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="input-base w-44"
        disabled={disabled}
      >
        {placeholder && <option value="">{placeholder}</option>}
        {options.map((o) => (
          <option key={o.value} value={o.value}>{o.label}</option>
        ))}
      </select>
    </Field>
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

function StatusToggle({ value, onChange, t }) {
  const opts = [
    { key: "", label: t.all },
    { key: "true", label: t.active },
    { key: "false", label: t.inactive },
  ];
  return (
    <Field label={t.thStatus}>
      <div className="inline-flex gap-0.5 rounded-lg bg-gray-100 p-0.5">
        {opts.map((o) => (
          <button key={o.key} type="button" onClick={() => onChange(o.key)}
            className={`rounded-md px-2.5 py-1.5 text-xs font-medium transition ${
              value === o.key ? "bg-[#1B8F5A] text-white" : "text-gray-500 hover:text-gray-700"
            }`}
          >{o.label}</button>
        ))}
      </div>
    </Field>
  );
}

function TrimesterToggle({ value, onChange, t }) {
  return (
    <Field label={t.trimester}>
      <div className="inline-flex gap-0.5 rounded-lg bg-gray-100 p-0.5">
        {[1, 2, 3].map((n) => (
          <button key={n} type="button" onClick={() => onChange(n)}
            className={`rounded-md px-3 py-1.5 text-xs font-medium transition ${
              value === n ? "bg-[#1B8F5A] text-white" : "text-gray-500 hover:text-gray-700"
            }`}
          >{t[`trimester${n}`]}</button>
        ))}
      </div>
    </Field>
  );
}

function Spinner() {
  return (
    <svg className="inline h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none">
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.4 0 0 5.4 0 12h4z" />
    </svg>
  );
}

function todayMonth() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

function ExcelIcon() {
  return (
    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-green-100">
      <svg className="h-5 w-5 text-[#1B8F5A]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z" />
        <polyline points="14 2 14 8 20 8" />
        <line x1="16" y1="13" x2="8" y2="13" /><line x1="16" y1="17" x2="8" y2="17" /><line x1="10" y1="9" x2="8" y2="9" />
      </svg>
    </div>
  );
}

function PdfIcon() {
  return (
    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-red-100">
      <svg className="h-5 w-5 text-red-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z" />
        <polyline points="14 2 14 8 20 8" />
        <line x1="16" y1="13" x2="8" y2="13" /><line x1="16" y1="17" x2="8" y2="17" /><line x1="10" y1="9" x2="8" y2="9" />
      </svg>
    </div>
  );
}

function UploadIcon() {
  return (
    <svg className="h-10 w-10 text-gray-300" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4" />
      <polyline points="17 8 12 3 7 8" />
      <line x1="12" y1="3" x2="12" y2="15" />
    </svg>
  );
}

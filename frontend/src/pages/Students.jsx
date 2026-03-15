import { useState, useEffect, useCallback, useRef } from "react";
import {
  getStudents,
  getStudent,
  createStudent,
  updateStudent,
  deleteStudent,
  getLevels,
  getClasses,
} from "../api/students";
import Button from "../components/ui/Button";
import Input from "../components/ui/Input";
import Select from "../components/ui/Select";
import Modal from "../components/ui/Modal";
import Badge from "../components/ui/Badge";
import PhotoUpload from "../components/ui/PhotoUpload";
import { useToast } from "../components/ui/Toast";
import { useLang } from "../contexts/LanguageContext";
import { useAuth } from "../contexts/AuthContext";

const emptyForm = {
  registration_number: "",
  full_name: "",
  date_of_birth: "",
  place_of_birth: "",
  document_number: "",
  level: "",
  school_class: "",
  photo: null,
  health_status: "",
  observations: "",
  parent: { father_name: "", mother_name: "", phone: "", address: "" },
};

export default function Students() {
  const toast = useToast();
  const { t } = useLang();
  const { canEdit } = useAuth();
  const editable = canEdit("students");

  const [students, setStudents] = useState([]);
  const [levels, setLevels] = useState([]);
  const [classes, setClasses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [totalCount, setTotalCount] = useState(0);

  const [search, setSearch] = useState("");
  const [filterLevel, setFilterLevel] = useState("");
  const [filterClass, setFilterClass] = useState("");
  const [filterActive, setFilterActive] = useState("");
  const debounceRef = useRef(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [formClasses, setFormClasses] = useState([]);
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const fetchStudents = useCallback(async () => {
    setLoading(true);
    try {
      const params = {};
      if (search) params.search = search;
      if (filterLevel) params.level = filterLevel;
      if (filterClass) params.class = filterClass;
      if (filterActive !== "") params.active = filterActive;
      const data = await getStudents(params);
      const list = Array.isArray(data) ? data : data.results ?? [];
      setStudents(list);
      setTotalCount(list.length);
    } catch {
      toast(t.loadError, "error");
    } finally {
      setLoading(false);
    }
  }, [search, filterLevel, filterClass, filterActive, toast, t.loadError]);

  useEffect(() => { getLevels().then(setLevels).catch(() => {}); }, []);

  useEffect(() => {
    if (filterLevel) {
      getClasses(filterLevel).then(setClasses).catch(() => {});
    } else {
      setClasses([]);
      setFilterClass("");
    }
  }, [filterLevel]);

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(fetchStudents, 400);
    return () => clearTimeout(debounceRef.current);
  }, [fetchStudents]);

  const resetFilters = () => {
    setSearch("");
    setFilterLevel("");
    setFilterClass("");
    setFilterActive("");
  };

  const setField = (name, value) => setForm((p) => ({ ...p, [name]: value }));
  const setParentField = (name, value) =>
    setForm((p) => ({ ...p, parent: { ...p.parent, [name]: value } }));

  const openAdd = () => {
    setEditing(null);
    setForm(emptyForm);
    setFormClasses([]);
    setModalOpen(true);
  };

  const openEdit = async (id) => {
    try {
      const s = await getStudent(id);
      const cls = s.level ? await getClasses(s.level) : [];
      setFormClasses(cls);
      setEditing(s.id);
      setForm({
        registration_number: s.registration_number ?? "",
        full_name: s.full_name ?? "",
        date_of_birth: s.date_of_birth ?? "",
        place_of_birth: s.place_of_birth ?? "",
        document_number: s.document_number ?? "",
        level: s.level ?? "",
        school_class: s.school_class ?? "",
        photo: s.photo ?? null,
        health_status: s.health_status ?? "",
        observations: s.observations ?? "",
        parent: {
          father_name: s.parent?.father_name ?? "",
          mother_name: s.parent?.mother_name ?? "",
          phone: s.parent?.phone ?? "",
          address: s.parent?.address ?? "",
        },
      });
      setModalOpen(true);
    } catch {
      toast(t.loadStudentError, "error");
    }
  };

  const handleFormLevelChange = async (levelId) => {
    setField("level", levelId);
    setField("school_class", "");
    if (levelId) {
      const cls = await getClasses(levelId);
      setFormClasses(cls);
    } else {
      setFormClasses([]);
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = { ...form };
      if (typeof payload.photo === "string") delete payload.photo;
      if (editing) await updateStudent(editing, payload);
      else await createStudent(payload);
      toast(t.saveSuccess);
      setModalOpen(false);
      fetchStudents();
    } catch {
      toast(t.saveError, "error");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteStudent(deleteTarget);
      toast(t.deleteSuccess);
      setDeleteTarget(null);
      fetchStudents();
    } catch {
      toast(t.deleteError, "error");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Top bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <h2 className="text-xl font-bold text-gray-800">{t.studentManagement}</h2>
          <span className="rounded-full bg-[#1B8F5A]/10 px-3 py-1 text-xs font-medium text-[#1B8F5A]">
            {t.totalStudents} {totalCount} {t.studentUnit}
          </span>
          {!editable && (
            <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-medium text-amber-700">
              {t.readOnly}
            </span>
          )}
        </div>
        {editable && <Button onClick={openAdd} size="md">{t.addStudent}</Button>}
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-end gap-3 rounded-xl border border-gray-100 bg-white p-4 shadow-sm">
        <div className="min-w-[220px] flex-1">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t.searchPlaceholder}
            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-[#1B8F5A] focus:outline-none focus:ring-2 focus:ring-[#1B8F5A]/20"
          />
        </div>
        <select value={filterLevel} onChange={(e) => setFilterLevel(e.target.value)} className="rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-[#1B8F5A] focus:outline-none focus:ring-2 focus:ring-[#1B8F5A]/20">
          <option value="">{t.allLevels}</option>
          {levels.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
        </select>
        <select value={filterClass} onChange={(e) => setFilterClass(e.target.value)} disabled={!filterLevel} className="rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-[#1B8F5A] focus:outline-none focus:ring-2 focus:ring-[#1B8F5A]/20">
          <option value="">{t.allClasses}</option>
          {classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <div className="flex overflow-hidden rounded-lg border border-gray-300">
          {[
            { val: "", label: t.all },
            { val: "true", label: t.active },
            { val: "false", label: t.inactive },
          ].map((opt) => (
            <button key={opt.val} onClick={() => setFilterActive(opt.val)} className={`px-3 py-2 text-sm transition ${filterActive === opt.val ? "bg-[#1B8F5A] text-white" : "bg-white text-gray-600 hover:bg-gray-50"}`}>
              {opt.label}
            </button>
          ))}
        </div>
        <Button variant="secondary" size="md" onClick={resetFilters}>{t.resetFilters}</Button>
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-xl border border-gray-100 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-100 bg-gray-50 text-xs font-medium text-gray-500" style={{ textAlign: "start" }}>
                <th className="px-4 py-3">{t.thPhoto}</th>
                <th className="px-4 py-3">{t.thFullName}</th>
                <th className="px-4 py-3">{t.thRegNumber}</th>
                <th className="px-4 py-3">{t.thLevel}</th>
                <th className="px-4 py-3">{t.thClass}</th>
                <th className="px-4 py-3">{t.thParent}</th>
                <th className="px-4 py-3">{t.thPhone}</th>
                <th className="px-4 py-3">{t.thStatus}</th>
                {editable && <th className="px-4 py-3">{t.thActions}</th>}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                Array.from({ length: 3 }).map((_, i) => (
                  <tr key={i} className="border-b border-gray-50">
                    {Array.from({ length: editable ? 9 : 8 }).map((_, j) => (
                      <td key={j} className="px-4 py-3"><div className="h-4 animate-pulse rounded bg-gray-200" /></td>
                    ))}
                  </tr>
                ))
              ) : students.length === 0 ? (
                <tr>
                  <td colSpan={editable ? 9 : 8} className="py-16 text-center text-gray-400">
                    <div className="flex flex-col items-center gap-2">
                      <svg className="h-12 w-12 text-gray-300" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1"><path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2" /><circle cx="9" cy="7" r="4" /><line x1="17" y1="11" x2="23" y2="11" /></svg>
                      <span>{search ? t.noSearchResults.replace("{q}", search) : t.noStudents}</span>
                    </div>
                  </td>
                </tr>
              ) : (
                students.map((s) => (
                  <tr key={s.id} className="border-b border-gray-50 transition hover:bg-gray-50">
                    <td className="px-4 py-3">
                      {s.photo ? (
                        <img src={s.photo} alt="" className="h-10 w-10 rounded-full object-cover" />
                      ) : (
                        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gray-100 text-xs font-bold text-gray-400">{s.full_name?.charAt(0)}</div>
                      )}
                    </td>
                    <td className="px-4 py-3 font-medium text-gray-800">{s.full_name}</td>
                    <td className="px-4 py-3 text-gray-500">{s.registration_number}</td>
                    <td className="px-4 py-3 text-gray-500">{s.level_name}</td>
                    <td className="px-4 py-3 text-gray-500">{s.class_name}</td>
                    <td className="px-4 py-3 text-gray-500">{s.parent_name ?? "—"}</td>
                    <td className="px-4 py-3 text-gray-500" dir="ltr">{s.parent_phone ?? "—"}</td>
                    <td className="px-4 py-3"><Badge variant={s.is_active ? "active" : "inactive"} /></td>
                    {editable && (
                      <td className="px-4 py-3">
                        <div className="flex gap-1">
                          <button onClick={() => openEdit(s.id)} className="rounded p-1.5 text-gray-400 transition hover:bg-blue-50 hover:text-blue-600" title={t.edit}>
                            <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7" /><path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z" /></svg>
                          </button>
                          <button onClick={() => setDeleteTarget(s.id)} className="rounded p-1.5 text-gray-400 transition hover:bg-red-50 hover:text-red-500" title={t.delete}>
                            <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="3 6 5 6 21 6" /><path d="M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6" /><path d="M10 11v6" /><path d="M14 11v6" /><path d="M9 6V4a1 1 0 011-1h4a1 1 0 011 1v2" /></svg>
                          </button>
                        </div>
                      </td>
                    )}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        {!loading && students.length > 0 && (
          <div className="border-t border-gray-100 px-4 py-2 text-xs text-gray-400">
            {t.showingStudents.replace("{count}", students.length).replace("{total}", totalCount)}
          </div>
        )}
      </div>

      {/* Add/Edit Modal */}
      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title={editing ? t.editStudentTitle : t.addStudentTitle} size="xl">
        <form onSubmit={handleSave} className="space-y-6">
          <section>
            <h3 className="mb-3 border-b border-gray-100 pb-2 text-sm font-semibold text-[#1B8F5A]">{t.personalInfo}</h3>
            <div className="mb-4 flex justify-center">
              <PhotoUpload value={form.photo} onChange={(e) => setField("photo", e.target.value)} />
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Input label={t.registrationNumber} name="registration_number" value={form.registration_number} onChange={(e) => setField("registration_number", e.target.value)} required />
              <Input label={t.fullName} name="full_name" value={form.full_name} onChange={(e) => setField("full_name", e.target.value)} required />
              <Input label={t.dateOfBirth} name="date_of_birth" type="date" value={form.date_of_birth} onChange={(e) => setField("date_of_birth", e.target.value)} required />
              <Input label={t.placeOfBirth} name="place_of_birth" value={form.place_of_birth} onChange={(e) => setField("place_of_birth", e.target.value)} required />
              <Input label={t.documentNumber} name="document_number" value={form.document_number} onChange={(e) => setField("document_number", e.target.value)} required />
            </div>
          </section>

          <section>
            <h3 className="mb-3 border-b border-gray-100 pb-2 text-sm font-semibold text-[#1B8F5A]">{t.academicInfo}</h3>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Select label={t.level} name="level" value={form.level} onChange={(e) => handleFormLevelChange(e.target.value)} required options={[{ value: "", label: t.selectLevel }, ...levels.map((l) => ({ value: l.id, label: l.name }))]} />
              <Select label={t.classLabel} name="school_class" value={form.school_class} onChange={(e) => setField("school_class", e.target.value)} required options={[{ value: "", label: t.selectClass }, ...formClasses.map((c) => ({ value: c.id, label: c.name }))]} />
            </div>
          </section>

          <section>
            <h3 className="mb-3 border-b border-gray-100 pb-2 text-sm font-semibold text-[#1B8F5A]">{t.parentInfo}</h3>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Input label={t.fatherName} name="father_name" value={form.parent.father_name} onChange={(e) => setParentField("father_name", e.target.value)} required />
              <Input label={t.motherName} name="mother_name" value={form.parent.mother_name} onChange={(e) => setParentField("mother_name", e.target.value)} />
              <Input label={t.phone} name="phone" value={form.parent.phone} onChange={(e) => setParentField("phone", e.target.value)} required />
              <Input label={t.fullAddress} name="address" type="textarea" value={form.parent.address} onChange={(e) => setParentField("address", e.target.value)} />
            </div>
          </section>

          <section>
            <h3 className="mb-3 border-b border-gray-100 pb-2 text-sm font-semibold text-[#1B8F5A]">{t.notesSection}</h3>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Input label={t.healthStatus} name="health_status" type="textarea" value={form.health_status} onChange={(e) => setField("health_status", e.target.value)} />
              <Input label={t.observations} name="observations" type="textarea" value={form.observations} onChange={(e) => setField("observations", e.target.value)} />
            </div>
          </section>

          <div className="flex items-center justify-end gap-3 border-t border-gray-100 pt-4">
            <Button variant="secondary" onClick={() => setModalOpen(false)}>{t.cancel}</Button>
            <Button type="submit" loading={saving}>{t.save}</Button>
          </div>
        </form>
      </Modal>

      {/* Delete confirmation */}
      <Modal isOpen={!!deleteTarget} onClose={() => setDeleteTarget(null)} title={t.confirmDelete} size="md">
        <div className="text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-red-100 text-2xl">🗑️</div>
          <p className="mb-1 font-medium text-gray-800">{t.confirmDeleteMsg}</p>
          <p className="mb-6 text-sm text-gray-400">{t.softDeleteWarning}</p>
          <div className="flex justify-center gap-3">
            <Button variant="secondary" onClick={() => setDeleteTarget(null)}>{t.cancel}</Button>
            <Button variant="danger" loading={deleting} onClick={handleDelete}>{t.yesDelete}</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

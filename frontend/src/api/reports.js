import api from "./axios";

function downloadBlob(response, filename) {
  const href = URL.createObjectURL(response.data);
  const a = document.createElement("a");
  a.href = href;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(href);
}

export const exportStudentsExcel = async (filters = {}) => {
  const r = await api.get("/reports/export/students/excel/", {
    params: filters,
    responseType: "blob",
  });
  downloadBlob(r, "students_export.xlsx");
};

export const exportAbsencesExcel = async (classId, month) => {
  const r = await api.get("/reports/export/absences/excel/", {
    params: { class: classId, month },
    responseType: "blob",
  });
  downloadBlob(r, `absences_${month}.xlsx`);
};

export const exportGradesExcel = async (classId, yearId, trimester) => {
  const r = await api.get("/reports/export/grades/excel/", {
    params: { class: classId, year: yearId, trimester },
    responseType: "blob",
  });
  downloadBlob(r, `grades_T${trimester}.xlsx`);
};

export const exportBulletinPDF = async (studentId, yearId, trimester) => {
  const r = await api.get("/reports/export/bulletin/pdf/", {
    params: { student: studentId, year: yearId, trimester },
    responseType: "blob",
  });
  downloadBlob(r, `bulletin_${studentId}_T${trimester}.pdf`);
};

export const exportClassBulletinsPDF = async (classId, yearId, trimester) => {
  const r = await api.get("/reports/export/class-bulletins/pdf/", {
    params: { class: classId, year: yearId, trimester },
    responseType: "blob",
  });
  downloadBlob(r, `bulletins_class_${classId}_T${trimester}.pdf`);
};

export const exportClassListPDF = async (classId) => {
  const r = await api.get("/reports/export/class-list/pdf/", {
    params: { class: classId },
    responseType: "blob",
  });
  downloadBlob(r, `class_list_${classId}.pdf`);
};

export const importStudentsExcel = async (file, preview = false) => {
  const fd = new FormData();
  fd.append("file", file);
  const url = preview
    ? "/reports/import/students/excel/?preview=true"
    : "/reports/import/students/excel/";
  const r = await api.post(url, fd, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return r.data;
};

export const downloadImportTemplate = async () => {
  const r = await api.get("/reports/import/template/", {
    responseType: "blob",
  });
  downloadBlob(r, "student_import_template.xlsx");
};

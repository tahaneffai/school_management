import api from "./axios";

export const getSubjects = (levelId) =>
  api.get("/subjects/", { params: levelId ? { level: levelId } : {} }).then((r) => r.data);

export const getAcademicYears = () =>
  api.get("/academic-years/").then((r) => r.data);

export const getCurrentYear = () =>
  api.get("/academic-years/current/").then((r) => r.data);

export const getClassGrades = (classId, yearId, trimester) =>
  api
    .get("/grades/class/", {
      params: { class_id: classId, year: yearId, trimester },
    })
    .then((r) => r.data);

export const bulkSaveGrades = (data) =>
  api.post("/grades/bulk/", data).then((r) => r.data);

export const getStudentBulletin = (studentId, yearId, trimester) =>
  api
    .get(`/grades/bulletin/${studentId}/`, {
      params: { year: yearId, trimester },
    })
    .then((r) => r.data);

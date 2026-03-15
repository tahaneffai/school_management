import { useNavigate } from "react-router-dom";
import { useLang } from "../contexts/LanguageContext";

export default function Unauthorized() {
  const navigate = useNavigate();
  const { t } = useLang();

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-gray-50 px-4 text-center">
      <div className="rounded-2xl bg-white p-10 shadow-lg">
        <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-full bg-red-100 text-3xl">
          🚫
        </div>
        <h1 className="mb-3 text-2xl font-bold text-gray-800">{t.unauthorized}</h1>
        <p className="mb-8 text-gray-500">{t.unauthorizedMsg}</p>
        <button
          onClick={() => navigate("/dashboard")}
          className="rounded-xl bg-[#1B8F5A] px-8 py-3 font-semibold text-white transition hover:bg-[#167A4D]"
        >
          {t.backToDashboard}
        </button>
      </div>
    </div>
  );
}

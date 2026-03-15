import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import { useLang } from "../contexts/LanguageContext";

export default function Login() {
  const { login } = useAuth();
  const { t, lang, toggleLang, isRTL } = useLang();
  const navigate = useNavigate();

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const [failCount, setFailCount] = useState(0);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setPending(true);
    try {
      await login(username, password);
      navigate("/dashboard", { replace: true });
    } catch {
      setFailCount((c) => c + 1);
      setError(t.loginError);
    } finally {
      setPending(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-[#1B8F5A] to-[#0F5C3A] px-4" dir={isRTL ? "rtl" : "ltr"}>
      {/* Language toggle top-right */}
      <div className="fixed top-4 right-4 z-50 flex overflow-hidden rounded-full border border-white/30 backdrop-blur-sm">
        <button
          onClick={() => lang !== "ar" && toggleLang()}
          className={`px-3 py-1.5 text-xs font-medium transition ${
            lang === "ar" ? "bg-white text-[#1B8F5A]" : "text-white/80 hover:bg-white/10"
          }`}
        >
          AR
        </button>
        <button
          onClick={() => lang !== "fr" && toggleLang()}
          className={`px-3 py-1.5 text-xs font-medium transition ${
            lang === "fr" ? "bg-white text-[#1B8F5A]" : "text-white/80 hover:bg-white/10"
          }`}
        >
          FR
        </button>
      </div>

      <div className="w-full max-w-md overflow-hidden rounded-3xl bg-white shadow-2xl">
        <div className="bg-gradient-to-br from-[#1B8F5A] to-[#0F5C3A] px-6 pb-8 pt-10 text-center text-white">
          <div className="mx-auto mb-4 flex h-20 w-20 items-center justify-center rounded-full bg-white/20 text-2xl font-bold backdrop-blur-sm">
            ع ب خ
          </div>
          <h1 className="text-lg font-bold leading-relaxed">{t.schoolNameLine1}</h1>
          <p className="mt-1 text-sm text-green-200">{t.schoolSubtitle}</p>
          <p className="mt-0.5 text-xs text-green-300">{t.schoolCity}</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5 px-8 pb-8 pt-8">
          {error && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-center text-sm text-red-600">
              {error}
            </div>
          )}

          {failCount >= 3 && (
            <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-center text-sm text-amber-700">
              {t.forgotPassword}
            </div>
          )}

          <div>
            <label htmlFor="username" className="mb-1.5 block text-sm font-medium text-gray-700">
              {t.username}
            </label>
            <input
              id="username"
              type="text"
              required
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="w-full rounded-xl border border-gray-300 px-4 py-3 text-gray-800 outline-none transition focus:border-[#1B8F5A] focus:ring-2 focus:ring-[#1B8F5A]/20"
              placeholder={t.usernamePlaceholder}
            />
          </div>

          <div>
            <label htmlFor="password" className="mb-1.5 block text-sm font-medium text-gray-700">
              {t.password}
            </label>
            <div className="relative">
              <input
                id="password"
                type={showPassword ? "text" : "password"}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-xl border border-gray-300 px-4 py-3 text-gray-800 outline-none transition focus:border-[#1B8F5A] focus:ring-2 focus:ring-[#1B8F5A]/20"
                placeholder={t.passwordPlaceholder}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className={`absolute top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 ${isRTL ? "left-3" : "right-3"}`}
                tabIndex={-1}
              >
                {showPassword ? (
                  <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" /><path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" /><line x1="1" y1="1" x2="23" y2="23" /></svg>
                ) : (
                  <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" /><circle cx="12" cy="12" r="3" /></svg>
                )}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={pending}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#1B8F5A] py-3 text-lg font-semibold text-white transition hover:bg-[#167A4D] disabled:opacity-60"
          >
            {pending ? (
              <>
                <svg className="h-5 w-5 animate-spin" viewBox="0 0 24 24" fill="none"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" /><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" /></svg>
                {t.loggingIn}
              </>
            ) : (
              t.login
            )}
          </button>

          <p className="text-center text-xs text-gray-400">{t.schoolYear}</p>
        </form>
      </div>
    </div>
  );
}

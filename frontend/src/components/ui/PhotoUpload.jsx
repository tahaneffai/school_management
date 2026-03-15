import { useRef, useState } from "react";
import { useLang } from "../../contexts/LanguageContext";

export default function PhotoUpload({ value, onChange, name = "photo" }) {
  const { t } = useLang();
  const inputRef = useRef();
  const [preview, setPreview] = useState(null);

  const handleChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPreview(URL.createObjectURL(file));
    onChange({ target: { name, value: file } });
  };

  const src = preview || (typeof value === "string" && value ? value : null);

  return (
    <div className="flex flex-col items-center gap-2">
      <button
        type="button"
        onClick={() => inputRef.current.click()}
        className="group relative h-24 w-24 overflow-hidden rounded-full border-2 border-dashed border-gray-300 hover:border-[#1B8F5A] transition"
      >
        {src ? (
          <img src={src} alt="photo" className="h-full w-full object-cover" />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-gray-50 text-gray-400 group-hover:text-[#1B8F5A]">
            <svg className="h-8 w-8" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
              <path d="M12 16V8m0 0-3 3m3-3 3 3" strokeLinecap="round" strokeLinejoin="round" />
              <circle cx="12" cy="12" r="10" />
            </svg>
          </div>
        )}
      </button>
      <span className="text-xs text-gray-400">{t.uploadPhoto}</span>
      <input ref={inputRef} type="file" accept="image/*" className="hidden" onChange={handleChange} />
    </div>
  );
}

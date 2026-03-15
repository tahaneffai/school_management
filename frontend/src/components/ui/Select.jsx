export default function Select({
  label,
  name,
  value,
  onChange,
  options = [],
  error,
  required = false,
  className = "",
}) {
  return (
    <div className={className}>
      {label && (
        <label htmlFor={name} className="mb-1 block text-sm font-medium text-gray-700">
          {label}
          {required && <span className="mr-1 text-red-400">*</span>}
        </label>
      )}
      <select
        id={name}
        name={name}
        value={value}
        onChange={onChange}
        required={required}
        className={`w-full rounded-lg border px-3 py-2 text-gray-800 focus:outline-none focus:ring-2 focus:ring-[#1B8F5A]/30 ${
          error ? "border-red-400 focus:ring-red-300" : "border-gray-300 focus:border-[#1B8F5A]"
        }`}
      >
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
      {error && <p className="mt-1 text-xs text-red-500">{error}</p>}
    </div>
  );
}

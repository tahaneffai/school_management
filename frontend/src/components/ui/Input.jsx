export default function Input({
  label,
  name,
  type = "text",
  value,
  onChange,
  error,
  placeholder,
  required = false,
  className = "",
  ...rest
}) {
  const isTextarea = type === "textarea";
  const Tag = isTextarea ? "textarea" : "input";

  return (
    <div className={className}>
      {label && (
        <label htmlFor={name} className="mb-1 block text-sm font-medium text-gray-700">
          {label}
          {required && <span className="mr-1 text-red-400">*</span>}
        </label>
      )}
      <Tag
        id={name}
        name={name}
        type={isTextarea ? undefined : type}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        required={required}
        rows={isTextarea ? 3 : undefined}
        className={`w-full rounded-lg border px-3 py-2 text-gray-800 focus:outline-none focus:ring-2 focus:ring-[#1B8F5A]/30 ${
          error ? "border-red-400 focus:ring-red-300" : "border-gray-300 focus:border-[#1B8F5A]"
        }`}
        {...rest}
      />
      {error && <p className="mt-1 text-xs text-red-500">{error}</p>}
    </div>
  );
}

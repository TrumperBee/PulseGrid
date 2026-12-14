// Select — dropdown select
export function Select({ id, label, value, onChange, options, placeholder, className = '', ...props }) {
  return (
    <div className="space-y-1.5">
      {label && <label htmlFor={id} className="block text-xs font-medium text-text-muted">{label}</label>}
      <select
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={`block w-full rounded control-border bg-surface border border-border px-3 py-2 text-text text-sm focus:border-accent focus:outline-none ${className}`}
        {...props}
      >
        {placeholder && <option value="" disabled hidden>{placeholder}</option>}
        {options.map((opt) => (
          <option key={opt.value || opt.label} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
    </div>
  );
}

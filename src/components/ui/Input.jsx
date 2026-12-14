// Input — text input with label and error
export function Input({ id, label, type = 'text', value, onChange, placeholder, error, className = '', ...props }) {
  return (
    <div className="space-y-1.5">
      {label && <label htmlFor={id} className="block text-xs font-medium text-text-muted">{label}</label>}
      <input
        id={id}
        type={type}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        className={`block w-full rounded control-border bg-surface border border-border px-3 py-2 text-text text-sm focus:border-accent focus:outline-none disabled:opacity-50 ${error ? 'border-down' : ''} ${className}`}
        {...props}
      />
      {error && <p className="text-xs text-down">{error}</p>}
    </div>
  );
}

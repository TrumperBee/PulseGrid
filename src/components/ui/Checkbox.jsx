// Checkbox — checkbox input with label
export function Checkbox({ id, label, checked, onChange, className = '', ...props }) {
  return (
    <label className={`flex items-center gap-2 cursor-pointer ${className}`}>
      <input
        id={id}
        type="checkbox"
        checked={checked}
        onChange={onChange}
        className="w-4 h-4 rounded border-border bg-surface text-accent focus:ring-accent focus:ring-offset-surface"
        {...props}
      />
      {label && <span className="text-sm text-text-muted">{label}</span>}
    </label>
  );
}

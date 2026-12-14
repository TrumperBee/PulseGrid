// Card — bordered surface container
export function Card({ children, className = '', padding = 'p-6' }) {
  return (
    <div className={`bg-surface border border-border rounded-card ${padding} ${className}`}>
      {children}
    </div>
  );
}

export const CardHeader = ({ children, className = '' }) => (
  <div className={`mb-4 ${className}`}>{children}</div>
);

export const CardTitle = ({ children, className = '' }) => (
  <h3 className={`text-sm font-semibold text-text ${className}`}>{children}</h3>
);

export const CardContent = ({ children, className = '' }) => (
  <div className={className}>{children}</div>
);

export const CardFooter = ({ children, className = '' }) => (
  <div className={`mt-4 ${className}`}>{children}</div>
);

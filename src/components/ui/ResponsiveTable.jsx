// ResponsiveTable — table on desktop, stacked rows on mobile
export function ResponsiveTable({ headers, rows, className = '' }) {
  return (
    <div className={`overflow-auto rounded-lg border border-border ${className}`}>
      <table className="w-full text-sm">
        <thead className="bg-surface border-b border-border">
          <tr>
            {headers.map((h) => (
              <th key={h} className="px-4 py-3 text-left text-xs font-medium text-text-muted uppercase tracking-wider">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {rows.map((row, i) => (
            <tr key={i} className="bg-surface">
              {row.map((cell, j) => (
                <td key={j} className="px-4 py-3 text-text">{cell}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// UptimeBar — 90 small bars representing last 90 days of daily status
export function UptimeBar({ dailyStatus }) {
  const statusColors = {
    up: 'bg-operational',
    down: 'bg-down',
    slow: 'bg-degraded',
  };
  return (
    <div className="flex gap-0.5 h-3">
      {dailyStatus.map((day, i) => (
        <div
          key={i}
          className={`w-px ${statusColors[day.status] || 'bg-paused'}`}
          title={day.date + ': ' + (day.status || 'unknown')}
        />
      ))}
    </div>
  );
}

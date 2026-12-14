// IconButton — icon-only button
import { Button } from './Button.jsx';

export function IconButton({ icon, variant = 'ghost', size = 'md', title = '', onClick, className = '' }) {
  return (
    <Button variant={variant} size={size} onClick={onClick} className={className} title={title}>
      {icon}
    </Button>
  );
}

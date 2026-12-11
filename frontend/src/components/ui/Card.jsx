import { cn } from '../../lib/cn';

export default function Card({ className, children }) {
  return <div className={cn('rounded-lg border border-hairline bg-surface', className)}>{children}</div>;
}

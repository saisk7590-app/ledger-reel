import clsx from 'clsx';

type BadgeTone = 'neutral' | 'success' | 'danger' | 'warn' | 'accent';

interface BadgeProps {
  label: string;
  tone?: BadgeTone;
}

const TONE_CLASSES: Record<BadgeTone, string> = {
  neutral: 'bg-border text-muted',
  success: 'bg-success-soft text-success',
  danger: 'bg-danger-soft text-danger',
  warn: 'bg-warn-soft text-warn',
  accent: 'bg-accent-soft text-accent',
};

export function Badge({ label, tone = 'neutral' }: BadgeProps) {
  return (
    <span className={clsx('rounded-full px-2.5 py-0.5 text-xs font-medium', TONE_CLASSES[tone])}>
      {label}
    </span>
  );
}

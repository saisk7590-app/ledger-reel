import { ButtonHTMLAttributes, forwardRef } from 'react';
import clsx from 'clsx';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'ghost' | 'danger';
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = 'primary', ...props }, ref) => {
    const base = 'inline-flex items-center gap-2 rounded-card px-3.5 py-2 text-sm font-medium transition-colors';
    const variants = {
      primary: 'bg-accent text-white hover:opacity-90',
      ghost: 'bg-transparent text-text hover:bg-accent-soft',
      danger: 'bg-danger-soft text-danger hover:opacity-90',
    };
    return <button ref={ref} className={clsx(base, variants[variant], className)} {...props} />;
  },
);
Button.displayName = 'Button';

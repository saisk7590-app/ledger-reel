import { LucideIcon } from 'lucide-react';

interface IconSvgProps {
  icon: LucideIcon;
  size?: number;
  className?: string;
}

export function IconSvg({ icon: Icon, size = 17, className }: IconSvgProps) {
  return <Icon size={size} className={className} strokeWidth={2} />;
}

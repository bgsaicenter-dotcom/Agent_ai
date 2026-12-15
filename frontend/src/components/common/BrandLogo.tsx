import { cn } from '../../utils/cn';

interface BrandLogoProps {
  className?: string;
}

export function BrandLogo({ className }: BrandLogoProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 36 36"
      fill="none"
      aria-hidden="true"
      className={cn('h-7 w-7 shrink-0 shadow-sm rounded-lg', className)}
    >
      <defs>
        <linearGradient id="aetherBrandGrad" x1="0" y1="0" x2="36" y2="36" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#4F46E5" />
          <stop offset="55%" stopColor="#6366F1" />
          <stop offset="100%" stopColor="#06B6D4" />
        </linearGradient>
      </defs>
      <rect width="36" height="36" rx="10" fill="url(#aetherBrandGrad)" />
      <rect x="10.5" y="14" width="3" height="8" rx="1.5" fill="#FFFFFF" fillOpacity="0.9" />
      <rect x="16.5" y="9" width="3" height="18" rx="1.5" fill="#FFFFFF" />
      <rect x="22.5" y="13" width="3" height="10" rx="1.5" fill="#FFFFFF" fillOpacity="0.9" />
      <circle cx="27.5" cy="9.5" r="2" fill="#A5F3FC" />
    </svg>
  );
}

import * as React from 'react';
import { cn } from '@/lib/utils';

const Badge = React.forwardRef(({ className, variant = 'default', ...props }, ref) => (
  <span
    ref={ref}
    className={cn(
      'inline-flex items-center border px-2 py-0.5 text-xs font-medium',
      variant === 'default' && 'border-foreground/30 bg-foreground/10 text-foreground',
      variant === 'outline' && 'border-border text-foreground',
      variant === 'muted' && 'border-transparent bg-muted text-muted-foreground',
      className
    )}
    {...props}
  />
));
Badge.displayName = 'Badge';

export { Badge };

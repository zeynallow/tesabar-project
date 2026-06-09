import { LucideIcon } from 'lucide-react';
import { ReactNode } from 'react';

import { Card } from '@/components/ui/card';
import { cn } from '@/lib/utils';

interface EmptyStateProps {
    icon: LucideIcon;
    title: string;
    description?: string;
    action?: ReactNode;
    className?: string;
}

export function EmptyState({
    icon: Icon,
    title,
    description,
    action,
    className,
}: EmptyStateProps) {
    return (
        <Card
            className={cn(
                'flex flex-col items-center justify-center gap-3 border-dashed bg-card/50 px-6 py-16 text-center',
                className,
            )}
        >
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-secondary text-secondary-foreground">
                <Icon className="h-5 w-5" />
            </div>
            <div className="space-y-1">
                <h3 className="text-sm font-semibold">{title}</h3>
                {description ? (
                    <p className="max-w-sm text-sm text-muted-foreground">
                        {description}
                    </p>
                ) : null}
            </div>
            {action ? <div className="mt-2">{action}</div> : null}
        </Card>
    );
}

import { useState, type ReactNode } from 'react';
import { EllipsisVertical } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';

interface AdminTableActionMenuProps {
    ariaLabel: string;
    children: ReactNode;
}

export function AdminTableActionMenu({ ariaLabel, children }: AdminTableActionMenuProps) {
    const [open, setOpen] = useState(false);

    return (
        <Popover open={open} onOpenChange={setOpen}>
            <PopoverTrigger asChild>
                <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    aria-label={ariaLabel}
                    className="h-11 w-11 border-slate-200 text-slate-700 hover:border-indigo-300 hover:bg-indigo-50"
                >
                    <EllipsisVertical className="h-4 w-4" aria-hidden="true" />
                </Button>
            </PopoverTrigger>
            <PopoverContent
                align="end"
                sideOffset={6}
                className="w-56 p-2"
                onClick={(event) => {
                    if (event.target instanceof Element && event.target.closest('button:not(:disabled)')) {
                        setOpen(false);
                    }
                }}
            >
                <div className="flex flex-col gap-1">{children}</div>
            </PopoverContent>
        </Popover>
    );
}

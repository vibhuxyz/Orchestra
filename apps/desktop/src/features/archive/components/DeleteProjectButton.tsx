import { Button, Tooltip, TooltipContent, TooltipTrigger } from "@/shared/ui";

interface DeleteProjectButtonProps {
  readonly label: string;
  readonly onDelete: () => void;
  readonly blockedReason?: string;
}

export function DeleteProjectButton({ label, onDelete, blockedReason }: DeleteProjectButtonProps) {
  const button = (
    <Button
      type="button"
      variant="ghost"
      size="sm"
      onClick={onDelete}
      disabled={blockedReason !== undefined}
      aria-label={`Delete project ${label}`}
      className="text-destructive hover:text-destructive"
    >
      Delete project
    </Button>
  );
  if (blockedReason === undefined) return button;
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <span tabIndex={0}>{button}</span>
      </TooltipTrigger>
      <TooltipContent side="top">{blockedReason}</TooltipContent>
    </Tooltip>
  );
}

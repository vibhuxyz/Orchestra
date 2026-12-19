import { REVIEW_POLICIES } from "@weave/core/browser";
import { useId } from "react";
import { Controller, type Control, type RegisterOptions, type UseFormRegister } from "react-hook-form";
import type { EmployeeFormValues, ReviewPolicy } from "@/features/employees";
import { FIELD, LABEL } from "@/features/projects/components";
import { cn } from "@/shared/lib";
import { Switch } from "@/shared/ui";
import type { FlagFieldName, TextFieldName } from "./types";

interface TextFieldProps {
  readonly register: UseFormRegister<EmployeeFormValues>;
  readonly name: TextFieldName;
  readonly label: string;
  readonly hint?: string;
  readonly placeholder?: string;
  readonly rows?: number;
  readonly isReadOnly?: boolean;
  readonly rules?: RegisterOptions<EmployeeFormValues, TextFieldName>;
  readonly error?: string;
}

export function TextField({ register, name, label, hint, placeholder, rows, isReadOnly, rules, error }: TextFieldProps) {
  const id = useId();
  const described = hint || error ? `${id}-note` : undefined;
  const common = { id, placeholder, readOnly: isReadOnly, "aria-describedby": described, "aria-invalid": error ? true : undefined, ...register(name, rules) };
  return (
    <div className="space-y-2">
      <label htmlFor={id} className={LABEL}>{label}</label>
      {rows ? (
        <textarea {...common} rows={rows} className={cn(FIELD, "resize-y py-3 leading-relaxed font-mono text-xs")} />
      ) : (
        <input {...common} className={cn(FIELD, "h-11", isReadOnly && "opacity-60")} />
      )}
      {described && (
        <p id={described} className={cn("text-xs", error ? "text-destructive" : "text-muted-foreground")}>{error ?? hint}</p>
      )}
    </div>
  );
}

const REVIEW_POLICY_LABELS = {
  always: "Every change",
  risky: "Only risky changes (auth, migrations, CI, or many files)",
  off: "Never",
} as const satisfies Record<ReviewPolicy, string>;

export function ReviewPolicyField({ control }: { readonly control: Control<EmployeeFormValues> }) {
  const id = useId();
  return (
    <Controller
      control={control}
      name="reviewPolicy"
      render={({ field }) => (
        <div className="space-y-2">
          <label htmlFor={id} className={LABEL}>Code review by the reviewer</label>
          <select id={id} value={field.value} onChange={(event) => field.onChange(REVIEW_POLICIES.find((policy) => policy === event.target.value) ?? field.value)} className={cn(FIELD, "h-11")}>
            {REVIEW_POLICIES.map((policy) => <option key={policy} value={policy}>{REVIEW_POLICY_LABELS[policy]}</option>)}
          </select>
        </div>
      )}
    />
  );
}

export function FlagField({ control, name, label }: { readonly control: Control<EmployeeFormValues>; readonly name: FlagFieldName; readonly label: string }) {
  const id = useId();
  return (
    <Controller
      control={control}
      name={name}
      render={({ field }) => (
        <div className="flex items-center justify-between gap-4 py-1">
          <label htmlFor={id} className="text-sm text-foreground">{label}</label>
          <Switch id={id} checked={field.value} onCheckedChange={field.onChange} />
        </div>
      )}
    />
  );
}


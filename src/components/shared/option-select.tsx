import { useState, type ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
} from "@/components/ui/select";

interface OptionSelectProps<T extends string> {
  label: string;
  options: readonly T[];
  value: T;
  onChange: (value: T) => void;
}

/**
 * Radix mounts every option of a closed menu. With a menu on each row that
 * made long lists slow, so the options mount the first time a menu opens.
 */
function LazyOptions<T extends string>({
  options,
  value,
  onChange,
  trigger,
  renderOption = (option) => option,
}: Omit<OptionSelectProps<T>, "label"> & {
  trigger: ReactNode;
  renderOption?: (option: T) => ReactNode;
}) {
  const [opened, setOpened] = useState(false);
  return (
    <Select
      value={value}
      onValueChange={(next) => onChange(next as T)}
      onOpenChange={(open) => open && setOpened(true)}
    >
      {trigger}
      {opened && (
        <SelectContent position="popper" align="start">
          <SelectGroup>
            {options.map((option) => (
              <SelectItem value={option} key={option}>
                {renderOption(option)}
              </SelectItem>
            ))}
          </SelectGroup>
        </SelectContent>
      )}
    </Select>
  );
}

export function FilterSelect<T extends string>({
  label,
  icon: Icon,
  caption,
  ...select
}: OptionSelectProps<T> & { icon: LucideIcon; caption?: string }) {
  return (
    <LazyOptions
      {...select}
      trigger={
        <SelectTrigger aria-label={label} className="max-w-full">
          <Icon className="text-muted-foreground" />
          <span className="truncate">{caption || select.value}</span>
        </SelectTrigger>
      }
    />
  );
}

export function StatusSelect<T extends string>({
  label,
  saving,
  ...select
}: OptionSelectProps<T> & { saving: boolean }) {
  return (
    <LazyOptions
      {...select}
      trigger={
        <SelectTrigger
          size="sm"
          aria-label={label}
          aria-busy={saving}
          className="status"
          data-tone={select.value}
        >
          <i />
          {select.value || "Set status"}
        </SelectTrigger>
      }
      renderOption={(option) => (
        <>
          <i data-tone={option} />
          {option}
        </>
      )}
    />
  );
}

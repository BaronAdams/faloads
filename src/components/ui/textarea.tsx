import * as React from "react";
import { useFieldValidation } from "./field-validation";
import { cn } from "cn";

function Textarea({
  className,
  ref,
  errorMessage,
  ...props
}: React.ComponentProps<"textarea"> & { errorMessage?: string }) {
  const validation = useFieldValidation<HTMLTextAreaElement>(
    ref,
    props.value,
    props.disabled,
    props.readOnly,
    errorMessage,
  );
  return (
    <>
      <textarea
        data-slot="textarea"
        className={cn(
          "flex field-sizing-content min-h-16 w-full rounded-md border border-input bg-transparent px-3 py-2 text-base shadow-xs transition-[color,box-shadow] outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-destructive/20 md:text-sm dark:bg-input/30 dark:aria-invalid:ring-destructive/40",
          className,
        )}
        {...props}
        ref={validation.ref}
        aria-invalid={validation.message ? true : props["aria-invalid"]}
        aria-describedby={
          [
            props["aria-describedby"],
            validation.message ? validation.id : undefined,
          ]
            .filter(Boolean)
            .join(" ") || undefined
        }
        onChange={(e) => {
          props.onChange?.(e);
          validation.sync();
        }}
        onFocus={(e) => {
          props.onFocus?.(e);
          validation.onFocus();
        }}
        onBlur={(e) => {
          props.onBlur?.(e);
          validation.onBlur();
        }}
        onMouseEnter={(e) => {
          props.onMouseEnter?.(e);
          validation.onMouseEnter();
        }}
        onMouseLeave={(e) => {
          props.onMouseLeave?.(e);
          validation.onMouseLeave();
        }}
        onInvalid={(e) => {
          e.preventDefault();
          props.onInvalid?.(e);
          validation.onFocus();
          e.currentTarget.focus();
        }}
      />
      {validation.tooltip}
    </>
  );
}

export { Textarea };

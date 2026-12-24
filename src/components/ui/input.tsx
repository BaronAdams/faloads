import * as React from "react";
import { useFieldValidation } from "./field-validation";
import { cn } from "cn";

function Input({
  className,
  type,
  ref,
  errorMessage,
  ...props
}: React.ComponentProps<"input"> & { errorMessage?: string }) {
  const validation = useFieldValidation<HTMLInputElement>(
    ref,
    props.value,
    props.disabled,
    props.readOnly,
    errorMessage,
  );
  return (
    <>
      <input
        type={type}
        data-slot="input"
        className={cn(
          "h-9 w-full min-w-0 rounded-md border border-input bg-transparent px-3 py-1 text-base shadow-xs transition-[color,box-shadow] outline-none selection:bg-primary selection:text-primary-foreground file:inline-flex file:h-7 file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground placeholder:text-muted-foreground disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 md:text-sm dark:bg-input/30",
          "focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50",
          "aria-invalid:border-destructive aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40",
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

export { Input };

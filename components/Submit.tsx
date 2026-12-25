"use client";
import { useFormStatus } from "react-dom";

type P = Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, "type"> & { className?: string };

/** Submit button that shows a spinner and blocks double taps while its form action runs. */
export default function Submit({ className = "btn", children, ...rest }: P) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className={className} aria-busy={pending} disabled={pending || rest.disabled} {...rest}>
      {children}
    </button>
  );
}

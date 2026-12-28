import { LoaderCircle } from "lucide-react";

interface LoadingSpinnerProps {
  size?: number;
  label?: string;
  className?: string;
}

export default function LoadingSpinner({
  size = 16,
  label = "Loading",
  className = "",
}: LoadingSpinnerProps) {
  return (
    <span role="status" aria-label={label} className={`inline-flex shrink-0 ${className}`}>
      <LoaderCircle size={size} className="animate-spin" aria-hidden="true" />
      <span className="sr-only">{label}</span>
    </span>
  );
}

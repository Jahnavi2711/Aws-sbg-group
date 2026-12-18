import { useEffect } from "react";
import { AlertTriangle, Inbox, Loader2, RefreshCw } from "lucide-react";

export function useSeoTitle(title: string, description?: string) {
  useEffect(() => {
    document.title = `${title} | AWS Student Builder Group — RBU Nagpur`;
    if (description) {
      const meta = document.querySelector('meta[name="description"]');
      if (meta) meta.setAttribute("content", description);
    }
  }, [title, description]);
}

export function LoadingState({ label = "Loading AWS Student Builder Group data..." }: { label?: string }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="glass-card flex flex-col items-center justify-center gap-3 px-6 py-16 text-center"
    >
      <Loader2 className="h-8 w-8 animate-spin text-aws-blue" />
      <p className="font-mono text-sm text-slate-300">{label}</p>
    </div>
  );
}

export function ErrorState({
  message,
  onRetry,
}: {
  message: string;
  onRetry?: () => void;
}) {
  return (
    <div
      role="alert"
      className="glass-card flex flex-col items-center justify-center gap-4 border-red-500/30 px-6 py-14 text-center"
    >
      <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-red-500/15 text-red-400">
        <AlertTriangle className="h-6 w-6" />
      </div>
      <div>
        <h3 className="font-display text-lg font-semibold text-white">Unable to Load Data</h3>
        <p className="mt-1 max-w-md text-sm text-slate-300">{message}</p>
      </div>
      {onRetry && (
        <button type="button" onClick={onRetry} className="btn-aws-secondary">
          <RefreshCw className="h-4 w-4" />
          Retry Connection
        </button>
      )}
    </div>
  );
}

export function EmptyState({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <div className="glass-card flex flex-col items-center justify-center gap-3 px-6 py-14 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-aws-blue/10 text-aws-blue">
        <Inbox className="h-6 w-6" />
      </div>
      <h3 className="font-display text-lg font-semibold text-white">{title}</h3>
      <p className="max-w-md text-sm text-slate-400">{description}</p>
    </div>
  );
}

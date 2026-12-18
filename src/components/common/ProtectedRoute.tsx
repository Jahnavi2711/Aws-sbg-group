import React from "react";
import { useUniverse } from "../../context/UniverseContext";
import { LoadingState } from "./StateViews";

export function ProtectedRoute({
  children,
  fallback,
}: {
  children: React.ReactNode;
  fallback: React.ReactNode;
}) {
  const { user, authChecked } = useUniverse();

  if (!authChecked) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16">
        <LoadingState label="Verifying server-side admin session..." />
      </div>
    );
  }

  if (!user) {
    return <>{fallback}</>;
  }

  return <>{children}</>;
}

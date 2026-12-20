import React from "react";
import { Navigate, useLocation } from "react-router-dom";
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

export function MemberProtectedRoute({ children }: { children: React.ReactNode }) {
  const { memberUser, memberAuthChecked, user, authChecked } = useUniverse();
  const location = useLocation();

  if (!memberAuthChecked || !authChecked) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16">
        <LoadingState label="Verifying member access..." />
      </div>
    );
  }

  if (!memberUser && !user) {
    const next = encodeURIComponent(location.pathname + location.search);
    return <Navigate to={`/login?next=${next}`} replace />;
  }

  return <>{children}</>;
}

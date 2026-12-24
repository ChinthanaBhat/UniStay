import { useEffect, useState } from "react";
import useAuth from "../hooks/useAuth";

// The free Render server sleeps when idle. If the first request is slow, say so instead of showing a blank page.
export default function WakeNotice() {
  const { loading } = useAuth();
  const [slow, setSlow] = useState(false);

  useEffect(() => {
    if (!loading) return undefined;
    const timer = setTimeout(() => setSlow(true), 3500);
    return () => clearTimeout(timer);
  }, [loading]);

  if (!loading || !slow) return null;
  return (
    <div role="status" className="border-b border-ink/10 bg-brand-soft px-4 py-2 text-center text-sm text-ink">
      Waking up the server. This can take up to a minute after a period of inactivity.
    </div>
  );
}
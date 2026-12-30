"use client";

import { useEffect, useState } from "react";
import { message, withDecidedResults, type Application, type Dashboard } from "@/lib/portal";
import { usePortal } from "@/lib/usePortal";

export function useApplications() {
  const { user, call } = usePortal();
  const [revision, reload] = useState(0);
  const [data, setData] = useState<{ owner: string; list: Application[]; dashboard: Dashboard }>();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const current = user && data?.owner === user.uid ? data : null;

  useEffect(() => {
    if (!user) return;
    let active = true;
    Promise.all([call<Application[]>("applications"), call<Dashboard>("dashboard")])
      .then(([list, dashboard]) => {
        if (!active) return;
        setData({ owner: user.uid, list, dashboard: withDecidedResults(dashboard) });
        setError("");
      })
      .catch(err => { if (active) setError(message(err)); })
      .finally(() => { if (active) setBusy(false); });
    return () => { active = false; };
  }, [call, user, revision]);

  function refresh() {
    setBusy(true);
    reload(n => n + 1);
  }

  async function change(domain: string, subdomain: string, existing?: Application) {
    if (!current || busy) return;
    if (existing && !window.confirm("Withdraw this application?")) return;
    setBusy(true);
    setError("");
    try {
      if (existing) await call("applications/" + encodeURIComponent(existing.id), "DELETE");
      else await call("applications", "POST", { domain, subdomain });
      refresh();
    } catch (err) {
      setError(message(err));
      setBusy(false);
    }
  }

  return { user, current, busy, error, refresh, change };
}

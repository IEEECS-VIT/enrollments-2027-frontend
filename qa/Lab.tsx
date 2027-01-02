"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { choose, subscribeSession } from "./mock";
import staging from "./staging.json";

const groups = [
  ["Sign in", ["registered", "Returning"], ["new", "First visit"], ["rejected", "Not listed"]],
  ["Enrollment", ["open", "Open"], ["closed", "Closed"], ["preview", "Preview"]],
  ["Rounds", ["r1", "Round 1"], ["r2", "Round 2"], ["allTracks", "All tracks"], ["r2Locked", "Round 1 not cleared"], ["events", "Events GD"], ["pnm", "PnM GD"]],
  ["Results", ["pending", "Pending"], ["passed", "Passed"], ["failed", "Failed"]],
] as const;

export default function Lab() {
  useEffect(() => {
    const mode = new URLSearchParams(location.search).get("qa");
    if (mode === "events" || mode === "pnm") choose(mode);
  }, []);

  const [open, setOpen] = useState(false);
  const ready = useSyncExternalStore(
    subscribeSession,
    () => true,
    () => false,
  );
  if (!ready) return null;
  return (
    <aside
      aria-label="Local test controls"
      style={{
        position: "fixed",
        bottom: 10,
        left: 10,
        zIndex: 99999,
        background: "#171717",
        color: "white",
        font: "14px/1.4 system-ui",
        borderRadius: 10,
        boxShadow: "0 3px 12px #0003",
      }}
    >
      <button
        style={{ padding: "9px 14px", color: "#ffdf54", fontWeight: 800 }}
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        {open ? "Close lab" : "Local QA"}
      </button>
      {open && (
        <div
          style={{
            width: "min(310px,90vw)",
            maxHeight: "75dvh",
            overflow: "auto",
            padding: "0 14px 16px",
          }}
        >
          <p>Simulated data · {sessionStorage.getItem("lab.mode") || "open"} · this tab only</p>
          <p>Use dummy details only.</p>
          <a
            href={staging.url}
            target="_blank"
            rel="noopener noreferrer"
            style={{ display: "inline-block", paddingBlock: 8, color: "#ffdf54", textDecoration: "underline" }}
          >
            Open the staging-backed app
          </a>
          {groups.map(([title, ...items]) => (
            <fieldset key={title} style={{ marginTop: 12 }}>
              <legend>{title}</legend>
              {items.map(([mode, label]) => (
                <button
                  key={mode}
                  onClick={() => choose(mode)}
                  style={{
                    background: "#fdf3de",
                    color: "#111",
                    margin: "4px 5px 0 0",
                    padding: "8px",
                    borderRadius: 4,
                  }}
                >
                  {label}
                </button>
              ))}
            </fieldset>
          ))}
          {Object.entries({
            practice: "Practice without camera or fullscreen",
            written: "Timed writing practice (15 seconds)",
            short: "5-second timer for new attempts",
            fail: "Fail the next portal save",
          }).map(([key, label]) => (
            <label key={key} style={{ display: "block", padding: "7px 0" }}>
              <input
                type="checkbox"
                defaultChecked={!!sessionStorage.getItem("lab." + key)}
                onChange={(e) =>
                  e.target.checked
                    ? sessionStorage.setItem("lab." + key, "on")
                    : sessionStorage.removeItem("lab." + key)
                }
              />{" "}
              {label}
            </label>
          ))}
          <button
            style={{ textDecoration: "underline", paddingBlock: 8 }}
            onClick={() => choose("reset")}
          >
            Reset test data
          </button>
        </div>
      )}
    </aside>
  );
}

"use client";

import { classifyOtherLink, validateOtherLink } from "@/lib/round2Validators";
import { getDriveSound } from "@/utils/driveSound";

export interface OtherLinkDraft {
  id: string;
  label: string;
  url: string;
}

interface OtherLinksFieldProps {
  items: OtherLinkDraft[];
  onChange: (next: OtherLinkDraft[]) => void;
  accentInk: string;
  labelHint: string;
  urlPlaceholder: string;
}

export function OtherLinksField({
  items,
  onChange,
  accentInk,
  labelHint,
  urlPlaceholder,
}: OtherLinksFieldProps) {
  const addRow = () => {
    getDriveSound().tick();
    onChange([
      ...items,
      {
        id: `link-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        label: "",
        url: "",
      },
    ]);
  };

  const updateRow = (id: string, field: "label" | "url", value: string) => {
    onChange(items.map((item) => (item.id === id ? { ...item, [field]: value } : item)));
  };

  const removeRow = (id: string) => {
    getDriveSound().tick();
    onChange(items.filter((item) => item.id !== id));
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <label className="font-display text-xs font-bold tracking-wide text-[#111111]">
            OTHER LINKS (OPTIONAL)
          </label>
          <p className="mt-1 text-xs text-[#111111]/70">{labelHint}</p>
        </div>
        <button
          type="button"
          onClick={addRow}
          className="cursor-pointer border-2 border-[#111111] bg-[#FAF6F3] px-3 py-1.5 font-display text-xs font-bold tracking-wide text-[#111111] shadow-[2px_2px_0_#111111] transition-transform hover:-translate-y-0.5 hover:bg-[#F7DE55] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none"
        >
          + ADD LINK
        </button>
      </div>

      {items.length === 0 ? (
        <button
          type="button"
          onClick={addRow}
          className="flex w-full cursor-pointer items-center justify-between border-2 border-dashed border-[#111111]/45 bg-[#FAF6F3]/75 px-4 py-3 text-left text-sm text-[#111111]/70 transition-colors hover:border-[#111111] hover:bg-[#F7DE55]/25 hover:text-[#111111]"
        >
          <span>No extra links attached yet (Drive folder, live demo, video, docs, PDF...)</span>
          <span className="font-display text-xs font-bold tracking-wide shrink-0 ml-3">+ ATTACH</span>
        </button>
      ) : (
        <div className="space-y-3">
          {items.map((item, idx) => {
            const trimmed = item.url.trim();
            const check = trimmed ? validateOtherLink(trimmed) : null;
            const detectedKind = trimmed ? classifyOtherLink(trimmed) : null;
            const invalid = check && !check.ok;

            return (
              <div
                key={item.id}
                className="border-2 border-[#111111] bg-[#FAF6F3] p-3"
              >
                <div className="grid gap-3 sm:grid-cols-[minmax(0,0.34fr)_minmax(0,0.66fr)_auto] sm:items-start">
                  <div>
                    <label htmlFor={`other-label-${item.id}`} className="sr-only">
                      Label for extra link {idx + 1}
                    </label>
                    <input
                      id={`other-label-${item.id}`}
                      type="text"
                      value={item.label}
                      onChange={(e) => updateRow(item.id, "label", e.target.value)}
                      placeholder="Label (e.g. Drive Deck)"
                      className="w-full border-2 border-[#111111] bg-white px-3 py-2 text-sm font-semibold text-[#111111] placeholder:text-[#111111]/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#111111]"
                    />
                  </div>
                  <div>
                    <label htmlFor={`other-url-${item.id}`} className="sr-only">
                      URL for extra link {idx + 1}
                    </label>
                    <div className="relative">
                      <input
                        id={`other-url-${item.id}`}
                        type="url"
                        value={item.url}
                        onChange={(e) => updateRow(item.id, "url", e.target.value)}
                        placeholder={urlPlaceholder}
                        aria-invalid={invalid ? "true" : undefined}
                        className={`w-full border-2 bg-white px-3 py-2 pr-16 text-sm text-[#111111] placeholder:text-[#111111]/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#111111] ${
                          invalid ? "border-[#D7261E]" : check?.ok ? "border-[#15803D]" : "border-[#111111]"
                        }`}
                      />
                      {detectedKind && (
                        <span
                          className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 border border-[#111111] px-1.5 py-0.5 font-display text-xs font-bold tracking-wide text-[#FAF6F3]"
                          style={{ backgroundColor: check?.ok ? accentInk : "#111111" }}
                        >
                          {detectedKind}
                        </span>
                      )}
                    </div>
                    {invalid && (
                      <p className="mt-1 text-xs font-semibold text-[#B91C1C]">{check.reason}</p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => removeRow(item.id)}
                    aria-label={`Remove extra link ${idx + 1}`}
                    className="cursor-pointer border-2 border-[#111111] bg-[#EEE6D8] px-3 py-2 font-display text-xs font-bold tracking-wide text-[#111111] hover:bg-[#D7261E] hover:text-[#FAF6F3]"
                  >
                    ✕
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

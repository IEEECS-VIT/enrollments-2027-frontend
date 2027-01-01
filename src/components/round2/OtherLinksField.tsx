"use client";

import { validateOtherLink } from "@/lib/round2Validators";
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

  const updateRow = (id: string, url: string) => {
    onChange(items.map((item) => (item.id === id ? { ...item, url } : item)));
  };

  const removeRow = (id: string) => {
    getDriveSound().tick();
    onChange(items.filter((item) => item.id !== id));
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <p className="font-display text-xs font-bold tracking-wide text-[#111111]">
            OTHER LINKS (OPTIONAL)
          </p>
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
            const invalid = check?.ok === false;
            const inputId = `other-url-${item.id}`;

            return (
              <div
                key={item.id}
                className="border-2 border-[#111111] bg-[#FAF6F3] p-3"
              >
                <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-2 sm:gap-3">
                  <div>
                    <label htmlFor={inputId} className="sr-only">
                      URL for extra link {idx + 1}
                    </label>
                    <div className="relative">
                      <input
                        id={inputId}
                        type="url"
                        value={item.url}
                        onChange={(e) => updateRow(item.id, e.target.value)}
                        placeholder={urlPlaceholder}
                        aria-invalid={invalid ? "true" : undefined}
                        aria-describedby={invalid ? `${inputId}-error` : undefined}
                        className={`min-h-11 w-full border-2 bg-white px-3 py-2 text-base text-[#111111] placeholder:text-[#111111]/55 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#111111] ${
                          invalid ? "border-[#D7261E]" : check?.ok ? "border-[#15803D] pr-24" : "border-[#111111]"
                        }`}
                      />
                      {check?.ok && (
                        <span
                          className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 border border-[#111111] px-1.5 py-0.5 font-display text-xs font-bold tracking-wide text-[#FAF6F3]"
                          style={{ backgroundColor: accentInk }}
                        >
                          {check.data.kind}
                        </span>
                      )}
                    </div>
                    {invalid && (
                      <p id={`${inputId}-error`} className="mt-1 text-sm font-semibold text-[#B91C1C]">{check.reason}</p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => removeRow(item.id)}
                    aria-label={`Remove extra link ${idx + 1}`}
                    className="min-h-11 min-w-11 cursor-pointer border-2 border-[#111111] bg-[#EEE6D8] px-3 py-2 font-display text-sm font-bold text-[#111111] hover:bg-[#D7261E] hover:text-[#FAF6F3] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#111111]"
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

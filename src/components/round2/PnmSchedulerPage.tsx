"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import { ApplicationSwitcher } from "@/components/round2/ApplicationSwitcher";
import { MediaNavStrip } from "@/components/round2/MediaNavStrip";
import { Round2GateCard, Round2ResultCard } from "@/components/round2/Round2GateCard";
import { TaskDevicePanel } from "@/components/round2/TaskDevicePanel";
import { UsbDriveFallback } from "@/components/round2/models/DeviceFallbacks";
import { UsbDriveModel } from "@/components/round2/models/UsbDriveModel";
import { StorageCanvas } from "@/components/round2/models/StorageCanvas";
import { useRound2Session } from "@/hooks/useRound2Session";
import { ApiError } from "@/lib/apiClient";
import { mobileError, normaliseMobile } from "@/lib/auth";
import { PNM_SCHEDULER_CONFIG, ROUND2_DOMAINS } from "@/lib/round2Config";
import {
  loadPnmBooking,
  makeReceiptId,
  savePnmBooking,
  type PnmBookingRecord,
} from "@/lib/round2Storage";
import {
  buildGoogleCalendarUrl,
  buildIcsContent,
  dateKeyFromDate,
  formatSlotTime12h,
  validateEmail,
  validateOtherLink,
} from "@/lib/round2Validators";
import { serializePnmBooking } from "@/services/round2Api";
import { getDriveSound } from "@/utils/driveSound";
import styles from "./round2.module.css";

const CONFIG = ROUND2_DOMAINS.pnm;
const WEEKDAYS = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"] as const;

function startOfDay(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

function isSlotBooked(dateKey: string, slotTime: string): boolean {
  let hash = 0;
  const seed = `${dateKey}:${slotTime}`;
  for (let i = 0; i < seed.length; i++) {
    hash = (hash * 31 + seed.charCodeAt(i)) | 0;
  }
  return Math.abs(hash) % 7 === 0;
}

function getAvailableSlots(dateKey: string): { time: string; booked: boolean }[] {
  return PNM_SCHEDULER_CONFIG.slotTimes.map((time) => ({
    time,
    booked: isSlotBooked(dateKey, time),
  }));
}

function formatReadableDate(dateKey: string): string {
  const [y, m, d] = dateKey.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function downloadIcsFile(booking: PnmBookingRecord) {
  const location =
    booking.format === "in-person"
      ? PNM_SCHEDULER_CONFIG.locationInPerson
      : PNM_SCHEDULER_CONFIG.locationOnline;
  const content = buildIcsContent({
    bookingCode: booking.bookingCode,
    dateKey: booking.dateKey,
    slotTime: booking.slotTime,
    durationMinutes: PNM_SCHEDULER_CONFIG.durationMinutes,
    title: "IEEE-CS VIT · PnM Round 2 Interview",
    location,
    description: `Booking Code: ${booking.bookingCode}\nCandidate: ${booking.name}\nFormat: ${booking.format}\n${booking.notes ? `Notes: ${booking.notes}` : ""}`,
  });
  const blob = new Blob([content], { type: "text/calendar;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `ieeecs-pnm-interview-${booking.dateKey}.ics`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export function PnmSchedulerPage() {
  const session = useRound2Session("pnm");
  const [deviceOpen, setDeviceOpen] = useState(false);
  const [trackId, setTrackId] = useState<string>(CONFIG.tracks[0].id);

  const [today] = useState<Date>(() => startOfDay(new Date()));
  const [viewYear, setViewYear] = useState(() => today.getFullYear());
  const [viewMonth, setViewMonth] = useState(() => today.getMonth());
  const [selectedDateKey, setSelectedDateKey] = useState<string | null>(null);
  const [selectedSlot, setSelectedSlot] = useState<string | null>(null);
  const [format, setFormat] = useState<"in-person" | "online">("in-person");
  const [step, setStep] = useState<"pick" | "details">("pick");

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [portfolioUrl, setPortfolioUrl] = useState("");
  const [notes, setNotes] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const [punching, setPunching] = useState(false);
  const [savedBooking, setSavedBooking] = useState<PnmBookingRecord | null>(null);
  const [showTicket, setShowTicket] = useState(false);

  const windowStart = useMemo(() => {
    const d = new Date(today);
    d.setDate(d.getDate() + 1);
    return d;
  }, [today]);

  const windowEnd = useMemo(() => {
    const d = new Date(windowStart);
    d.setDate(d.getDate() + PNM_SCHEDULER_CONFIG.bookingWindowDays);
    return d;
  }, [windowStart]);

  const selectedAppId = session.selectedApp?.id ?? null;

  useEffect(() => {
    const id = requestAnimationFrame(() => {
      const saved = loadPnmBooking(selectedAppId);
      if (saved && (!selectedAppId || saved.applicationId === selectedAppId)) {
        setSavedBooking(saved);
        setShowTicket(true);
        setSelectedDateKey(saved.dateKey);
        setSelectedSlot(saved.slotTime);
        setFormat(saved.format);
        setName(saved.name);
        setEmail(saved.email);
        setPhone(saved.phone);
        setPortfolioUrl(saved.portfolioUrl);
        setNotes(saved.notes);
        return;
      }
      const firstOpen = new Date(windowStart);
      if (firstOpen.getDay() === 0) firstOpen.setDate(firstOpen.getDate() + 1);
      setSelectedDateKey(dateKeyFromDate(firstOpen));
      setViewYear(firstOpen.getFullYear());
      setViewMonth(firstOpen.getMonth());
    });
    return () => cancelAnimationFrame(id);
  }, [windowStart, selectedAppId]);

  const monthLabel = new Date(viewYear, viewMonth, 1).toLocaleDateString("en-IN", {
    month: "long",
    year: "numeric",
  });

  const calendarCells = useMemo(() => {
    const first = new Date(viewYear, viewMonth, 1);
    const startOffset = first.getDay();
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const cells: (Date | null)[] = Array.from({ length: startOffset }, () => null);
    for (let day = 1; day <= daysInMonth; day++) {
      cells.push(new Date(viewYear, viewMonth, day));
    }
    return cells;
  }, [viewYear, viewMonth]);

  const isDateSelectable = (d: Date) => {
    const day = startOfDay(d);
    if (day < windowStart || day > windowEnd) return false;
    if (day.getDay() === 0) return false;
    return true;
  };

  const canGoPrevMonth =
    viewYear > windowStart.getFullYear() ||
    (viewYear === windowStart.getFullYear() && viewMonth > windowStart.getMonth());

  const canGoNextMonth =
    viewYear < windowEnd.getFullYear() ||
    (viewYear === windowEnd.getFullYear() && viewMonth < windowEnd.getMonth());

  const changeMonth = (delta: number) => {
    getDriveSound().tick();
    const next = new Date(viewYear, viewMonth + delta, 1);
    setViewYear(next.getFullYear());
    setViewMonth(next.getMonth());
  };

  const slotsForDay = useMemo(
    () => (selectedDateKey ? getAvailableSlots(selectedDateKey) : []),
    [selectedDateKey],
  );

  const isRescheduling = Boolean(savedBooking);

  const handleToggleDevice = () => {
    const next = !deviceOpen;
    setDeviceOpen(next);
    if (next && !session.attempt && session.canWrite) {
      void session.refreshAttempt();
    }
  };

  const handleConfirm = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!selectedDateKey || !selectedSlot) {
      setFormError("Pick a date and time slot first.");
      return;
    }
    if (name.trim().length < 2) {
      getDriveSound().reject();
      setFormError("Enter your full name.");
      return;
    }
    const emailCheck = validateEmail(email);
    if (!emailCheck.ok) {
      getDriveSound().reject();
      setFormError(emailCheck.error);
      return;
    }
    if (phone.trim()) {
      const phoneErr = mobileError(phone);
      if (phoneErr) {
        getDriveSound().reject();
        setFormError(`Mobile number: ${phoneErr}`);
        return;
      }
    }
    let cleanPortfolio = "";
    if (portfolioUrl.trim()) {
      const pCheck = validateOtherLink(portfolioUrl);
      if (!pCheck.ok) {
        getDriveSound().reject();
        setFormError(`Portfolio link: ${pCheck.reason}`);
        return;
      }
      cleanPortfolio = pCheck.data.normalizedUrl;
    }

    const bookingCode = savedBooking?.bookingCode ?? makeReceiptId("PNM");
    const serialized = serializePnmBooking({
      bookingCode,
      dateKey: selectedDateKey,
      slotTime: selectedSlot,
      format,
      timezone: PNM_SCHEDULER_CONFIG.defaultTimezone,
      name: name.trim(),
      email: email.trim(),
      phone: phone.trim() ? normaliseMobile(phone) : "",
      portfolioUrl: cleanPortfolio,
      notes: notes.trim(),
    });
    const qId = savedBooking?.questionId ?? session.primaryQuestionId;

    setPunching(true);
    getDriveSound().stampPunch();

    try {
      const outcome = await session.submitResponse(
        qId,
        serialized,
        isRescheduling,
        savedBooking?.bookedAt ?? null,
      );

      const record: PnmBookingRecord = {
        bookingCode,
        applicationId: outcome.record.application_id,
        questionId: outcome.record.id,
        dateKey: selectedDateKey,
        slotTime: selectedSlot,
        format,
        timezone: PNM_SCHEDULER_CONFIG.defaultTimezone,
        name: name.trim(),
        email: email.trim(),
        phone: phone.trim() ? normaliseMobile(phone) : "",
        portfolioUrl: cleanPortfolio,
        notes: notes.trim(),
        bookedAt: outcome.record.created_at,
        lastModifiedAt: outcome.record.last_modified_at,
        rawResponse: outcome.record.response,
      };
      savePnmBooking(record);
      setSavedBooking(record);
      setShowTicket(true);
    } catch (err) {
      getDriveSound().reject();
      setFormError(
        err instanceof ApiError
          ? err.message
          : "Could not save your interview slot. Please try again.",
      );
    } finally {
      setPunching(false);
    }
  };

  const handleReschedule = () => {
    getDriveSound().usbFlip();
    setShowTicket(false);
    setStep("pick");
    setFormError(null);
  };

  const bookedLocation =
    savedBooking?.format === "online"
      ? PNM_SCHEDULER_CONFIG.locationOnline
      : PNM_SCHEDULER_CONFIG.locationInPerson;

  const googleCalUrl = savedBooking
    ? buildGoogleCalendarUrl({
        bookingCode: savedBooking.bookingCode,
        dateKey: savedBooking.dateKey,
        slotTime: savedBooking.slotTime,
        durationMinutes: PNM_SCHEDULER_CONFIG.durationMinutes,
        title: "IEEE-CS VIT · PnM Round 2 Interview",
        location: bookedLocation,
        description: `Booking Code: ${savedBooking.bookingCode}\nFormat: ${savedBooking.format}\nHost: ${PNM_SCHEDULER_CONFIG.hostLabel}`,
      })
    : "";

  return (
    <section
      aria-label="PnM Round 2 interview scheduler"
      className={`${styles.stage} min-h-[calc(100dvh-var(--navbar-height))] px-4 pb-24 pt-8 sm:px-8 lg:px-12 lg:pt-10`}
    >
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-8">
        <header className="flex flex-col gap-5 border-b-2 border-[#111111] pb-5 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="font-chip text-[10px] tracking-[0.2em] text-[#FF5A1F]">
              IEEE-CS VIT · BAY 03
            </p>
            <h1
              className="relative mt-2 w-fit whitespace-nowrap font-display text-[clamp(2.4rem,4.6vw,4.4rem)] font-extrabold uppercase leading-[0.86] tracking-[-0.03em] text-[#111111]"
              style={{ fontVariationSettings: '"wdth" 75' }}
            >
              PnM Round 2
              <svg
                aria-hidden="true"
                viewBox="0 0 260 16"
                preserveAspectRatio="none"
                className="mt-1.5 block h-3.5 w-full"
              >
                <path
                  d="M2 11 C64 2 132 14 192 6 S240 10 258 8"
                  fill="none"
                  stroke="#FF5A1F"
                  strokeWidth="6"
                  strokeLinecap="round"
                />
              </svg>
            </h1>
          </div>
          <MediaNavStrip active="pnm" />
        </header>

        <ApplicationSwitcher
          applications={session.applications}
          selectedAppId={selectedAppId}
          onSelect={session.setSelectedAppId}
          accentInk={CONFIG.ink}
        />

        <TaskDevicePanel
          config={CONFIG}
          open={deviceOpen}
          onToggle={handleToggleDevice}
          activeTrackId={trackId}
          onTrackChange={setTrackId}
          verified={Boolean(savedBooking)}
          actionLabelClosed="SWIVEL USB & READ PREP KIT"
          actionLabelOpen="CLOSE USB CAP"
          markerPrompt="flip the press-kit drive to read interview prep"
          attemptQuestions={session.attemptQuestions}
          attemptLoading={session.attemptLoading}
          attemptStartedAt={session.attempt?.started_at ?? null}
        >
          <StorageCanvas
            ariaLabel={deviceOpen ? "Close PnM press-kit USB drive" : "Open PnM press-kit USB drive"}
            onActivate={() => {
              getDriveSound().usbFlip();
              handleToggleDevice();
            }}
            fallback={<UsbDriveFallback open={deviceOpen} />}
            cameraPosition={[0.15, 0.6, 6.8]}
            fov={34}
            shadowY={-1.15}
          >
            <UsbDriveModel open={deviceOpen} booked={Boolean(savedBooking)} />
          </StorageCanvas>
        </TaskDevicePanel>

        {session.resultPublished && session.result && (
          <Round2ResultCard result={session.result} domainName={CONFIG.name} accentInk={CONFIG.ink} />
        )}

        {session.gate && (
          <Round2GateCard
            gate={session.gate}
            apiError={session.apiError}
            domainName={CONFIG.name}
            accentInk={CONFIG.ink}
          />
        )}

        {showTicket && savedBooking ? (
          <div className="relative border-2 border-[#111111] bg-[#FAF6F3] shadow-[8px_10px_0_#111111]">
            <div aria-hidden="true" className={`${styles.perforatedTop} h-3 w-full`} />
            <div className="p-6 md:p-8">
              <div className="flex flex-wrap items-start justify-between gap-4 border-b-2 border-dashed border-[#111111]/45 pb-5">
                <div>
                  <p className="font-chip text-[10px] tracking-[0.18em] text-[#111111]/65">
                    INTERVIEW PASS · {PNM_SCHEDULER_CONFIG.hostLabel.toUpperCase()}
                  </p>
                  <h2
                    className="mt-1 font-display text-[clamp(2rem,3.6vw,3.1rem)] font-extrabold uppercase leading-[0.9] tracking-[-0.03em] text-[#111111]"
                    style={{ fontVariationSettings: '"wdth" 75' }}
                  >
                    {savedBooking.lastModifiedAt !== savedBooking.bookedAt
                      ? "Interview Rescheduled"
                      : "Slot Punched In"}
                  </h2>
                  <p className="mt-1.5 text-sm text-[#111111]/75">
                    Need to change your slot? You can reschedule anytime while bookings remain open.
                  </p>
                </div>
                <span className={`${styles.stampIn} inline-block border-4 border-[#FF5A1F] px-4 py-2 font-chip text-sm font-bold tracking-[0.2em] text-[#FF5A1F]`}>
                  BOOKED
                </span>
              </div>

              <div className="mt-6 grid gap-6 md:grid-cols-[minmax(0,1fr)_auto]">
                <dl className="grid gap-5 sm:grid-cols-2">
                  <div>
                    <dt className="font-chip text-[10px] tracking-[0.18em] text-[#111111]/60">PASS CODE</dt>
                    <dd className="mt-1 font-chip text-xl tracking-[0.12em] text-[#111111]">{savedBooking.bookingCode}</dd>
                  </div>
                  <div>
                    <dt className="font-chip text-[10px] tracking-[0.18em] text-[#111111]/60">DATE</dt>
                    <dd className="mt-1 text-base font-bold text-[#111111]">{formatReadableDate(savedBooking.dateKey)}</dd>
                  </div>
                  <div>
                    <dt className="font-chip text-[10px] tracking-[0.18em] text-[#111111]/60">TIME &amp; DURATION</dt>
                    <dd className="mt-1 text-base font-bold text-[#111111]">
                      {formatSlotTime12h(savedBooking.slotTime)} · {PNM_SCHEDULER_CONFIG.durationMinutes} min ({savedBooking.timezone})
                    </dd>
                  </div>
                  <div>
                    <dt className="font-chip text-[10px] tracking-[0.18em] text-[#111111]/60">FORMAT &amp; VENUE</dt>
                    <dd className="mt-1 text-base font-bold text-[#111111]">
                      {savedBooking.format === "in-person" ? "In-Person" : "Online"} · {bookedLocation}
                    </dd>
                  </div>
                  <div>
                    <dt className="font-chip text-[10px] tracking-[0.18em] text-[#111111]/60">CANDIDATE</dt>
                    <dd className="mt-1 text-sm font-semibold text-[#111111]">
                      {savedBooking.name} · {savedBooking.email}
                      {savedBooking.phone ? ` · +91 ${savedBooking.phone}` : ""}
                    </dd>
                  </div>
                  {savedBooking.portfolioUrl && (
                    <div>
                      <dt className="font-chip text-[10px] tracking-[0.18em] text-[#111111]/60">PORTFOLIO / LINK</dt>
                      <dd className="mt-1">
                        <a
                          href={savedBooking.portfolioUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="break-all text-sm font-bold text-[#B83507] underline underline-offset-4"
                        >
                          {savedBooking.portfolioUrl} ↗
                        </a>
                      </dd>
                    </div>
                  )}
                </dl>

                <div className="flex flex-col items-center justify-center border-2 border-[#111111] bg-[#FFEBE3] px-5 py-4">
                  <div className="flex h-16 items-end gap-[3px]" aria-hidden="true">
                    {[3, 1, 2, 3, 1, 1, 2, 4, 1, 2, 1, 3, 2, 1, 4, 1, 2].map((w, i) => (
                      <span key={i} className="h-full bg-[#111111]" style={{ width: `${w * 2}px` }} />
                    ))}
                  </div>
                  <p className="mt-2 font-chip text-[10px] tracking-[0.16em] text-[#111111]">
                    {savedBooking.bookingCode}
                  </p>
                </div>
              </div>

              <div className="mt-7 flex flex-wrap items-center gap-3 border-t-2 border-[#111111] pt-5">
                <button
                  type="button"
                  onClick={() => downloadIcsFile(savedBooking)}
                  className="cursor-pointer border-2 border-[#111111] bg-[#FF5A1F] px-5 py-2.5 font-chip text-xs tracking-[0.15em] text-[#FAF6F3] shadow-[3px_3px_0_#111111] transition-transform hover:-translate-y-0.5"
                >
                  DOWNLOAD .ICS FILE
                </button>
                <a
                  href={googleCalUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="border-2 border-[#111111] bg-[#F7DE55] px-5 py-2.5 font-chip text-xs tracking-[0.15em] text-[#111111] shadow-[3px_3px_0_#111111] transition-transform hover:-translate-y-0.5"
                >
                  ADD TO GOOGLE CAL ↗
                </a>
                {session.canWrite && (
                  <button
                    type="button"
                    onClick={handleReschedule}
                    className="cursor-pointer border-2 border-[#111111] bg-[#FAF6F3] px-5 py-2.5 font-chip text-xs tracking-[0.15em] text-[#111111] hover:bg-[#111111] hover:text-[#FAF6F3]"
                  >
                    RESCHEDULE
                  </button>
                )}
              </div>
            </div>
          </div>
        ) : session.canWrite ? (
          <div className="relative border-2 border-[#111111] bg-[#F7F3EA] shadow-[8px_10px_0_#111111]">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-[#111111] bg-[#18181B] px-5 py-3.5 text-[#FAF6F3]">
              <div className="flex items-center gap-3">
                <span className="inline-block size-3 border border-[#FAF6F3] bg-[#FF5A1F]" aria-hidden="true" />
                <span className="font-chip text-xs tracking-[0.18em]">
                  {isRescheduling ? "RESCHEDULE INTERVIEW" : "BOOK YOUR INTERVIEW"}
                </span>
              </div>
              <span className="font-chip text-[10px] tracking-[0.16em] text-[#F7DE55]">
                {PNM_SCHEDULER_CONFIG.defaultTimezone}
              </span>
            </div>

            <div className="grid lg:grid-cols-[270px_minmax(0,1fr)_310px]">
              <aside className="flex flex-col gap-5 border-b-2 border-[#111111] bg-[#FFEBE3]/55 p-5 lg:border-b-0 lg:border-r-2">
                <div>
                  <p className="font-chip text-[10px] tracking-[0.2em] text-[#B83507]">
                    ROUND 2 · LIVE PANEL
                  </p>
                  <h2
                    className="mt-1 font-display text-3xl font-extrabold uppercase leading-[0.9] tracking-[-0.025em] text-[#111111]"
                    style={{ fontVariationSettings: '"wdth" 75' }}
                  >
                    {isRescheduling ? "Pick New Slot" : "Book Your Slot"}
                  </h2>
                  <p className="mt-2 text-sm leading-snug text-[#111111]/80">
                    {PNM_SCHEDULER_CONFIG.hostLabel}. Choose any open date and time that works with your classes.
                  </p>
                </div>

                <dl className="space-y-2.5 border-y-2 border-dashed border-[#111111]/35 py-3.5 text-sm">
                  <div className="flex items-center justify-between gap-2">
                    <dt className="font-chip text-[10px] tracking-[0.14em] text-[#111111]/65">DURATION</dt>
                    <dd className="font-bold text-[#111111]">{PNM_SCHEDULER_CONFIG.durationMinutes} min</dd>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <dt className="font-chip text-[10px] tracking-[0.14em] text-[#111111]/65">WINDOW</dt>
                    <dd className="font-bold text-[#111111]">Next {PNM_SCHEDULER_CONFIG.bookingWindowDays} days</dd>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <dt className="font-chip text-[10px] tracking-[0.14em] text-[#111111]/65">TIMEZONE</dt>
                    <dd className="font-bold text-[#111111]">IST</dd>
                  </div>
                </dl>

                <div>
                  <p className="font-chip text-[10px] tracking-[0.18em] text-[#111111]/70">
                    INTERVIEW FORMAT
                  </p>
                  <div className="mt-2 grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        getDriveSound().tick();
                        setFormat("in-person");
                      }}
                      className={`cursor-pointer border-2 border-[#111111] px-2.5 py-2 font-chip text-[10px] tracking-[0.1em] ${
                        format === "in-person"
                          ? "bg-[#111111] text-[#F7DE55]"
                          : "bg-[#FAF6F3] text-[#111111] hover:bg-[#F7DE55]"
                      }`}
                    >
                      IN-PERSON
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        getDriveSound().tick();
                        setFormat("online");
                      }}
                      className={`cursor-pointer border-2 border-[#111111] px-2.5 py-2 font-chip text-[10px] tracking-[0.1em] ${
                        format === "online"
                          ? "bg-[#111111] text-[#F7DE55]"
                          : "bg-[#FAF6F3] text-[#111111] hover:bg-[#F7DE55]"
                      }`}
                    >
                      GOOGLE MEET
                    </button>
                  </div>
                  <p className="mt-2 text-xs font-semibold text-[#111111]/80">
                    {format === "in-person"
                      ? PNM_SCHEDULER_CONFIG.locationInPerson
                      : PNM_SCHEDULER_CONFIG.locationOnline}
                  </p>
                </div>

                <div className="mt-auto border-2 border-[#111111] bg-[#FAF6F3] p-3">
                  <p className="font-chip text-[9px] tracking-[0.16em] text-[#111111]/60">SELECTED</p>
                  <p className="mt-1 text-sm font-bold text-[#111111]">
                    {selectedDateKey ? formatReadableDate(selectedDateKey) : "Pick a date"}
                  </p>
                  <p className="mt-0.5 font-chip text-xs text-[#FF5A1F]">
                    {selectedSlot ? formatSlotTime12h(selectedSlot) : "NO TIME PICKED"}
                  </p>
                </div>

                {isRescheduling && (
                  <button
                    type="button"
                    onClick={() => setShowTicket(true)}
                    className="cursor-pointer border-2 border-[#111111] bg-[#FAF6F3] px-3 py-2 font-chip text-[10px] tracking-[0.12em] hover:bg-[#F7DE55]"
                  >
                    KEEP CURRENT SLOT
                  </button>
                )}
              </aside>

              <div className="p-5 md:p-6">
                {step === "pick" ? (
                  <div>
                    <div className="flex items-center justify-between gap-2 pb-4">
                      <h3
                        className="font-display text-2xl font-extrabold uppercase tracking-[-0.02em] text-[#111111]"
                        style={{ fontVariationSettings: '"wdth" 80' }}
                      >
                        {monthLabel}
                      </h3>
                      <div className="flex gap-1.5">
                        <button
                          type="button"
                          disabled={!canGoPrevMonth}
                          onClick={() => changeMonth(-1)}
                          aria-label="Previous month"
                          className="cursor-pointer border-2 border-[#111111] bg-[#FAF6F3] px-3 py-1.5 font-chip text-xs text-[#111111] hover:bg-[#F7DE55] disabled:cursor-not-allowed disabled:opacity-30"
                        >
                          ←
                        </button>
                        <button
                          type="button"
                          disabled={!canGoNextMonth}
                          onClick={() => changeMonth(1)}
                          aria-label="Next month"
                          className="cursor-pointer border-2 border-[#111111] bg-[#FAF6F3] px-3 py-1.5 font-chip text-xs text-[#111111] hover:bg-[#F7DE55] disabled:cursor-not-allowed disabled:opacity-30"
                        >
                          →
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-7 gap-1.5 pb-2 text-center font-chip text-[10px] tracking-[0.12em] text-[#111111]/60">
                      {WEEKDAYS.map((wd) => (
                        <div key={wd}>{wd}</div>
                      ))}
                    </div>

                    <div className="grid grid-cols-7 gap-1.5" role="grid" aria-label={`Dates for ${monthLabel}`}>
                      {calendarCells.map((cell, idx) => {
                        if (!cell) {
                          return <div key={`empty-${idx}`} aria-hidden="true" className="aspect-square" />;
                        }
                        const key = dateKeyFromDate(cell);
                        const selectable = isDateSelectable(cell);
                        const isSelected = key === selectedDateKey;
                        const openCount = selectable
                          ? getAvailableSlots(key).filter((s) => !s.booked).length
                          : 0;

                        return (
                          <button
                            key={key}
                            type="button"
                            disabled={!selectable}
                            aria-pressed={isSelected}
                            aria-label={`${formatReadableDate(key)}${selectable ? `, ${openCount} slots open` : ", unavailable"}`}
                            onClick={() => {
                              getDriveSound().tick();
                              setSelectedDateKey(key);
                              setSelectedSlot(null);
                            }}
                            className={`relative flex aspect-square flex-col items-center justify-center border-2 transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF5A1F] ${
                              isSelected
                                ? "-translate-y-0.5 cursor-pointer border-[#111111] bg-[#FF5A1F] text-[#FAF6F3] shadow-[3px_3px_0_#111111]"
                                : selectable
                                  ? "cursor-pointer border-[#111111] bg-[#FAF6F3] text-[#111111] hover:-translate-y-0.5 hover:bg-[#F7DE55]"
                                  : `${styles.bookedHatch} cursor-not-allowed border-[#111111]/20 bg-[#EEE6D8]/70 text-[#111111]/35`
                            }`}
                          >
                            <span className="font-display text-base font-extrabold sm:text-lg">
                              {cell.getDate()}
                            </span>
                            {selectable && (
                              <span aria-hidden="true" className="mt-1 flex gap-0.5">
                                {Array.from({ length: Math.min(3, Math.ceil(openCount / 4)) }, (_, i) => (
                                  <span
                                    key={i}
                                    className="size-1.5 rounded-full"
                                    style={{ backgroundColor: isSelected ? "#F7DE55" : "#FF5A1F" }}
                                  />
                                ))}
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>

                    <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-dashed border-[#111111]/35 pt-3.5 text-[11px] text-[#111111]/70">
                      <div className="flex items-center gap-4">
                        <span className="flex items-center gap-1.5">
                          <span className="inline-block size-3 border-2 border-[#111111] bg-[#FAF6F3]" />
                          Open
                        </span>
                        <span className="flex items-center gap-1.5">
                          <span className="inline-block size-3 border-2 border-[#111111] bg-[#FF5A1F]" />
                          Selected
                        </span>
                        <span className="flex items-center gap-1.5">
                          <span className={`${styles.bookedHatch} inline-block size-3 border border-[#111111]/30`} />
                          Closed
                        </span>
                      </div>
                      <span className="font-marker text-sm text-[#B83507]">
                        Sundays are off
                      </span>
                    </div>
                  </div>
                ) : (
                  <form id="pnm-booking-form" onSubmit={handleConfirm} noValidate className="space-y-4">
                    <div className="flex items-center justify-between border-b-2 border-dashed border-[#111111]/35 pb-3">
                      <div>
                        <p className="font-chip text-[10px] tracking-[0.18em] text-[#FF5A1F]">
                          STEP 2 OF 2
                        </p>
                        <h3 className="font-display text-2xl font-extrabold uppercase text-[#111111]">
                          Your Details
                        </h3>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          getDriveSound().tick();
                          setStep("pick");
                        }}
                        className="cursor-pointer border-2 border-[#111111] bg-[#FAF6F3] px-3 py-1.5 font-chip text-[10px] tracking-[0.12em] hover:bg-[#F7DE55]"
                      >
                        ← CALENDAR
                      </button>
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                      <div>
                        <label htmlFor="pnm-name" className="font-chip text-[10px] tracking-[0.16em]">
                          FULL NAME *
                        </label>
                        <input
                          id="pnm-name"
                          type="text"
                          required
                          value={name}
                          onChange={(e) => setName(e.target.value)}
                          placeholder="Your name"
                          className="mt-1.5 w-full border-2 border-[#111111] bg-white px-3.5 py-2.5 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF5A1F]"
                        />
                      </div>
                      <div>
                        <label htmlFor="pnm-phone" className="font-chip text-[10px] tracking-[0.16em]">
                          WHATSAPP / MOBILE
                        </label>
                        <input
                          id="pnm-phone"
                          type="tel"
                          value={phone}
                          onChange={(e) => setPhone(e.target.value)}
                          placeholder="10-digit mobile"
                          className="mt-1.5 w-full border-2 border-[#111111] bg-white px-3.5 py-2.5 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF5A1F]"
                        />
                      </div>
                    </div>

                    <div>
                      <label htmlFor="pnm-email" className="font-chip text-[10px] tracking-[0.16em]">
                        EMAIL ADDRESS *
                      </label>
                      <input
                        id="pnm-email"
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="you@vitstudent.ac.in"
                        className="mt-1.5 w-full border-2 border-[#111111] bg-white px-3.5 py-2.5 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF5A1F]"
                      />
                      {email.trim() && validateEmail(email).ok && !validateEmail(email).isVit && (
                        <p className="mt-1 text-xs text-[#B83507]">
                          Tip: use your @vitstudent.ac.in address so the panel can match your enrollment.
                        </p>
                      )}
                    </div>

                    <div>
                      <label htmlFor="pnm-portfolio" className="font-chip text-[10px] tracking-[0.16em]">
                        OPTIONAL WORK / DRIVE / REEL LINK
                      </label>
                      <input
                        id="pnm-portfolio"
                        type="url"
                        value={portfolioUrl}
                        onChange={(e) => setPortfolioUrl(e.target.value)}
                        placeholder="https://drive.google.com/... or https://instagram.com/..."
                        className="mt-1.5 w-full border-2 border-[#111111] bg-white px-3.5 py-2.5 text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF5A1F]"
                      />
                    </div>

                    <div>
                      <label htmlFor="pnm-notes" className="font-chip text-[10px] tracking-[0.16em]">
                        NOTE FOR THE PANEL (OPTIONAL)
                      </label>
                      <textarea
                        id="pnm-notes"
                        rows={2}
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                        placeholder={CONFIG.notesPlaceholder}
                        className={`${styles.ruledCard} mt-1.5 w-full border-2 border-[#111111] px-3.5 py-2 text-sm`}
                      />
                    </div>

                    {formError && (
                      <p role="alert" className="border-2 border-[#D7261E] bg-[#FEF2F2] px-3.5 py-2 text-xs font-bold text-[#991B1B]">
                        {formError}
                      </p>
                    )}

                    <button
                      type="submit"
                      disabled={punching}
                      className="w-full cursor-pointer border-2 border-[#111111] bg-[#111111] px-6 py-3.5 font-chip text-xs tracking-[0.18em] text-[#FAF6F3] shadow-[5px_5px_0_#FF5A1F] transition-transform hover:-translate-y-0.5 active:translate-x-[3px] active:translate-y-[3px] active:shadow-none disabled:cursor-wait disabled:opacity-70"
                    >
                      {punching
                        ? "CONFIRMING..."
                        : isRescheduling
                          ? "UPDATE INTERVIEW SLOT →"
                          : "CONFIRM INTERVIEW SLOT →"}
                    </button>
                  </form>
                )}
              </div>

              <div className="flex flex-col border-t-2 border-[#111111] bg-[#FAF6F3] p-5 lg:border-l-2 lg:border-t-0">
                <p className="font-chip text-[10px] tracking-[0.18em] text-[#111111]/65">
                  AVAILABLE SLOTS
                </p>
                <p className="mt-1 font-display text-lg font-extrabold text-[#111111]">
                  {selectedDateKey ? formatReadableDate(selectedDateKey) : "Select a date"}
                </p>

                <div className="mt-4 grid grid-cols-2 gap-2" role="group" aria-label="Interview time slots">
                  {slotsForDay.map(({ time, booked }) => {
                    const active = selectedSlot === time;
                    return (
                      <button
                        key={time}
                        type="button"
                        disabled={booked}
                        aria-pressed={active}
                        onClick={() => {
                          getDriveSound().tick();
                          setSelectedSlot(time);
                        }}
                        className={`border-2 px-2 py-2.5 text-center font-chip text-[11px] tracking-[0.06em] transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF5A1F] ${
                          booked
                            ? `${styles.bookedHatch} cursor-not-allowed border-[#111111]/25 bg-[#EEE6D8] text-[#111111]/40 line-through`
                            : active
                              ? "-translate-y-0.5 cursor-pointer border-[#111111] bg-[#111111] text-[#F7DE55] shadow-[3px_3px_0_#FF5A1F]"
                              : "cursor-pointer border-[#111111] bg-[#F7F3EA] text-[#111111] hover:-translate-y-0.5 hover:bg-[#F7DE55]"
                        }`}
                      >
                        {formatSlotTime12h(time)}
                      </button>
                    );
                  })}
                </div>

                {step === "pick" && (
                  <button
                    type="button"
                    disabled={!selectedDateKey || !selectedSlot}
                    onClick={() => {
                      getDriveSound().tick();
                      setStep("details");
                    }}
                    className="mt-5 w-full cursor-pointer border-2 border-[#111111] bg-[#FF5A1F] px-4 py-3 font-chip text-xs tracking-[0.16em] text-[#FAF6F3] shadow-[4px_4px_0_#111111] transition-transform hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:bg-[#D4CFC2] disabled:text-[#111111]/45 disabled:shadow-none"
                  >
                    {selectedSlot ? `CONTINUE · ${formatSlotTime12h(selectedSlot)} →` : "PICK A TIME SLOT"}
                  </button>
                )}

                <p className="mt-auto pt-5 text-[11px] leading-snug text-[#111111]/55">
                  All times are shown in {PNM_SCHEDULER_CONFIG.defaultTimezone}. Arrive 5 minutes early.
                </p>
              </div>
            </div>
          </div>
        ) : null}
      </div>
    </section>
  );
}

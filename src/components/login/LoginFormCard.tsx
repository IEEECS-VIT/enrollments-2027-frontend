"use client";

import { useState } from "react";
import type { FormEvent } from "react";
import {
  ArrowRightIcon,
  EyeIcon,
  EyeOffIcon,
  GoogleGIcon,
  LockOutlineIcon,
  UserOutlineIcon,
} from "@/components/common";
import { LOGIN_CARD_BOUNDS } from "@/lib/siteConfig";

export function LoginFormCard() {
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!identifier.trim() || !password) {
      setStatusMessage("Enter your registration number or email and password.");
      return;
    }
    setStatusMessage("Credentials validated. Portal sign-in will connect soon.");
  };

  const handleForgotPassword = () => {
    setStatusMessage("Use VIT Institute SSO or contact IEEE-CS to reset access.");
  };

  const handleInstituteSso = () => {
    setStatusMessage("Institute SSO authentication will connect to the portal soon.");
  };

  return (
    <div
      style={{
        ...LOGIN_CARD_BOUNDS,
        containerType: "inline-size",
      }}
      className="absolute z-10 flex flex-col bg-[#FCF9F4] p-[2.8cqw]"
    >
      <div className="flex flex-1 flex-col overflow-hidden rounded-[2.2cqw] bg-[#FCF9F4]">
        <div className="flex h-[7.6cqw] shrink-0 items-center justify-end gap-[3cqw] rounded-[2cqw] bg-[#FDDB1B] px-[3.6cqw]">
          <span
            aria-hidden="true"
            className="h-[0.4cqw] w-[2.6cqw] translate-y-[1cqw] bg-[#111111]"
          />
          <span
            aria-hidden="true"
            className="h-[2.4cqw] w-[2.4cqw] border-[0.36cqw] border-[#111111]"
          />
          <span
            aria-hidden="true"
            className="inline-flex h-[3cqw] w-[3cqw] items-center justify-center text-[#111111]"
          >
            <svg
              viewBox="0 0 16 16"
              fill="none"
              stroke="currentColor"
              strokeWidth={1.8}
              className="h-[2.6cqw] w-[2.6cqw]"
              aria-hidden="true"
            >
              <path d="M3 3L13 13" />
              <path d="M13 3L3 13" />
            </svg>
          </span>
        </div>

        <form
          onSubmit={handleSubmit}
          noValidate
          className="flex flex-1 flex-col justify-between px-[4.2cqw] pt-[3.4cqw] pb-[1.8cqw]"
        >
          <div className="flex flex-col gap-[3cqw]">
            <label className="flex h-[9.8cqw] items-center gap-[3cqw] rounded-[2cqw] border-[0.35cqw] border-[#111111] bg-[#FAF8F6] px-[3.4cqw] focus-within:bg-white focus-within:ring-2 focus-within:ring-[#FDDB1B]">
              <UserOutlineIcon className="h-[4.2cqw] w-[4.2cqw] shrink-0 text-[#111111]" />
              <input
                type="text"
                name="identifier"
                value={identifier}
                onChange={(event) => {
                  setIdentifier(event.target.value);
                  if (statusMessage) setStatusMessage(null);
                }}
                placeholder="Registration No. / Email"
                autoComplete="username"
                aria-label="Registration Number or Email"
                className="w-full bg-transparent font-mono text-[3.2cqw] text-[#111111] placeholder:text-[#76736E] focus:outline-none"
              />
            </label>

            <label className="flex h-[9.8cqw] items-center gap-[3cqw] rounded-[2cqw] border-[0.35cqw] border-[#111111] bg-[#FAF8F6] px-[3.4cqw] focus-within:bg-white focus-within:ring-2 focus-within:ring-[#FDDB1B]">
              <LockOutlineIcon className="h-[4.2cqw] w-[4.2cqw] shrink-0 text-[#111111]" />
              <input
                type={showPassword ? "text" : "password"}
                name="password"
                value={password}
                onChange={(event) => {
                  setPassword(event.target.value);
                  if (statusMessage) setStatusMessage(null);
                }}
                placeholder="Password"
                autoComplete="current-password"
                aria-label="Password"
                className="w-full bg-transparent font-mono text-[3.2cqw] text-[#111111] placeholder:text-[#76736E] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="inline-flex shrink-0 cursor-pointer items-center justify-center text-[#111111] transition-opacity hover:opacity-70 focus-visible:outline-2 focus-visible:outline-[#111111]"
              >
                {showPassword ? (
                  <EyeIcon className="h-[4.2cqw] w-[4.2cqw]" />
                ) : (
                  <EyeOffIcon className="h-[4.2cqw] w-[4.2cqw]" />
                )}
              </button>
            </label>

            <div className="flex items-center justify-between pt-[0.3cqw]">
              <label className="inline-flex cursor-pointer items-center gap-[2cqw] font-mono text-[3cqw] font-medium text-[#111111]">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(event) => setRememberMe(event.target.checked)}
                  className="h-[3.4cqw] w-[3.4cqw] cursor-pointer appearance-none rounded-[0.6cqw] border-[0.35cqw] border-[#111111] bg-white checked:bg-[#FDDB1B] checked:bg-[url('data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2016%2016%22%20fill%3D%22none%22%20stroke%3D%22%23111111%22%20stroke-width%3D%222.5%22%3E%3Cpath%20d%3D%22M3%208.5L6.5%2012L13%204.5%22%2F%3E%3C%2Fsvg%3E')] checked:bg-center checked:bg-no-repeat focus-visible:outline-2 focus-visible:outline-[#111111]"
                />
                <span>Remember me</span>
              </label>

              <button
                type="button"
                onClick={handleForgotPassword}
                className="cursor-pointer font-mono text-[3cqw] font-medium text-[#111111] underline underline-offset-[0.6cqw] transition-opacity hover:opacity-70 focus-visible:outline-2 focus-visible:outline-[#111111]"
              >
                Forgot Password?
              </button>
            </div>
          </div>

          <button
            type="submit"
            className="relative flex h-[10.4cqw] w-full cursor-pointer items-center justify-center rounded-[2.2cqw] border-[0.36cqw] border-[#111111] bg-[#FDDB1B] px-[4cqw] font-mono text-[4.3cqw] font-semibold tracking-[0.06em] text-[#111111] shadow-[0.75cqw_0.85cqw_0_#111111] transition-all duration-150 hover:bg-[#F5D012] active:translate-x-[0.35cqw] active:translate-y-[0.4cqw] active:shadow-[0.35cqw_0.4cqw_0_#111111] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#111111]"
          >
            <span>LOGIN</span>
            <ArrowRightIcon className="absolute right-[4cqw] h-[4.6cqw] w-[4.6cqw]" />
          </button>

          <div className="flex items-center gap-[3.2cqw]">
            <span className="h-[0.25cqw] flex-1 bg-[#111111]/45" />
            <span className="font-mono text-[3cqw] font-semibold tracking-[0.08em] text-[#111111]">
              OR
            </span>
            <span className="h-[0.25cqw] flex-1 bg-[#111111]/45" />
          </div>

          <button
            type="button"
            onClick={handleInstituteSso}
            className="flex h-[9.6cqw] w-full cursor-pointer items-center justify-center gap-[2.6cqw] rounded-[2cqw] border-[0.35cqw] border-[#111111] bg-[#FAF8F6] px-[3.4cqw] font-mono text-[3.2cqw] font-medium text-[#111111] transition-colors hover:bg-white focus-visible:outline-2 focus-visible:outline-[#111111]"
          >
            <GoogleGIcon className="h-[4.1cqw] w-[4.1cqw] shrink-0" />
            <span>Sign in with Google</span>
          </button>

          <p
            role="status"
            aria-live="polite"
            className="min-h-[2.8cqw] text-center font-mono text-[2.4cqw] leading-tight text-[#111111]"
          >
            {statusMessage ?? ""}
          </p>
        </form>
      </div>
    </div>
  );
}

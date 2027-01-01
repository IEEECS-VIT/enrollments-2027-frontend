"use client";

import { useState, type FormEvent } from "react";

export function HackerRankUsernameForm({ profileUsername, onConfirm }: {
  profileUsername: string;
  onConfirm: () => void;
}) {
  const [username, setUsername] = useState(profileUsername);
  const [confirmed, setConfirmed] = useState(false);
  const [inputError, setInputError] = useState("");

  function confirm(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = username.trim();
    if (!/^[\w.-]{1,100}$/.test(value)) {
      setInputError(value
        ? "Use up to 100 letters, numbers, underscores, periods, or hyphens."
        : "Enter your HackerRank username.");
      return;
    }
    setUsername(value);
    setConfirmed(true);
    setInputError("");
    onConfirm();
  }

  return (
    <form onSubmit={save} noValidate className="max-w-xl space-y-3">
      <label htmlFor="cc-hackerrank-username" className="block font-display text-sm font-bold text-[#111111]">
        HackerRank username (user ID)
      </label>
      <input
        id="cc-hackerrank-username"
        name="hackerrankUsername"
        type="text"
        required
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck={false}
        value={username}
        readOnly={confirmed}
        aria-invalid={Boolean(inputError)}
        aria-describedby={inputError ? "cc-hackerrank-hint cc-hackerrank-error" : "cc-hackerrank-hint"}
        onChange={(event) => {
          setUsername(event.target.value);
          setConfirmed(false);
          setInputError("");
        }}
        className="w-full border-2 border-[#111111] bg-white px-4 py-3.5 text-base font-semibold text-[#111111] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5B3DF5] aria-invalid:border-[#D7261E]"
      />
      <p id="cc-hackerrank-hint" className="text-sm text-[#111111]/75">
        Check the username from your profile. Edit it if your HackerRank username differs, then confirm it.
      </p>
      {inputError && <p id="cc-hackerrank-error" role="alert" className="text-sm font-semibold text-[#991B1B]">{inputError}</p>}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
        <button
          type="submit"
          disabled={confirmed}
          className="cursor-pointer border-2 border-[#111111] bg-[#111111] px-5 py-3 font-display text-sm font-bold text-[#FAF6F3] shadow-[5px_5px_0_#5B3DF5] enabled:hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#5B3DF5] disabled:cursor-default disabled:opacity-70"
        >
          {confirmed ? "Username confirmed" : "Confirm HackerRank username"}
        </button>
        <p role="status" className="text-sm font-semibold text-[#14532D]">
          {confirmed ? "Username confirmed" : ""}
        </p>
      </div>
    </form>
  );
}

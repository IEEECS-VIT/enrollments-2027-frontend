import { useState, type ReactNode } from "react";
import { formatTime, PlayPause, useMusic } from "@/components/common/IpodPlayer";
import { PLAYLIST } from "@/lib/music";
import s from "./rounds.module.css";

export function Briefing({ title, details, children }: {
  title: string;
  details: string;
  children: ReactNode;
}) {
  const music = useMusic();
  const [liked, setLiked] = useState<number[]>([]);
  const track = PLAYLIST[music.index];
  const favorite = liked.includes(music.index);
  const duration = Number.isFinite(music.duration) ? music.duration : 0;
  return <>
    <div className={s.album}>
      <div className={s.sleeve} aria-hidden="true"><div data-spinning={music.playing} /></div>
      <div>
        <p>{details}</p>
        <h2>{title}</h2>
        <span>IEEE-CS Assessment Briefing · Track {String(music.index + 1).padStart(2, "0")} of {String(PLAYLIST.length).padStart(2, "0")}</span>
      </div>
      <div className={s.tools}>
        <button type="button" aria-label="Favorite track for this session" aria-pressed={favorite}
          onClick={() => setLiked(favorite ? liked.filter(i => i !== music.index) : [...liked, music.index])}>
          <svg aria-hidden="true" viewBox="0 0 24 24" fill={favorite ? "#ed548a" : "none"} stroke="currentColor" strokeWidth="2.5">
            <path d="M12 20 4 12C-1 6 7 1 12 7c5-6 13-1 8 5Z"/>
          </svg>
        </button>
        <button type="button" aria-label="Open playlist" onClick={music.openPlaylist}>•••</button>
      </div>
    </div>
    {children}
    <div className={s.player}>
      <input aria-label="Song position" type="range" min={0} max={duration || 1} step="0.1"
        disabled={!duration} value={duration ? music.time : 0} onChange={e => music.seek(e.target.valueAsNumber)}
        style={{ background: "linear-gradient(to right,#161513 " + (duration ? 100 * music.time / duration : 0) + "%,#ccc5b8 0)" }} />
      <div className={s.times}>
        <span>{formatTime(music.time)}</span>
        <span>{music.failed ? "Track unavailable · Try next" : track?.title}</span>
        <span>{duration ? formatTime(duration) : "–:––"}</span>
      </div>
      <div className={s.transport}>
        <button type="button" aria-label="Play a random track" onClick={() => music.skip(1 + Math.floor(Math.random() * Math.max(1, PLAYLIST.length - 1)))}>
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M3 5h3l3 4m-6 10h3L17 5h4m-4-4 4 4-4 4m-3 6 3 4h4m-4-4 4 4-4 4"/></svg>
        </button>
        <button type="button" aria-label="Previous song" onClick={() => music.skip(-1)}>
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor"><path d="M2 3h3v18H2zM21 3 6 12l15 9z"/></svg>
        </button>
        <button type="button" className={s.play} aria-label={music.playing ? "Pause music" : "Play music"} onClick={music.toggle}>
          <PlayPause playing={music.playing} />
        </button>
        <button type="button" aria-label="Next song" onClick={() => music.skip(1)}>
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor"><path d="M19 3h3v18h-3zM3 3l15 9-15 9z"/></svg>
        </button>
        <button type="button" aria-label="Repeat song" aria-pressed={music.repeat} onClick={music.toggleRepeat}>
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M3 11V8q0-3 3-3h14m-4-4 4 4-4 4m5 4v3q0 3-3 3H4m4-4-4 4 4 4"/></svg>
        </button>
      </div>
    </div>
  </>;
}

// Strict regex validators for Round 2 Tech & Design link submissions.

export type LinkValidationResult<T> =
  | { ok: true; data: T }
  | { ok: false; reason: string; hint?: string };

export interface ParsedGithubRepo {
  owner: string;
  repo: string;
  normalizedUrl: string;
}

export interface ParsedFigmaLink {
  kind: "DESIGN" | "FILE" | "PROTO" | "BOARD" | "SLIDES" | "COMMUNITY";
  fileKey: string;
  title: string | null;
  normalizedUrl: string;
}

export type OtherLinkKind =
  | "DRIVE"
  | "DOCS"
  | "VIDEO"
  | "DEMO"
  | "COLAB"
  | "KAGGLE"
  | "NOTION"
  | "BEHANCE"
  | "DRIBBBLE"
  | "PDF"
  | "GITHUB"
  | "FIGMA"
  | "LINK";

const GITHUB_RESERVED_OWNERS = new Set([
  "about",
  "apps",
  "blog",
  "codespaces",
  "collections",
  "contact",
  "copilot",
  "customer-stories",
  "dashboard",
  "enterprise",
  "events",
  "explore",
  "features",
  "gist",
  "issues",
  "join",
  "login",
  "logout",
  "marketplace",
  "new",
  "notifications",
  "orgs",
  "organizations",
  "pricing",
  "pulls",
  "readme",
  "search",
  "security",
  "settings",
  "signup",
  "site",
  "sponsors",
  "team",
  "topics",
  "trending",
]);

export const GITHUB_REPO_REGEX =
  /^(?:https?:\/\/)?(?:www\.)?github\.com\/([A-Za-z0-9](?:[A-Za-z0-9-]{0,37}[A-Za-z0-9])?)\/([A-Za-z0-9._-]{1,100}?)(?:\.git)?\/?$/i;

const GITHUB_SUBPAGE_REGEX =
  /^(?:https?:\/\/)?(?:www\.)?github\.com\/([A-Za-z0-9-]+)\/([A-Za-z0-9._-]+)\/.+/i;

const FIGMA_URL_REGEX =
  /^(?:https?:\/\/)?(?:www\.)?figma\.com\/(design|file|proto|board|slides)\/([A-Za-z0-9]{10,128})(?:\/([^?#\s/]*))?(?:\?[^\s#]*)?(?:#[^\s]*)?$/i;

const FIGMA_COMMUNITY_REGEX =
  /^(?:https?:\/\/)?(?:www\.)?figma\.com\/community\/(file)\/([0-9]{8,30})(?:\/([^?#\s/]*))?(?:\?[^\s#]*)?(?:#[^\s]*)?$/i;

const GENERAL_HTTP_URL_REGEX =
  /^https?:\/\/([A-Za-z0-9-]+\.)+[A-Za-z]{2,}(?::\d{1,5})?(?:[/?#][^\s]*)?$/i;

export function validateGithubRepo(raw: string): LinkValidationResult<ParsedGithubRepo> {
  const value = raw.trim();
  if (!value) {
    return { ok: false, reason: "Paste your GitHub repository link." };
  }
  if (/\s/.test(value)) {
    return { ok: false, reason: "Remove spaces from the URL." };
  }
  if (/figma\.com/i.test(value)) {
    return {
      ok: false,
      reason: "That is a Figma link, not a GitHub repository.",
      hint: "Only github.com/owner/repo belongs here. Put extras in Other Links.",
    };
  }
  if (/drive\.google\.com|docs\.google\.com/i.test(value)) {
    return {
      ok: false,
      reason: "Google Drive links cannot go in the primary repo slot.",
      hint: "Move Drive links into Other Links below.",
    };
  }
  if (/gitlab\.com|bitbucket\.org|codeberg\.org/i.test(value)) {
    return {
      ok: false,
      reason: "Only GitHub repositories are accepted here.",
      hint: "Expected format: https://github.com/owner/repo",
    };
  }
  if (/github\.com/i.test(value) && GITHUB_SUBPAGE_REGEX.test(value)) {
    return {
      ok: false,
      reason: "Link the repository root, not a file, branch, or issue subpage.",
      hint: "Trim everything after github.com/owner/repo.",
    };
  }

  const match = GITHUB_REPO_REGEX.exec(value);
  if (!match) {
    if (/github\.com\/[A-Za-z0-9-]+\/?$/i.test(value)) {
      return {
        ok: false,
        reason: "Missing repository name after your username.",
        hint: "Expected format: https://github.com/owner/repo",
      };
    }
    return {
      ok: false,
      reason: "Not a valid GitHub repository URL.",
      hint: "Expected format: https://github.com/owner/repo",
    };
  }

  const [, owner, repo] = match;
  if (GITHUB_RESERVED_OWNERS.has(owner.toLowerCase())) {
    return {
      ok: false,
      reason: `"/${owner}" is a GitHub system path, not a user or org.`,
    };
  }
  if (repo === "." || repo === "..") {
    return { ok: false, reason: "Repository name cannot be '.' or '..'." };
  }

  return {
    ok: true,
    data: {
      owner,
      repo,
      normalizedUrl: `https://github.com/${owner}/${repo}`,
    },
  };
}

function decodeSlugTitle(slug: string | undefined): string | null {
  if (!slug) return null;
  try {
    const cleaned = decodeURIComponent(slug).replace(/[-_]+/g, " ").trim();
    return cleaned.length > 0 ? cleaned : null;
  } catch {
    return slug.replace(/[-_]+/g, " ").trim() || null;
  }
}

export function validateFigmaLink(raw: string): LinkValidationResult<ParsedFigmaLink> {
  const value = raw.trim();
  if (!value) {
    return { ok: false, reason: "Paste your Figma design, file, or prototype link." };
  }
  if (/\s/.test(value)) {
    return { ok: false, reason: "Remove spaces from the URL." };
  }
  if (/github\.com/i.test(value)) {
    return {
      ok: false,
      reason: "That is a GitHub link, not a Figma file.",
      hint: "Use the Design Figma slot for figma.com links only.",
    };
  }
  if (/drive\.google\.com|docs\.google\.com|youtu\.be|youtube\.com|vimeo\.com/i.test(value)) {
    return {
      ok: false,
      reason: "Drive and video links belong in Other Links below.",
      hint: "Primary slot accepts figma.com/design, /file, /proto, /board, or /slides.",
    };
  }
  if (/canva\.com|behance\.net|dribbble\.com|framer\.com/i.test(value)) {
    return {
      ok: false,
      reason: "Only Figma links are accepted in the primary slot.",
      hint: "Add Canva, Behance, or Framer links under Other Links below.",
    };
  }

  const standard = FIGMA_URL_REGEX.exec(value);
  if (standard) {
    const [, kindRaw, fileKey, slug] = standard;
    const normalized = /^https?:\/\//i.test(value) ? value : `https://${value}`;
    return {
      ok: true,
      data: {
        kind: kindRaw.toUpperCase() as ParsedFigmaLink["kind"],
        fileKey,
        title: decodeSlugTitle(slug),
        normalizedUrl: normalized,
      },
    };
  }

  const community = FIGMA_COMMUNITY_REGEX.exec(value);
  if (community) {
    const [, , fileKey, slug] = community;
    const normalized = /^https?:\/\//i.test(value) ? value : `https://${value}`;
    return {
      ok: true,
      data: {
        kind: "COMMUNITY",
        fileKey,
        title: decodeSlugTitle(slug),
        normalizedUrl: normalized,
      },
    };
  }

  return {
    ok: false,
    reason: "Not a valid Figma file or prototype URL.",
    hint: "Expected: https://www.figma.com/design/FILE_KEY/project-name",
  };
}

export function classifyOtherLink(url: string): OtherLinkKind {
  const lower = url.toLowerCase();
  if (/\.pdf(?:[?#]|$)/.test(lower)) return "PDF";
  if (/drive\.google\.com/.test(lower)) return "DRIVE";
  if (/docs\.google\.com/.test(lower)) return "DOCS";
  if (/colab\.research\.google\.com/.test(lower)) return "COLAB";
  if (/kaggle\.com/.test(lower)) return "KAGGLE";
  if (/youtube\.com|youtu\.be|vimeo\.com|loom\.com/.test(lower)) return "VIDEO";
  if (/notion\.so|notion\.site/.test(lower)) return "NOTION";
  if (/behance\.net/.test(lower)) return "BEHANCE";
  if (/dribbble\.com/.test(lower)) return "DRIBBBLE";
  if (/github\.com/.test(lower)) return "GITHUB";
  if (/figma\.com/.test(lower)) return "FIGMA";
  if (/vercel\.app|netlify\.app|pages\.dev|onrender\.com|github\.io|framer\.website/.test(lower)) return "DEMO";
  return "LINK";
}

export function validateOtherLink(raw: string): LinkValidationResult<{ normalizedUrl: string; kind: OtherLinkKind }> {
  const value = raw.trim();
  if (!value) {
    return { ok: false, reason: "Enter a URL or remove this row." };
  }
  const withScheme = /^https?:\/\//i.test(value)
    ? value
    : /^[a-z]+:\/\//i.test(value) || /^javascript:|^data:/i.test(value)
      ? value
      : `https://${value}`;

  if (!GENERAL_HTTP_URL_REGEX.test(withScheme)) {
    return { ok: false, reason: "Enter a valid http(s) URL (for example https://drive.google.com/...)." };
  }
  return {
    ok: true,
    data: {
      normalizedUrl: withScheme,
      kind: classifyOtherLink(withScheme),
    },
  };
}

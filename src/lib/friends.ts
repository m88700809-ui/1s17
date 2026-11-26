export const FRIENDS: readonly string[] = [
  "adem",
  "ouwais",
  "ni4al",
  "oussama",
  "dali",
  "ayoub",
  "yousef bel 7aj",
  "youssef sa3ada",
  "yassin sa3ada",
  "mo3taz",
  "moemen",
  "4iya",
  "rayen",
  "abd el 7a9",
  "hamza",
  "rayen darnaoui",
  "amen azzeli",
  "youssef char9i",
  "ghayeth",
  "mariam 4awadi",
  "ala",
  "layane",
  "kenza",
  "malek",
  "ritej",
  "mariam 7mid",
  "razan",
  "mariam z3alk",
];

export type ElementType =
  | "fire"
  | "grass"
  | "water"
  | "lightning"
  | "psychic"
  | "fighting"
  | "dragon";

export interface CardPalette {
  type: ElementType;
  typeLabel: string;
  weakness: ElementType;
  cardBg: string;
  cardAccent: string;
  tile: string;
  sun: string;
  dot: string;
  badgeBg: string;
  badgeFg: string;
}

export const PALETTES: readonly CardPalette[] = [
  {
    type: "fire",
    typeLabel: "Fire",
    weakness: "water",
    cardBg: "linear-gradient(155deg, #f9e0d2 0%, #f1bfa6 55%, #e8a789 100%)",
    cardAccent: "#c24b2e",
    tile: "#f2d9c4",
    sun: "#e9a88f",
    dot: "#b96653",
    badgeBg: "#d95638",
    badgeFg: "#fff8f2",
  },
  {
    type: "grass",
    typeLabel: "Grass",
    weakness: "fire",
    cardBg: "linear-gradient(155deg, #e1efdd 0%, #c4dec0 55%, #add0ab 100%)",
    cardAccent: "#3b7650",
    tile: "#d9e8d8",
    sun: "#e5bd69",
    dot: "#526e61",
    badgeBg: "#49875e",
    badgeFg: "#f5fbf6",
  },
  {
    type: "water",
    typeLabel: "Water",
    weakness: "lightning",
    cardBg: "linear-gradient(155deg, #e2ebf7 0%, #c4d7ee 55%, #afc7e6 100%)",
    cardAccent: "#37649b",
    tile: "#dbe4f0",
    sun: "#e8b6a9",
    dot: "#64779a",
    badgeBg: "#4277b5",
    badgeFg: "#f4f9ff",
  },
  {
    type: "lightning",
    typeLabel: "Electric",
    weakness: "fighting",
    cardBg: "linear-gradient(155deg, #faefc0 0%, #f4dc8a 55%, #ecd06f 100%)",
    cardAccent: "#9c6d14",
    tile: "#f0e3ad",
    sun: "#d88768",
    dot: "#687c5c",
    badgeBg: "#d19a1d",
    badgeFg: "#241d0c",
  },
  {
    type: "psychic",
    typeLabel: "Psychic",
    weakness: "psychic",
    cardBg: "linear-gradient(155deg, #f0e2ee 0%, #dec4dc 55%, #cfaecf 100%)",
    cardAccent: "#774d80",
    tile: "#ead9e6",
    sun: "#d8a6a1",
    dot: "#826784",
    badgeBg: "#8a5a94",
    badgeFg: "#fdf7ff",
  },
  {
    type: "dragon",
    typeLabel: "Wind",
    weakness: "water",
    cardBg: "linear-gradient(155deg, #deeeea 0%, #bfded7 55%, #a5cfc6 100%)",
    cardAccent: "#2f6e66",
    tile: "#d8e8e4",
    sun: "#e2ae72",
    dot: "#477d76",
    badgeBg: "#397d74",
    badgeFg: "#f3fcfa",
  },
  {
    type: "fighting",
    typeLabel: "Earth",
    weakness: "grass",
    cardBg: "linear-gradient(155deg, #f4e2d1 0%, #e6c6aa 55%, #d9b08e 100%)",
    cardAccent: "#8f4e2c",
    tile: "#f2dfcd",
    sun: "#a7c0b0",
    dot: "#b87555",
    badgeBg: "#a65b35",
    badgeFg: "#fff8f2",
  },
];

export interface CardMove {
  name: string;
  description: string;
  damage: number;
  energyCount: number;
}

export interface PokemonCardProfile {
  hp: number;
  palette: CardPalette;
  dexNumber: string;
  setNumber: string;
  move: CardMove;
  monogram: string;
}

export interface FriendCustomProfile {
  instagramHandle?: string;
  title?: string;
  description?: string;
}

const SIGNATURE_MOVES: readonly CardMove[] = [
  { name: "Late Night Call", description: "Always picks up on the second ring.", damage: 60, energyCount: 2 },
  { name: "Inside Joke", description: "Makes the whole table laugh instantly.", damage: 80, energyCount: 2 },
  { name: "Aux Cord Control", description: "Queues three anthems in a row.", damage: 70, energyCount: 2 },
  { name: "Snack Run", description: "Shows up with everyone's favorite order.", damage: 50, energyCount: 1 },
  { name: "Plot Twist", description: "Turns a quiet evening into a story.", damage: 90, energyCount: 3 },
  { name: "Backup Plan", description: "Saves the group trip at the last minute.", damage: 70, energyCount: 2 },
  { name: "Group Chat Spark", description: "Revives a silent thread with one meme.", damage: 60, energyCount: 1 },
  { name: "Golden Hour", description: "Finds the best spot before sunset.", damage: 80, energyCount: 2 },
  { name: "Unshakable Vibe", description: "Keeps spirits high through any detour.", damage: 90, energyCount: 3 },
  { name: "Coffee Rally", description: "Turns 10 minutes into a two-hour catch-up.", damage: 50, energyCount: 1 },
  { name: "Memory Keeper", description: "Remembers the exact date of every story.", damage: 70, energyCount: 2 },
  { name: "Quick Wit", description: "Lands the cleanest comeback of the night.", damage: 80, energyCount: 2 },
  { name: "First To Arrive", description: "Already holding the best corner table.", damage: 60, energyCount: 1 },
  { name: "Side Quest", description: "Leads a 20-minute walk to a hidden gem.", damage: 90, energyCount: 3 },
];

export const STORAGE_KEY = "little-friend-album-photos-v1";
export const PROFILES_STORAGE_KEY = "little-friend-album-profiles-v1";

export function resolveFriendName(raw: string): string | null {
  const normalized = raw.trim().toLocaleLowerCase();
  if (!normalized) return null;
  const match = FRIENDS.find((name) => name.toLocaleLowerCase() === normalized);
  return match ?? null;
}

export function validateLoginInput(
  rawName: string,
  rawPassword: string
):
  | { ok: true; friendName: string; password: string }
  | { ok: false; error: string } {
  const trimmedName = rawName.trim();
  if (!trimmedName) {
    return { ok: false, error: "Write your name to enter the album." };
  }

  const canonicalName = resolveFriendName(trimmedName);
  if (!canonicalName) {
    return {
      ok: false,
      error: "Name not found in the 28-friend list (for example: adem, ouwais, dali).",
    };
  }

  if (rawPassword.length < 4) {
    return {
      ok: false,
      error: "Write a mot de passe with at least 4 characters.",
    };
  }

  if (rawPassword.length > 128) {
    return {
      ok: false,
      error: "Mot de passe must be 128 characters or less.",
    };
  }

  return {
    ok: true,
    friendName: canonicalName,
    password: rawPassword,
  };
}

export function sanitizeInstagramHandle(raw: string): string {
  return raw.trim().replace(/^@+/, "");
}

export function isValidInstagramHandle(handle: string): boolean {
  if (!handle) return true;
  return /^[a-zA-Z0-9._]{1,30}$/.test(handle);
}

export function validateProfileInput(input: {
  friendName: string;
  instagramHandle: string;
  title: string;
  description: string;
}): { ok: true; title: string; description: string; instagramHandle: string } | { ok: false; error: string } {
  if (!FRIENDS.includes(input.friendName)) {
    return { ok: false, error: "Choose your name from the friend list." };
  }

  const cleanHandle = sanitizeInstagramHandle(input.instagramHandle);
  if (!isValidInstagramHandle(cleanHandle)) {
    return {
      ok: false,
      error: "Instagram username can only use letters, numbers, periods, and underscores.",
    };
  }

  const cleanTitle = input.title.trim();
  if (!cleanTitle) {
    return { ok: false, error: 'Add a nickname for yourself (like "bouhali" or "3anter").' };
  }
  if (cleanTitle.length > 32) {
    return { ok: false, error: "Nickname must be 32 characters or less." };
  }

  const cleanDesc = input.description.trim();
  if (cleanDesc.length > 100) {
    return { ok: false, error: "Description must be 100 characters or less." };
  }

  return {
    ok: true,
    title: cleanTitle,
    description: cleanDesc,
    instagramHandle: cleanHandle,
  };
}

export function getMonogram(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((part) => part[0])
    .join("")
    .slice(0, 2);
}

export function formatCardIndex(zeroBasedIndex: number): string {
  return `NO. ${String(zeroBasedIndex + 1).padStart(2, "0")}`;
}

export function getPaletteForIndex(index: number): CardPalette {
  return PALETTES[index % PALETTES.length];
}

export function getPokemonCardProfile(name: string, index: number, total: number = FRIENDS.length): PokemonCardProfile {
  const palette = getPaletteForIndex(index);
  const hpSteps = [90, 100, 110, 120, 130, 140];
  const hp = hpSteps[(index * 3 + name.length) % hpSteps.length];
  const move = SIGNATURE_MOVES[index % SIGNATURE_MOVES.length];
  const padded = String(index + 1).padStart(2, "0");

  return {
    hp,
    palette,
    dexNumber: formatCardIndex(index),
    setNumber: `${padded}/${String(total).padStart(2, "0")}`,
    move,
    monogram: getMonogram(name),
  };
}

export function filterFriends(query: string, friends: readonly string[] = FRIENDS): string[] {
  const normalized = query.trim().toLocaleLowerCase();
  if (!normalized) return [...friends];
  return friends.filter((name) => name.toLocaleLowerCase().includes(normalized));
}

export function formatResultsCount(filteredCount: number, totalCount: number = FRIENDS.length): string {
  if (filteredCount === totalCount) {
    const label = totalCount === 1 ? "FRIEND" : "FRIENDS";
    return `${totalCount} ${label}, ONE ALBUM`;
  }
  const label = totalCount === 1 ? "FRIEND" : "FRIENDS";
  return `${filteredCount} OF ${totalCount} ${label}`;
}

export function loadSavedPhotos(): Record<string, string> {
  try {
    if (typeof window === "undefined" || !window.localStorage) {
      return {};
    }
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed: unknown = JSON.parse(raw);
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      const sanitized: Record<string, string> = {};
      for (const [key, value] of Object.entries(parsed)) {
        if (typeof value === "string") {
          sanitized[key] = value;
        }
      }
      return sanitized;
    }
    return {};
  } catch {
    return {};
  }
}

export function savePhotos(photos: Record<string, string>): boolean {
  try {
    if (typeof window === "undefined" || !window.localStorage) {
      return false;
    }
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(photos));
    return true;
  } catch {
    return false;
  }
}

export function loadSavedProfiles(): Record<string, FriendCustomProfile> {
  try {
    if (typeof window === "undefined" || !window.localStorage) {
      return {};
    }
    const raw = window.localStorage.getItem(PROFILES_STORAGE_KEY);
    if (!raw) return {};
    const parsed: unknown = JSON.parse(raw);
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      const sanitized: Record<string, FriendCustomProfile> = {};
      for (const [key, value] of Object.entries(parsed)) {
        if (value && typeof value === "object" && !Array.isArray(value)) {
          const item = value as Record<string, unknown>;
          sanitized[key] = {
            instagramHandle: typeof item.instagramHandle === "string" ? item.instagramHandle : undefined,
            title: typeof item.title === "string" ? item.title : undefined,
            description: typeof item.description === "string" ? item.description : undefined,
          };
        }
      }
      return sanitized;
    }
    return {};
  } catch {
    return {};
  }
}

export function saveProfiles(profiles: Record<string, FriendCustomProfile>): boolean {
  try {
    if (typeof window === "undefined" || !window.localStorage) {
      return false;
    }
    window.localStorage.setItem(PROFILES_STORAGE_KEY, JSON.stringify(profiles));
    return true;
  } catch {
    return false;
  }
}


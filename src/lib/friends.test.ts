import test from "node:test";
import assert from "node:assert/strict";
import {
  FRIENDS,
  PALETTES,
  getMonogram,
  formatCardIndex,
  getPaletteForIndex,
  getPokemonCardProfile,
  filterFriends,
  formatResultsCount,
  resolveFriendName,
  sanitizeInstagramHandle,
  validateLoginInput,
  validateProfileInput,
} from "./friends";
import { AlbumAuthStore } from "./serverAuth";

test("FRIENDS contains all 28 expected names in order", () => {
  assert.equal(FRIENDS.length, 28);
  assert.equal(FRIENDS[0], "adem");
  assert.equal(FRIENDS[6], "yousef bel 7aj");
  assert.equal(FRIENDS[11], "4iya");
  assert.equal(FRIENDS[27], "mariam z3alk");
});

test("getMonogram produces expected initials including digits", () => {
  assert.equal(getMonogram("adem"), "a");
  assert.equal(getMonogram("yousef bel 7aj"), "yb");
  assert.equal(getMonogram("4iya"), "4");
  assert.equal(getMonogram("mariam z3alk"), "mz");
});

test("formatCardIndex formats zero-padded two-digit index", () => {
  assert.equal(formatCardIndex(0), "NO. 01");
  assert.equal(formatCardIndex(9), "NO. 10");
  assert.equal(formatCardIndex(27), "NO. 28");
});

test("getPaletteForIndex cycles across all 7 palettes", () => {
  assert.equal(PALETTES.length, 7);
  assert.deepEqual(getPaletteForIndex(0), getPaletteForIndex(7));
  assert.deepEqual(getPaletteForIndex(1), getPaletteForIndex(8));
});

test("getPokemonCardProfile generates deterministic HP, set number, and move", () => {
  const first = getPokemonCardProfile("adem", 0, 28);
  assert.equal(first.setNumber, "01/28");
  assert.equal(first.dexNumber, "NO. 01");
  assert.equal(first.palette.type, "fire");
  assert.ok(first.hp >= 90 && first.hp <= 140);
  assert.ok(first.move.name.length > 0);
  assert.ok(first.move.damage >= 50);

  const last = getPokemonCardProfile("mariam z3alk", 27, 28);
  assert.equal(last.setNumber, "28/28");
  assert.equal(last.monogram, "mz");
});

test("resolveFriendName and validateLoginInput normalize names and enforce rules", () => {
  assert.equal(resolveFriendName("  ADEM "), "adem");
  assert.equal(resolveFriendName("Mariam 4awadi"), "mariam 4awadi");
  assert.equal(resolveFriendName("stranger"), null);

  const emptyName = validateLoginInput("   ", "secret");
  assert.equal(emptyName.ok, false);

  const unknownName = validateLoginInput("unknown_person", "secret");
  assert.equal(unknownName.ok, false);

  const shortPass = validateLoginInput("adem", "123");
  assert.equal(shortPass.ok, false);

  const ok = validateLoginInput("  Adem ", "motdepasse1");
  assert.equal(ok.ok, true);
  if (ok.ok) {
    assert.equal(ok.friendName, "adem");
  }
});

test("AlbumAuthStore hashes password on claim, verifies on return, and revokes on logout", () => {
  const auth = new AlbumAuthStore();
  const claim = auth.loginOrClaim("Adem", "secret123");
  assert.equal(claim.ok, true);
  if (!claim.ok) return;
  assert.equal(claim.friendName, "adem");
  assert.equal(claim.isNewAccount, true);
  assert.equal(auth.verifyToken(claim.token), "adem");

  const wrongPass = auth.loginOrClaim("adem", "wrongpass");
  assert.equal(wrongPass.ok, false);
  if (!wrongPass.ok) {
    assert.equal(wrongPass.status, 401);
  }

  const returnLogin = auth.loginOrClaim("adem", "secret123");
  assert.equal(returnLogin.ok, true);
  if (returnLogin.ok) {
    assert.equal(returnLogin.isNewAccount, false);
    auth.revokeToken(returnLogin.token);
    assert.equal(auth.verifyToken(returnLogin.token), null);
  }

  const rejectedClaim = auth.loginOrClaim("ouwais", "secret123", () => ({
    ok: false,
    status: 400,
    error: "Add photo and nickname.",
  }));
  assert.equal(rejectedClaim.ok, false);
  assert.deepEqual(auth.getRegisteredFriends(), ["adem"]);

  const completedClaim = auth.loginOrClaim("ouwais", "secret123", () => ({ ok: true }));
  assert.equal(completedClaim.ok, true);
  assert.deepEqual(auth.getRegisteredFriends(), ["adem", "ouwais"]);
});

test("sanitizeInstagramHandle strips leading @ and whitespace", () => {
  assert.equal(sanitizeInstagramHandle("  @adem.dz "), "adem.dz");
  assert.equal(sanitizeInstagramHandle("ouwais_99"), "ouwais_99");
});

test("validateProfileInput validates friend, instagram handle, title, and description", () => {
  const valid = validateProfileInput({
    friendName: "adem",
    instagramHandle: "@adem_ig",
    title: "bouhali",
    description: "Brings chaos and laughs everywhere.",
  });
  assert.equal(valid.ok, true);
  if (valid.ok) {
    assert.equal(valid.title, "bouhali");
    assert.equal(valid.instagramHandle, "adem_ig");
  }

  const validNicknameOnly = validateProfileInput({
    friendName: "ouwais",
    instagramHandle: "",
    title: "3anter",
    description: "",
  });
  assert.equal(validNicknameOnly.ok, true);

  const missingTitle = validateProfileInput({
    friendName: "adem",
    instagramHandle: "adem",
    title: "   ",
    description: "Some text",
  });
  assert.equal(missingTitle.ok, false);

  const invalidHandle = validateProfileInput({
    friendName: "adem",
    instagramHandle: "http://evil.com",
    title: "bouhali",
    description: "Some text",
  });
  assert.equal(invalidHandle.ok, false);
});

test("filterFriends matches substrings case-insensitively and trims whitespace", () => {
  assert.equal(filterFriends("").length, 28);
  assert.equal(filterFriends("   ").length, 28);
  assert.deepEqual(filterFriends("  MARIAM "), [
    "mariam 4awadi",
    "mariam 7mid",
    "mariam z3alk",
  ]);
  assert.deepEqual(filterFriends("zzzzz"), []);
});

test("formatResultsCount returns expected uppercase counter copy", () => {
  assert.equal(formatResultsCount(1, 1), "1 FRIEND, ONE ALBUM");
  assert.equal(formatResultsCount(28, 28), "28 FRIENDS, ONE ALBUM");
  assert.equal(formatResultsCount(3, 28), "3 OF 28 FRIENDS");
  assert.equal(formatResultsCount(0, 28), "0 OF 28 FRIENDS");
});


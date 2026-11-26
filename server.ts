import express, { type NextFunction, type Request, type Response } from "express";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { type FriendCustomProfile, validateProfileInput } from "./src/lib/friends";
import { AlbumAuthStore } from "./src/lib/serverAuth";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const USERNAME_REGEX = /^[a-zA-Z0-9._]{1,30}$/;
const ALLOWED_IMAGE_HOSTS = [".cdninstagram.com", ".fbcdn.net", ".instagram.com"];
const MAX_IMAGE_BYTES = 2 * 1024 * 1024;
const DATA_URL_IMAGE_REGEX = /^data:image\/(png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$/i;
const MAX_DATA_URL_LENGTH = 3_000_000;

interface AuthenticatedRequest extends Request {
  authedFriend?: string;
  authToken?: string;
}

function isAllowedImageUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== "https:") return false;
    const host = parsed.hostname.toLowerCase();
    return ALLOWED_IMAGE_HOSTS.some(
      (suffix) => host === suffix.slice(1) || host.endsWith(suffix)
    );
  } catch {
    return false;
  }
}

function extractBearerToken(req: Request): string | null {
  const header = req.headers.authorization;
  if (typeof header !== "string") return null;
  if (!header.startsWith("Bearer ")) return null;
  const token = header.slice(7).trim();
  return token || null;
}

async function fetchInstagramProfilePicUrl(username: string): Promise<string | null> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 5000);
  try {
    const apiRes = await fetch(
      `https://www.instagram.com/api/v1/users/web_profile_info/?username=${encodeURIComponent(username)}`,
      {
        signal: controller.signal,
        headers: {
          "x-ig-app-id": "936619743392459",
          "user-agent":
            "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36",
          accept: "application/json",
        },
      }
    );

    if (apiRes.ok) {
      const json = (await apiRes.json()) as {
        data?: { user?: { profile_pic_url_hd?: string; profile_pic_url?: string } };
      };
      const candidate =
        json?.data?.user?.profile_pic_url_hd || json?.data?.user?.profile_pic_url;
      if (candidate && isAllowedImageUrl(candidate)) {
        return candidate;
      }
    }
  } catch {
    // Fall back to null if Instagram blocks or times out
  } finally {
    clearTimeout(timeout);
  }

  return null;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: "4mb" }));

  const authStore = new AlbumAuthStore();
  const profileStore = new Map<string, FriendCustomProfile>();
  const photoStore = new Map<string, string>();

  const requireAuth = (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    const token = extractBearerToken(req);
    const friendName = authStore.verifyToken(token);
    if (!friendName || !token) {
      return res.status(401).json({ ok: false, error: "Sign in required." });
    }
    req.authedFriend = friendName;
    req.authToken = token;
    return next();
  };

  app.post("/api/auth/login", (req, res) => {
    const body = req.body as {
      name?: unknown;
      password?: unknown;
      instagramHandle?: unknown;
      nickname?: unknown;
      description?: unknown;
      photoDataUrl?: unknown;
    };
    const rawName = typeof body?.name === "string" ? body.name : "";
    const rawPassword = typeof body?.password === "string" ? body.password : "";
    const rawHandle = typeof body?.instagramHandle === "string" ? body.instagramHandle : "";
    const rawNickname = typeof body?.nickname === "string" ? body.nickname : "";
    const rawDescription = typeof body?.description === "string" ? body.description : "";
    const rawPhoto = typeof body?.photoDataUrl === "string" ? body.photoDataUrl : "";

    if (rawPhoto) {
      if (rawPhoto.length > MAX_DATA_URL_LENGTH || !DATA_URL_IMAGE_REGEX.test(rawPhoto)) {
        return res.status(400).json({
          ok: false,
          error: "Invalid Instagram profile photo format or size.",
        });
      }
    }

    const result = authStore.loginOrClaim(rawName, rawPassword, (friendName) => {
      if (!rawPhoto) {
        return {
          ok: false,
          status: 400,
          error: "Add your Instagram profile photo (use Load IG or Upload photo).",
        };
      }
      const check = validateProfileInput({
        friendName,
        instagramHandle: rawHandle,
        title: rawNickname,
        description: rawDescription,
      });
      if (!check.ok) {
        return { ok: false, status: 400, error: check.error };
      }
      return { ok: true };
    });

    if (!result.ok) {
      return res.status(result.status).json({ ok: false, error: result.error });
    }

    const friendName = result.friendName;
    if (result.isNewAccount || rawNickname.trim()) {
      const check = validateProfileInput({
        friendName,
        instagramHandle: rawHandle,
        title: rawNickname,
        description: rawDescription,
      });
      if (!check.ok) {
        return res.status(400).json({ ok: false, error: check.error });
      }
      const prevProfile = profileStore.get(friendName);
      profileStore.set(friendName, {
        instagramHandle: check.instagramHandle || prevProfile?.instagramHandle,
        title: check.title,
        description: check.description || prevProfile?.description,
      });
    }

    if (rawPhoto) {
      photoStore.set(friendName, rawPhoto);
    }

    return res.json({
      ok: true,
      friendName,
      token: result.token,
      isNewAccount: result.isNewAccount,
      profile: profileStore.get(friendName),
      photoDataUrl: photoStore.get(friendName),
      registeredFriends: authStore.getRegisteredFriends(),
    });
  });

  app.post("/api/auth/logout", (req, res) => {
    const token = extractBearerToken(req);
    authStore.revokeToken(token);
    return res.json({ ok: true });
  });

  app.get("/api/album/state", requireAuth, (req: AuthenticatedRequest, res) => {
    return res.json({
      ok: true,
      friendName: req.authedFriend,
      profiles: Object.fromEntries(profileStore),
      photos: Object.fromEntries(photoStore),
      registeredFriends: authStore.getRegisteredFriends(),
    });
  });

  app.put("/api/profile", requireAuth, (req: AuthenticatedRequest, res) => {
    const authedFriend = req.authedFriend!;
    const body = req.body as {
      friendName?: unknown;
      instagramHandle?: unknown;
      title?: unknown;
      description?: unknown;
      photoDataUrl?: unknown;
    };

    if (typeof body?.friendName === "string" && body.friendName !== authedFriend) {
      return res.status(403).json({
        ok: false,
        error: "You can only update your own friend card.",
      });
    }

    const validation = validateProfileInput({
      friendName: authedFriend,
      instagramHandle: typeof body?.instagramHandle === "string" ? body.instagramHandle : "",
      title: typeof body?.title === "string" ? body.title : "",
      description: typeof body?.description === "string" ? body.description : "",
    });

    if (!validation.ok) {
      return res.status(400).json({ ok: false, error: validation.error });
    }

    const profile: FriendCustomProfile = {
      instagramHandle: validation.instagramHandle || undefined,
      title: validation.title,
      description: validation.description || undefined,
    };

    let savedPhoto: string | undefined;
    if (typeof body?.photoDataUrl === "string" && body.photoDataUrl.length > 0) {
      if (
        body.photoDataUrl.length > MAX_DATA_URL_LENGTH ||
        !DATA_URL_IMAGE_REGEX.test(body.photoDataUrl)
      ) {
        return res.status(400).json({
          ok: false,
          error: "Invalid photo image format or size.",
        });
      }
      photoStore.set(authedFriend, body.photoDataUrl);
      savedPhoto = body.photoDataUrl;
    }

    profileStore.set(authedFriend, profile);
    return res.json({
      ok: true,
      friendName: authedFriend,
      profile,
      photoDataUrl: savedPhoto ?? photoStore.get(authedFriend),
    });
  });

  app.put("/api/my-photo", requireAuth, (req: AuthenticatedRequest, res) => {
    const authedFriend = req.authedFriend!;
    const body = req.body as { photoDataUrl?: unknown };

    if (body?.photoDataUrl === null) {
      photoStore.delete(authedFriend);
      return res.json({ ok: true, friendName: authedFriend, photoDataUrl: null });
    }

    if (
      typeof body?.photoDataUrl !== "string" ||
      body.photoDataUrl.length > MAX_DATA_URL_LENGTH ||
      !DATA_URL_IMAGE_REGEX.test(body.photoDataUrl)
    ) {
      return res.status(400).json({
        ok: false,
        error: "Invalid photo image format or size.",
      });
    }

    photoStore.set(authedFriend, body.photoDataUrl);
    return res.json({
      ok: true,
      friendName: authedFriend,
      photoDataUrl: body.photoDataUrl,
    });
  });

  app.get("/api/instagram-avatar", async (req, res) => {
    const rawUsername = typeof req.query.username === "string" ? req.query.username : "";
    const username = rawUsername.trim().replace(/^@+/, "");

    if (!USERNAME_REGEX.test(username)) {
      return res.status(400).json({
        ok: false,
        reason: "Enter a valid Instagram username (letters, numbers, periods, underscores).",
      });
    }

    const picUrl = await fetchInstagramProfilePicUrl(username);
    if (!picUrl) {
      return res.json({
        ok: false,
        reason:
          "Could not load that Instagram photo automatically (account may be private or restricted). Upload a photo file below instead.",
      });
    }

    const imgController = new AbortController();
    const imgTimeout = setTimeout(() => imgController.abort(), 5000);
    try {
      const imgRes = await fetch(picUrl, { signal: imgController.signal });
      if (!imgRes.ok) {
        return res.json({
          ok: false,
          reason: "Could not download the Instagram profile photo. Please upload a photo file.",
        });
      }

      const contentType = imgRes.headers.get("content-type") || "";
      if (!contentType.startsWith("image/")) {
        return res.json({
          ok: false,
          reason: "Invalid image response from Instagram. Please upload a photo file.",
        });
      }

      const arrayBuf = await imgRes.arrayBuffer();
      if (arrayBuf.byteLength > MAX_IMAGE_BYTES) {
        return res.json({
          ok: false,
          reason: "Profile photo is too large. Please upload an image under 2MB.",
        });
      }

      const mime = contentType.split(";")[0];
      const base64 = Buffer.from(arrayBuf).toString("base64");
      return res.json({
        ok: true,
        username,
        dataUrl: `data:${mime};base64,${base64}`,
      });
    } catch {
      return res.json({
        ok: false,
        reason: "Could not load Instagram profile photo. Upload a photo file below instead.",
      });
    } finally {
      clearTimeout(imgTimeout);
    }
  });

  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, "dist");
    app.use(express.static(distDir));
    app.get("/{*splat}", (_req, res) => {
      const indexHtml = path.join(distDir, "index.html");
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send("Not found");
      }
    });
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, "0.0.0.0", () => {
    console.log(`Server listening on http://0.0.0.0:${port}`);
  });
}

startServer();

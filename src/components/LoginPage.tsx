import { useRef, useState } from "react";
import {
  ArrowRight,
  Eye,
  EyeOff,
  Heart,
  Instagram,
  KeyRound,
  Tag,
  Upload,
  User,
} from "lucide-react";
import {
  FRIENDS,
  type FriendCustomProfile,
  getMonogram,
  resolveFriendName,
  sanitizeInstagramHandle,
  validateLoginInput,
} from "../lib/friends";
import { resizeImageToDataUrl } from "../lib/imageProcessor";

interface LoginPageProps {
  onSuccess: (payload: {
    friendName: string;
    token: string;
    isNewAccount: boolean;
    profile?: FriendCustomProfile;
    photoDataUrl?: string;
    registeredFriends?: string[];
  }) => void;
}

const SUGGESTED_NICKNAMES = ["bouhali", "3anter", "m3allem", "legend"];

export function LoginPage({ onSuccess }: LoginPageProps) {
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [instagramHandle, setInstagramHandle] = useState("");
  const [nickname, setNickname] = useState("");
  const [description, setDescription] = useState("");
  const [photoPreview, setPhotoPreview] = useState<string | undefined>(undefined);
  const [igStatus, setIgStatus] = useState("");
  const [isFetchingIg, setIsFetchingIg] = useState(false);
  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false);
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const canonicalPreviewName = resolveFriendName(name) || name.trim();

  const handleFetchInstagramPhoto = async () => {
    const clean = sanitizeInstagramHandle(instagramHandle);
    if (!clean) {
      setIgStatus("Enter your Instagram username first (e.g. @adem).");
      return;
    }

    setIsFetchingIg(true);
    setIgStatus("");
    setError("");
    try {
      const response = await fetch(
        `/api/instagram-avatar?username=${encodeURIComponent(clean)}`
      );
      const data = (await response.json()) as {
        ok: boolean;
        dataUrl?: string;
        reason?: string;
      };
      if (data.ok && data.dataUrl) {
        setPhotoPreview(data.dataUrl);
        setIgStatus(`Loaded @${clean} photo.`);
      } else {
        setIgStatus(
          data.reason ||
            "Could not load Instagram photo automatically. Upload your photo below."
        );
      }
    } catch {
      setIgStatus("Could not reach Instagram right now. Upload your photo below.");
    } finally {
      setIsFetchingIg(false);
    }
  };

  const handleUploadFile = async (file?: File) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setError("Choose an image file for your Instagram profile photo.");
      return;
    }
    setError("");
    setIgStatus("");
    setIsUploadingPhoto(true);
    try {
      const dataUrl = await resizeImageToDataUrl(file);
      setPhotoPreview(dataUrl);
      setIgStatus("Profile photo ready.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not read that image.");
    } finally {
      setIsUploadingPhoto(false);
      if (fileRef.current) {
        fileRef.current.value = "";
      }
    }
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    const check = validateLoginInput(name, password);
    if (!check.ok) {
      setError(check.error);
      return;
    }

    setError("");
    setIsSubmitting(true);
    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: check.friendName,
          password: check.password,
          instagramHandle: sanitizeInstagramHandle(instagramHandle),
          nickname: nickname.trim(),
          description: description.trim(),
          photoDataUrl: photoPreview || "",
        }),
      });
      const data = (await response.json()) as {
        ok: boolean;
        friendName?: string;
        token?: string;
        isNewAccount?: boolean;
        profile?: FriendCustomProfile;
        photoDataUrl?: string;
        registeredFriends?: string[];
        error?: string;
      };

      if (!response.ok || !data.ok || !data.token || !data.friendName) {
        setError(data.error || "Could not sign in right now. Check your details.");
        return;
      }

      onSuccess({
        friendName: data.friendName,
        token: data.token,
        isNewAccount: Boolean(data.isNewAccount),
        profile: data.profile,
        photoDataUrl: data.photoDataUrl,
        registeredFriends: data.registeredFriends,
      });
    } catch {
      setError("Could not reach the server. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main className="login-page" data-testid="page-login-gate">
      <div className="login-topbar">
        <div className="brand" data-testid="brand-friend-album">
          <span className="brand-mark">
            <Heart size={18} strokeWidth={2.7} aria-hidden="true" />
          </span>
          <span>the friend album</span>
        </div>
        <div className="top-note">28 friends · members only</div>
      </div>

      <section className="login-stage" aria-labelledby="login-title">
        <div className="login-intro">
          <p className="eyebrow">step 1 · enter the group</p>
          <h1 id="login-title">
            Write your <em>name</em> and mot de passe.
          </h1>
          <p className="login-subtitle">
            Sign in with your name, mot de passe, Instagram profile photo, and
            nickname to unlock your Pokémon card in the group album.
          </p>
        </div>

        <div className="login-card-frame">
          <form className="login-card" onSubmit={handleSubmit} noValidate>
            <div className="login-card-head">
              <span className="login-pass-badge">ACCESS PASS</span>
              <span className="login-card-code">NO. 01–28</span>
            </div>

            <div className="login-two-col">
              <div className="form-field">
                <label htmlFor="login-name-input">Name</label>
                <div className="login-input-wrap">
                  <User size={15} className="login-input-icon" aria-hidden="true" />
                  <input
                    id="login-name-input"
                    className="form-control login-input"
                    type="text"
                    list="friend-names-list"
                    autoComplete="username"
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                    placeholder="e.g. adem"
                    data-testid="input-login-name"
                  />
                  <datalist id="friend-names-list">
                    {FRIENDS.map((friend) => (
                      <option key={friend} value={friend} />
                    ))}
                  </datalist>
                </div>
              </div>

              <div className="form-field">
                <label htmlFor="login-password-input">Mot de passe</label>
                <div className="login-input-wrap">
                  <KeyRound size={15} className="login-input-icon" aria-hidden="true" />
                  <input
                    id="login-password-input"
                    className="form-control login-input login-password-input"
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    placeholder="Password"
                    data-testid="input-login-password"
                  />
                  <button
                    type="button"
                    className="password-toggle-btn"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? "Hide mot de passe" : "Show mot de passe"}
                    data-testid="button-toggle-password"
                  >
                    {showPassword ? (
                      <EyeOff size={15} aria-hidden="true" />
                    ) : (
                      <Eye size={15} aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>
            </div>

            <div className="form-field">
              <label htmlFor="login-instagram-input">Instagram profile photo</label>
              <div className="ig-photo-row">
                <div className="ig-avatar-preview login-avatar-preview" aria-hidden="true">
                  {photoPreview ? (
                    <img src={photoPreview} alt="" referrerPolicy="no-referrer" />
                  ) : (
                    <span>{canonicalPreviewName ? getMonogram(canonicalPreviewName) : "?"}</span>
                  )}
                </div>

                <div className="ig-controls">
                  <div className="ig-handle-group">
                    <div className="ig-input-wrap">
                      <Instagram size={15} className="ig-input-icon" aria-hidden="true" />
                      <input
                        id="login-instagram-input"
                        className="form-control ig-input"
                        type="text"
                        value={instagramHandle}
                        onChange={(event) => setInstagramHandle(event.target.value)}
                        placeholder="@your_instagram"
                        data-testid="input-login-instagram"
                      />
                    </div>
                    <button
                      type="button"
                      className="btn-secondary"
                      disabled={isFetchingIg}
                      onClick={handleFetchInstagramPhoto}
                      data-testid="button-login-fetch-ig"
                    >
                      {isFetchingIg ? "..." : "Load IG"}
                    </button>
                  </div>

                  <div className="ig-upload-row">
                    <input
                      ref={fileRef}
                      type="file"
                      accept="image/*"
                      className="file-input"
                      aria-label="Upload your Instagram profile photo"
                      onChange={(event) => handleUploadFile(event.currentTarget.files?.[0])}
                      data-testid="input-login-photo"
                    />
                    <button
                      type="button"
                      className="btn-secondary"
                      disabled={isUploadingPhoto}
                      onClick={() => fileRef.current?.click()}
                      data-testid="button-login-upload-photo"
                    >
                      <Upload size={14} aria-hidden="true" />
                      <span>{isUploadingPhoto ? "Preparing..." : "Upload photo"}</span>
                    </button>
                    {igStatus && <span className="field-hint">{igStatus}</span>}
                  </div>
                </div>
              </div>
            </div>

            <div className="form-field">
              <label htmlFor="login-nickname-input">Nickname</label>
              <div className="login-input-wrap">
                <Tag size={15} className="login-input-icon" aria-hidden="true" />
                <input
                  id="login-nickname-input"
                  className="form-control login-input"
                  type="text"
                  maxLength={32}
                  value={nickname}
                  onChange={(event) => setNickname(event.target.value)}
                  placeholder='e.g. "bouhali", "3anter"'
                  data-testid="input-login-nickname"
                />
              </div>
              <div className="quick-tags" aria-label="Example nicknames">
                {SUGGESTED_NICKNAMES.map((tag) => (
                  <button
                    key={tag}
                    type="button"
                    className="quick-tag-btn"
                    onClick={() => setNickname(tag)}
                  >
                    {tag}
                  </button>
                ))}
              </div>
            </div>

            <div className="form-field">
              <label htmlFor="login-desc-input">Short description (optional)</label>
              <input
                id="login-desc-input"
                className="form-control"
                type="text"
                maxLength={100}
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                placeholder="One short line about you..."
                data-testid="input-login-description"
              />
            </div>

            {error && (
              <p className="form-error" role="alert" data-testid="text-login-error">
                {error}
              </p>
            )}

            <button
              type="submit"
              className="btn-primary login-submit-btn"
              disabled={isSubmitting}
              data-testid="button-login-submit"
            >
              <span>{isSubmitting ? "Checking..." : "Sign in & Enter album"}</span>
              <ArrowRight size={16} aria-hidden="true" />
            </button>

            <p className="login-rule-note">
              First sign in sets your password, Instagram photo &amp; nickname.
              Returning? Enter your Name &amp; Mot de passe (update photo or
              nickname anytime).
            </p>
          </form>
        </div>
      </section>
    </main>
  );
}

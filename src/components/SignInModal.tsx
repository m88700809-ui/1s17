import { useEffect, useRef, useState } from "react";
import { Instagram, Upload, UserCheck, X } from "lucide-react";
import {
  FRIENDS,
  type FriendCustomProfile,
  getMonogram,
  sanitizeInstagramHandle,
  validateProfileInput,
} from "../lib/friends";
import { resizeImageToDataUrl } from "../lib/imageProcessor";

interface SignInModalProps {
  isOpen: boolean;
  friendName: string;
  authToken: string;
  existingPhotos: Record<string, string>;
  existingProfiles: Record<string, FriendCustomProfile>;
  onClose: () => void;
  onCompleteCustomize: (payload: {
    friendName: string;
    profile: FriendCustomProfile;
    photoDataUrl?: string;
  }) => Promise<string | null>;
}

const SUGGESTED_TAGS = ["bouhali", "3anter", "m3allem", "legend"];

export function SignInModal({
  isOpen,
  friendName,
  authToken,
  existingPhotos,
  existingProfiles,
  onClose,
  onCompleteCustomize,
}: SignInModalProps) {
  const [instagramHandle, setInstagramHandle] = useState("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [photoPreview, setPhotoPreview] = useState<string | undefined>(undefined);
  const [error, setError] = useState("");
  const [igStatus, setIgStatus] = useState("");
  const [isFetchingIg, setIsFetchingIg] = useState(false);
  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const fileRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const savedProfile = existingProfiles[friendName];
    setInstagramHandle(savedProfile?.instagramHandle || "");
    setTitle(savedProfile?.title || "");
    setDescription(savedProfile?.description || "");
    setPhotoPreview(existingPhotos[friendName]);
    setError("");
    setIgStatus("");
  }, [isOpen, friendName, existingPhotos, existingProfiles]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const cardIndex = FRIENDS.indexOf(friendName);
  const cardBadge =
    cardIndex >= 0
      ? `NO. ${String(cardIndex + 1).padStart(2, "0")} — ${friendName}`
      : friendName;

  const handleFetchInstagramPhoto = async () => {
    const clean = sanitizeInstagramHandle(instagramHandle);
    if (!clean) {
      setIgStatus("Enter an Instagram username first (e.g. @adem).");
      return;
    }

    setIsFetchingIg(true);
    setIgStatus("");
    setError("");
    try {
      const response = await fetch(
        `/api/instagram-avatar?username=${encodeURIComponent(clean)}`,
        {
          headers: {
            Authorization: `Bearer ${authToken}`,
          },
        }
      );
      const data = (await response.json()) as {
        ok: boolean;
        dataUrl?: string;
        reason?: string;
      };
      if (data.ok && data.dataUrl) {
        setPhotoPreview(data.dataUrl);
        setIgStatus(`Loaded @${clean} profile photo.`);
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
      setError("Choose an image file for your profile photo.");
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
    const validation = validateProfileInput({
      friendName,
      instagramHandle,
      title,
      description,
    });
    if (!validation.ok) {
      setError(validation.error);
      return;
    }

    setError("");
    setIsSaving(true);
    try {
      const serverError = await onCompleteCustomize({
        friendName,
        profile: {
          instagramHandle: validation.instagramHandle || undefined,
          title: validation.title,
          description: validation.description,
        },
        photoDataUrl: photoPreview,
      });
      if (serverError) {
        setError(serverError);
      }
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div
      className="modal-backdrop"
      role="presentation"
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        className="signin-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="signin-modal-title"
        data-testid="dialog-sign-in"
      >
        <div className="signin-modal-header">
          <div>
            <p className="eyebrow" style={{ marginBottom: 4 }}>
              {cardBadge}
            </p>
            <h2 id="signin-modal-title">Customize your card</h2>
          </div>
          <button
            type="button"
            className="icon-button"
            onClick={onClose}
            aria-label="Close customize card dialog"
            data-testid="button-close-signin"
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>

        <form className="signin-form" onSubmit={handleSubmit}>
          <div className="form-field">
            <label htmlFor="signin-instagram">1. Instagram profile photo</label>
            <div className="ig-photo-row">
              <div className="ig-avatar-preview" aria-hidden="true">
                {photoPreview ? (
                  <img src={photoPreview} alt="" referrerPolicy="no-referrer" />
                ) : (
                  <span>{getMonogram(friendName)}</span>
                )}
              </div>

              <div className="ig-controls">
                <div className="ig-handle-group">
                  <div className="ig-input-wrap">
                    <Instagram size={15} className="ig-input-icon" aria-hidden="true" />
                    <input
                      id="signin-instagram"
                      className="form-control ig-input"
                      type="text"
                      value={instagramHandle}
                      onChange={(event) => setInstagramHandle(event.target.value)}
                      placeholder="@your_instagram"
                      data-testid="input-signin-instagram"
                    />
                  </div>
                  <button
                    type="button"
                    className="btn-secondary"
                    disabled={isFetchingIg}
                    onClick={handleFetchInstagramPhoto}
                    data-testid="button-fetch-instagram"
                  >
                    {isFetchingIg ? "Loading..." : "Load IG"}
                  </button>
                </div>

                <div className="ig-upload-row">
                  <input
                    ref={fileRef}
                    type="file"
                    accept="image/*"
                    className="file-input"
                    aria-label="Upload Instagram profile photo"
                    onChange={(event) => handleUploadFile(event.currentTarget.files?.[0])}
                    data-testid="input-signin-photo"
                  />
                  <button
                    type="button"
                    className="btn-secondary"
                    disabled={isUploadingPhoto}
                    onClick={() => fileRef.current?.click()}
                    data-testid="button-upload-signin-photo"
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
            <label htmlFor="signin-trait-title">
              2. Nickname or trait that describes you
            </label>
            <input
              id="signin-trait-title"
              className="form-control"
              type="text"
              maxLength={32}
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder='e.g. "bouhali", "3anter"'
              data-testid="input-signin-title"
            />
            <div className="quick-tags" aria-label="Example traits">
              {SUGGESTED_TAGS.map((tag) => (
                <button
                  key={tag}
                  type="button"
                  className="quick-tag-btn"
                  onClick={() => setTitle(tag)}
                >
                  {tag}
                </button>
              ))}
            </div>
          </div>

          <div className="form-field">
            <label htmlFor="signin-trait-desc">3. Describe yourself (optional)</label>
            <textarea
              id="signin-trait-desc"
              className="form-control form-textarea"
              rows={2}
              maxLength={100}
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="Write a short line about your vibe in the group..."
              data-testid="input-signin-description"
            />
          </div>

          {error && (
            <p className="form-error" role="alert" data-testid="text-signin-error">
              {error}
            </p>
          )}

          <div className="signin-modal-actions">
            <button type="button" className="btn-ghost" onClick={onClose}>
              Cancel
            </button>
            <button
              type="submit"
              className="btn-primary"
              disabled={isSaving}
              data-testid="button-submit-signin"
            >
              <UserCheck size={16} aria-hidden="true" />
              <span>{isSaving ? "Saving..." : "Save card"}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

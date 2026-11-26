import type { CSSProperties } from "react";
import {
  Droplets,
  Flame,
  ImagePlus,
  Leaf,
  Mountain,
  Pencil,
  RefreshCw,
  Sparkles,
  Trash2,
  Wind,
  Zap,
} from "lucide-react";
import {
  type ElementType,
  FRIENDS,
  type FriendCustomProfile,
  getPokemonCardProfile,
} from "../lib/friends";

interface FriendCardProps {
  name: string;
  index: number;
  photoUrl?: string;
  customProfile?: FriendCustomProfile;
  isSignedInUser: boolean;
  isProcessing: boolean;
  inputRef: (el: HTMLInputElement | null) => void;
  onSelectFile: (name: string, file?: File) => void;
  onTriggerUpload: (name: string) => void;
  onRemovePhoto: (name: string) => void;
  onEditProfile: (name: string) => void;
}

function ElementIcon({ type, size = 12 }: { type: ElementType; size?: number }) {
  switch (type) {
    case "fire":
      return <Flame size={size} strokeWidth={2.4} aria-hidden="true" />;
    case "grass":
      return <Leaf size={size} strokeWidth={2.4} aria-hidden="true" />;
    case "water":
      return <Droplets size={size} strokeWidth={2.4} aria-hidden="true" />;
    case "lightning":
      return <Zap size={size} strokeWidth={2.4} aria-hidden="true" />;
    case "psychic":
      return <Sparkles size={size} strokeWidth={2.4} aria-hidden="true" />;
    case "dragon":
      return <Wind size={size} strokeWidth={2.4} aria-hidden="true" />;
    case "fighting":
      return <Mountain size={size} strokeWidth={2.4} aria-hidden="true" />;
  }
}

export function FriendCard({
  name,
  index,
  photoUrl,
  customProfile,
  isSignedInUser,
  isProcessing,
  inputRef,
  onSelectFile,
  onTriggerUpload,
  onRemovePhoto,
  onEditProfile,
}: FriendCardProps) {
  const profile = getPokemonCardProfile(name, index, FRIENDS.length);
  const { palette, hp, dexNumber, setNumber, move, monogram } = profile;
  const cardNumber = index + 1;

  const displayMoveName = customProfile?.title || move.name;
  const displayMoveDesc = customProfile?.description || move.description;
  const displayHandle = customProfile?.instagramHandle
    ? `@${customProfile.instagramHandle}`
    : "Friend Card";

  const visualStyle = {
    "--tile": palette.tile,
    "--sun": palette.sun,
    "--dot": palette.dot,
  } as CSSProperties;

  const innerStyle = {
    background: palette.cardBg,
    "--type-accent": palette.cardAccent,
    "--badge-bg": palette.badgeBg,
    "--badge-fg": palette.badgeFg,
  } as CSSProperties;

  return (
    <article
      className={`friend-card pkmn-card${isSignedInUser ? " is-signed-in" : ""}`}
      style={{ animationDelay: `${(index % 8) * 35}ms` }}
      data-testid={`card-friend-${cardNumber}`}
      aria-label={`${name}${photoUrl ? ", photo added" : ""}`}
    >
      <div className="pkmn-inner" style={innerStyle}>
        <header className="pkmn-header">
          <div className="pkmn-title-group">
            <span className="pkmn-stage">{isSignedInUser ? "YOU" : "FRIEND"}</span>
            <h2 className="friend-name" data-testid={`text-friend-name-${cardNumber}`}>
              {name}
            </h2>
          </div>

          <div className="pkmn-hp-group">
            <span className="pkmn-hp-label">HP</span>
            <span className="pkmn-hp-value tabular-nums">{hp}</span>
            <span
              className="pkmn-type-orb"
              title={`${palette.typeLabel} type`}
            >
              <ElementIcon type={palette.type} size={12} />
            </span>
          </div>
        </header>

        <div className="pkmn-art-frame">
          <div
            className={`card-visual${photoUrl ? " has-photo" : ""}`}
            style={visualStyle}
            data-testid={`visual-friend-${cardNumber}`}
          >
            <span className="card-index">{dexNumber}</span>
            {photoUrl ? (
              <>
                <img
                  className="photo-image"
                  src={photoUrl}
                  alt={`Added photo for ${name}`}
                  referrerPolicy="no-referrer"
                  data-testid={`img-friend-${cardNumber}`}
                />
                <span className="photo-shade" aria-hidden="true" />
              </>
            ) : (
              <>
                <span className="abstract-sun" aria-hidden="true" />
                <span className="abstract-orbit" aria-hidden="true" />
                <span className="abstract-dot" aria-hidden="true" />
              </>
            )}
            <span className="monogram" aria-hidden="true">
              {monogram}
            </span>
            <span className="pkmn-holo" aria-hidden="true" />
          </div>
        </div>

        <div className="pkmn-dex-bar">
          <span>{dexNumber}</span>
          <span aria-hidden="true">·</span>
          <span>{palette.typeLabel} Type</span>
          <span className="pkmn-dex-extra" aria-hidden="true">·</span>
          <span className="pkmn-dex-extra">{displayHandle}</span>
        </div>

        <div className="pkmn-move">
          <div className="pkmn-move-row">
            <span className="pkmn-energy-cost" aria-hidden="true">
              {Array.from({ length: move.energyCount }).map((_, idx) => (
                <span key={idx} className="pkmn-energy-pip">
                  <ElementIcon type={palette.type} size={9} />
                </span>
              ))}
            </span>
            <span className="pkmn-move-name" data-testid={`text-move-name-${cardNumber}`}>
              {displayMoveName}
            </span>
            <span className="pkmn-move-damage tabular-nums">{move.damage}</span>
          </div>
          <p className="pkmn-move-desc" data-testid={`text-move-desc-${cardNumber}`}>
            {displayMoveDesc}
          </p>
        </div>

        <div className="pkmn-footer">
          <div className="pkmn-meta-left">
            <span className="pkmn-set-number tabular-nums">{setNumber}</span>
            <span aria-hidden="true">★</span>
          </div>

          <div className="card-actions">
            {isSignedInUser && (
              <button
                className="icon-button pkmn-action-btn"
                type="button"
                aria-label={`Edit profile for ${name}`}
                title="Edit your title and description"
                onClick={() => onEditProfile(name)}
                data-testid={`button-edit-profile-${cardNumber}`}
              >
                <Pencil size={14} aria-hidden="true" />
              </button>
            )}
            <input
              ref={inputRef}
              className="file-input"
              type="file"
              accept="image/*"
              aria-label={`Choose a photo for ${name}`}
              onChange={(event) => onSelectFile(name, event.currentTarget.files?.[0])}
              data-testid={`input-photo-${cardNumber}`}
            />
            <button
              className="icon-button pkmn-action-btn"
              type="button"
              disabled={isProcessing}
              aria-label={photoUrl ? `Change photo for ${name}` : `Add photo for ${name}`}
              title={isProcessing ? "Preparing photo" : photoUrl ? "Change photo" : "Add a photo"}
              onClick={() => onTriggerUpload(name)}
              data-testid={`button-add-photo-${cardNumber}`}
            >
              {isProcessing ? (
                <span className="sr-only">Preparing photo</span>
              ) : photoUrl ? (
                <RefreshCw size={15} aria-hidden="true" />
              ) : (
                <ImagePlus size={15} aria-hidden="true" />
              )}
            </button>
            {photoUrl && (
              <button
                className="icon-button pkmn-action-btn remove"
                type="button"
                aria-label={`Remove photo for ${name}`}
                title="Remove photo"
                onClick={() => onRemovePhoto(name)}
                data-testid={`button-remove-photo-${cardNumber}`}
              >
                <Trash2 size={14} aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}

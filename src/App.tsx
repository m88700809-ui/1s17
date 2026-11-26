import { useEffect, useMemo, useRef, useState } from "react";
import { Heart, LogOut, Pencil, Search, SearchX, Sparkles, X } from "lucide-react";
import { FriendCard } from "./components/FriendCard";
import { LoginPage } from "./components/LoginPage";
import { SignInModal } from "./components/SignInModal";
import {
  FRIENDS,
  type FriendCustomProfile,
  filterFriends,
  formatResultsCount,
  getMonogram,
  loadSavedPhotos,
  loadSavedProfiles,
  savePhotos,
  saveProfiles,
} from "./lib/friends";
import { resizeImageToDataUrl } from "./lib/imageProcessor";

export default function App() {
  const [authToken, setAuthToken] = useState("");
  const [signedInFriend, setSignedInFriend] = useState("");
  const [registeredFriends, setRegisteredFriends] = useState<string[]>([]);
  const [query, setQuery] = useState("");
  const [photos, setPhotos] = useState<Record<string, string>>(loadSavedPhotos);
  const [profiles, setProfiles] = useState<Record<string, FriendCustomProfile>>(
    loadSavedProfiles
  );
  const [isCustomizeOpen, setIsCustomizeOpen] = useState(false);
  const [statusMessage, setStatusMessage] = useState("");
  const [processingName, setProcessingName] = useState("");
  const fileInputRefs = useRef<Record<string, HTMLInputElement | null>>({});

  useEffect(() => {
    const ok = savePhotos(photos);
    if (ok) {
      setStatusMessage("");
    } else {
      setStatusMessage("This browser could not save that photo. Try a smaller image.");
    }
  }, [photos]);

  useEffect(() => {
    saveProfiles(profiles);
  }, [profiles]);

  const signedInMembers = useMemo(() => {
    if (!signedInFriend) return [];
    const set = new Set(
      registeredFriends.length > 0 ? registeredFriends : [signedInFriend]
    );
    return FRIENDS.filter((name) => set.has(name));
  }, [registeredFriends, signedInFriend]);

  const filteredFriends = useMemo(
    () => filterFriends(query, signedInMembers),
    [query, signedInMembers]
  );

  const handleLoginSuccess = async (payload: {
    friendName: string;
    token: string;
    isNewAccount: boolean;
    profile?: FriendCustomProfile;
    photoDataUrl?: string;
    registeredFriends?: string[];
  }) => {
    setAuthToken(payload.token);
    setSignedInFriend(payload.friendName);
    setRegisteredFriends(
      payload.registeredFriends && payload.registeredFriends.length > 0
        ? payload.registeredFriends
        : [payload.friendName]
    );
    if (payload.profile) {
      setProfiles((prev) => ({ ...prev, [payload.friendName]: payload.profile! }));
    }
    if (payload.photoDataUrl) {
      setPhotos((prev) => ({ ...prev, [payload.friendName]: payload.photoDataUrl! }));
    }
    setQuery("");
    setStatusMessage("");

    try {
      const response = await fetch("/api/album/state", {
        headers: {
          Authorization: `Bearer ${payload.token}`,
        },
      });
      if (response.ok) {
        const data = (await response.json()) as {
          ok: boolean;
          profiles?: Record<string, FriendCustomProfile>;
          photos?: Record<string, string>;
          registeredFriends?: string[];
        };
        if (data.ok) {
          if (data.registeredFriends && data.registeredFriends.length > 0) {
            setRegisteredFriends(data.registeredFriends);
          }
          if (data.profiles) {
            setProfiles((prev) => ({ ...prev, ...data.profiles }));
          }
          if (data.photos) {
            setPhotos((prev) => ({ ...prev, ...data.photos }));
          }
        }
      }
    } catch {
      // Keep cached local data if state fetch fails
    }
  };

  const handleSignOut = async () => {
    const token = authToken;
    setAuthToken("");
    setSignedInFriend("");
    setRegisteredFriends([]);
    setIsCustomizeOpen(false);
    setQuery("");
    if (token) {
      try {
        await fetch("/api/auth/logout", {
          method: "POST",
          headers: { Authorization: `Bearer ${token}` },
        });
      } catch {
        // Ignore network error during logout
      }
    }
  };

  const handleSelectFile = async (name: string, file?: File) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setStatusMessage("Choose an image file to add a photo.");
      return;
    }

    setStatusMessage("");
    setProcessingName(name);
    try {
      const compressedDataUrl = await resizeImageToDataUrl(file);
      setPhotos((prev) => ({ ...prev, [name]: compressedDataUrl }));

      if (name === signedInFriend && authToken) {
        await fetch("/api/my-photo", {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${authToken}`,
          },
          body: JSON.stringify({ photoDataUrl: compressedDataUrl }),
        });
      }
    } catch (error) {
      setStatusMessage(
        error instanceof Error ? error.message : "Could not add that image."
      );
    } finally {
      setProcessingName("");
      const inputEl = fileInputRefs.current[name];
      if (inputEl) {
        inputEl.value = "";
      }
    }
  };

  const handleTriggerUpload = (name: string) => {
    fileInputRefs.current[name]?.click();
  };

  const handleRemovePhoto = async (name: string) => {
    setPhotos((prev) => {
      const next = { ...prev };
      delete next[name];
      return next;
    });

    if (name === signedInFriend && authToken) {
      try {
        await fetch("/api/my-photo", {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${authToken}`,
          },
          body: JSON.stringify({ photoDataUrl: null }),
        });
      } catch {
        // Ignore sync error
      }
    }
  };

  const handleCompleteCustomize = async (payload: {
    friendName: string;
    profile: FriendCustomProfile;
    photoDataUrl?: string;
  }): Promise<string | null> => {
    try {
      const response = await fetch("/api/profile", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({
          friendName: payload.friendName,
          instagramHandle: payload.profile.instagramHandle || "",
          title: payload.profile.title || "",
          description: payload.profile.description || "",
          photoDataUrl: payload.photoDataUrl,
        }),
      });

      const data = (await response.json()) as {
        ok: boolean;
        profile?: FriendCustomProfile;
        photoDataUrl?: string;
        error?: string;
      };

      if (response.status === 401) {
        setAuthToken("");
        setSignedInFriend("");
        setIsCustomizeOpen(false);
        return null;
      }

      if (!response.ok || !data.ok) {
        return data.error || "Could not save your card right now.";
      }

      setProfiles((prev) => ({
        ...prev,
        [payload.friendName]: data.profile || payload.profile,
      }));
      if (data.photoDataUrl || payload.photoDataUrl) {
        setPhotos((prev) => ({
          ...prev,
          [payload.friendName]: (data.photoDataUrl || payload.photoDataUrl)!,
        }));
      }
      setIsCustomizeOpen(false);
      return null;
    } catch {
      return "Could not reach the server. Please try again.";
    }
  };

  if (!authToken || !signedInFriend) {
    return <LoginPage onSuccess={handleLoginSuccess} />;
  }

  const signedInProfile = profiles[signedInFriend];
  const signedInPhoto = photos[signedInFriend];
  const needsCardSetup = !signedInProfile?.title;

  return (
    <main className="page-shell" data-testid="page-friend-scrapbook">
      <header className="topbar">
        <div className="brand" data-testid="brand-friend-album">
          <span className="brand-mark">
            <Heart size={18} strokeWidth={2.7} aria-hidden="true" />
          </span>
          <span>the friend album</span>
        </div>

        <div className="top-note hidden-mobile-note">a little corner of the internet</div>

        <div className="topbar-auth">
          <div className="signed-in-bar" data-testid="signed-in-user-bar">
            <button
              type="button"
              className="signed-in-pill"
              onClick={() => setIsCustomizeOpen(true)}
              title="Customize your card"
              data-testid="button-edit-my-card"
            >
              <span className="signed-in-avatar" aria-hidden="true">
                {signedInPhoto ? (
                  <img src={signedInPhoto} alt="" referrerPolicy="no-referrer" />
                ) : (
                  getMonogram(signedInFriend)
                )}
              </span>
              <span className="signed-in-name">{signedInFriend}</span>
              {signedInProfile?.title && (
                <span className="signed-in-trait">· {signedInProfile.title}</span>
              )}
              <Pencil size={12} aria-hidden="true" />
            </button>
            <button
              type="button"
              className="icon-button"
              onClick={handleSignOut}
              aria-label="Sign out"
              title="Sign out"
              data-testid="button-sign-out"
            >
              <LogOut size={15} aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>

      <section className="hero" aria-labelledby="page-title">
        <div>
          <p className="eyebrow">friends, in no particular order</p>
          <h1 id="page-title">
            The people
            <br />
            who make <em>the group.</em>
          </h1>
        </div>

        <div
          className="count-stamp"
          aria-label={`${signedInMembers.length} ${signedInMembers.length === 1 ? "friend" : "friends"} signed in`}
          data-testid="text-friend-count"
        >
          <strong>{signedInMembers.length}</strong>
          <span>{signedInMembers.length === 1 ? "good human" : "good humans"}</span>
        </div>
      </section>

      {needsCardSetup && (
        <section className="customize-banner" aria-label="Card setup prompt">
          <div className="customize-banner-copy">
            <Sparkles size={16} className="customize-banner-icon" aria-hidden="true" />
            <span>
              Welcome, <strong>{signedInFriend}</strong>! Add your Instagram photo and
              a trait like <em>bouhali</em> or <em>3anter</em> to your card.
            </span>
          </div>
          <button
            type="button"
            className="btn-primary"
            onClick={() => setIsCustomizeOpen(true)}
            data-testid="button-open-customize"
          >
            Customize my card
          </button>
        </section>
      )}

      <section className="controls" aria-label="Find a friend">
        <label className="search-wrap">
          <span className="sr-only">Search friends by name</span>
          <Search size={18} className="search-icon" aria-hidden="true" />
          <input
            className="search-input"
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Find someone by name..."
            data-testid="input-search-friends"
          />
          {query && (
            <button
              className="icon-button"
              type="button"
              style={{ position: "absolute", right: 8, top: "50%", transform: "translateY(-50%)" }}
              onClick={() => setQuery("")}
              aria-label="Clear search"
              data-testid="button-clear-search"
            >
              <X size={15} aria-hidden="true" />
            </button>
          )}
        </label>

        <div
          className="result-count"
          aria-live="polite"
          data-testid="text-results-count"
        >
          {formatResultsCount(filteredFriends.length, signedInMembers.length)}
        </div>
      </section>

      {statusMessage && (
        <p
          role="status"
          className="result-count"
          style={{ color: "hsl(var(--destructive))", paddingBottom: 12 }}
          data-testid="status-photo-message"
        >
          {statusMessage}
        </p>
      )}

      <section
        className="cards-grid"
        aria-label="Friend cards"
        data-testid="grid-friend-cards"
      >
        {filteredFriends.length > 0 ? (
          filteredFriends.map((name) => {
            const index = FRIENDS.indexOf(name);
            return (
              <FriendCard
                key={name}
                name={name}
                index={index}
                photoUrl={photos[name]}
                customProfile={profiles[name]}
                isSignedInUser={signedInFriend === name}
                isProcessing={processingName === name}
                inputRef={(el) => {
                  fileInputRefs.current[name] = el;
                }}
                onSelectFile={handleSelectFile}
                onTriggerUpload={handleTriggerUpload}
                onRemovePhoto={handleRemovePhoto}
                onEditProfile={() => setIsCustomizeOpen(true)}
              />
            );
          })
        ) : (
          <div className="empty-state" data-testid="empty-no-friends">
            <SearchX
              size={25}
              color="hsl(var(--primary))"
              aria-hidden="true"
              style={{ marginBottom: 12 }}
            />
            <h2>No one by that name.</h2>
            <p>Try another search and we’ll look again.</p>
          </div>
        )}
      </section>

      <footer className="footer-note">
        <span>
          {signedInMembers.length}{" "}
          {signedInMembers.length === 1 ? "friend" : "friends"} signed in. Room
          for your memories.
        </span>
        <span>Photos stay in this browser</span>
      </footer>

      <SignInModal
        isOpen={isCustomizeOpen}
        friendName={signedInFriend}
        authToken={authToken}
        existingPhotos={photos}
        existingProfiles={profiles}
        onClose={() => setIsCustomizeOpen(false)}
        onCompleteCustomize={handleCompleteCustomize}
      />
    </main>
  );
}

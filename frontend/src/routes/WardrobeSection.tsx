import { useEffect, useRef, useState, type CSSProperties } from "react";
import { Outlet, useLocation, useMatch } from "react-router-dom";
import { WardrobeGalleryPage } from "./WardrobeGalleryPage";
import { WardrobeViewerPage } from "./WardrobeViewerPage";

const WIDTH_QUERY = "(min-width: 1024px)";

function useWideScreen(): boolean {
  const [wide, setWide] = useState<boolean>(() => {
    try {
      return typeof window !== "undefined" && typeof window.matchMedia === "function"
        ? window.matchMedia(WIDTH_QUERY).matches
        : false;
    } catch {
      return false;
    }
  });
  useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") return;
    const mq = window.matchMedia(WIDTH_QUERY);
    const onChange = (e: { matches: boolean }) => setWide(e.matches);
    setWide(mq.matches);
    if (typeof mq.addEventListener === "function") mq.addEventListener("change", onChange);
    else if (typeof mq.addListener === "function") mq.addListener(onChange);
    return () => {
      if (typeof mq.removeEventListener === "function") mq.removeEventListener("change", onChange);
      else if (typeof mq.removeListener === "function") mq.removeListener(onChange);
    };
  }, []);
  return wide;
}

const PANEL_STYLE: CSSProperties = {
  backgroundColor: "hsl(var(--card))",
  border: "1px solid hsl(var(--line))",
  padding: 24,
  position: "sticky",
  top: 16,
  maxHeight: "calc(100vh - 32px)",
  overflowY: "auto",
  minWidth: 0,
  scrollbarColor: "hsl(var(--ink-muted)) transparent",
};

const HINT_STYLE: CSSProperties = {
  color: "hsl(var(--muted-foreground))",
  fontSize: 13,
  border: "1px dashed hsl(var(--line))",
  padding: 24,
};

export function WardrobeSection() {
  const wide = useWideScreen();
  const location = useLocation();
  const match = useMatch("/wardrobe/:id");
  const chosenId = match?.params.id ?? null;

  const [galleryShown, setGalleryShown] = useState(false);
  const galleryTitleRef = useRef<HTMLHeadingElement | null>(null);
  const pendingHeadingForRef = useRef<string | null>(null);
  const savedScrollRef = useRef<number | null>(null);
  const prevChosenRef = useRef<string | null>(null);
  const lastChosenRef = useRef<string | null>(null);

  useEffect(() => {
    if (wide || !chosenId) setGalleryShown(true);
  }, [wide, chosenId]);

  useEffect(() => {
    const prev = prevChosenRef.current;
    if (chosenId) {
      lastChosenRef.current = chosenId;
      if (!prev && !wide && savedScrollRef.current !== null) {
        window.scrollTo?.(0, 0);
      }
    } else if (prev) {
      const targetId = lastChosenRef.current ?? prev;
      if (!wide && savedScrollRef.current !== null) {
        window.scrollTo?.(0, savedScrollRef.current);
      }
      pendingHeadingForRef.current = null;
      const tile =
        Array.from(document.querySelectorAll<HTMLElement>("[data-garment-id]")).find(
          (el) => el.dataset.garmentId === targetId
        ) ?? null;
      if (tile) tile.focus({ preventScroll: true });
      else if (galleryTitleRef.current) galleryTitleRef.current.focus({ preventScroll: true });
    }
    prevChosenRef.current = chosenId;
  }, [chosenId, wide]);

  const onHeading = (el: HTMLElement | null) => {
    if (el && pendingHeadingForRef.current && chosenId && pendingHeadingForRef.current === chosenId) {
      pendingHeadingForRef.current = null;
      el.focus({ preventScroll: true });
    }
  };

  const onCardOpen = (id: string) => {
    pendingHeadingForRef.current = id;
    lastChosenRef.current = id;
    if (!wide) savedScrollRef.current = window.scrollY;
  };

  const panelNode = wide
    ? chosenId
      ? (
        <aside
          key={chosenId}
          aria-label="Chosen garment"
          ref={(el) => {
            if (el) el.scrollTop = 0;
          }}
          style={PANEL_STYLE}
        >
          <WardrobeViewerPage garmentId={chosenId} panel search={location.search} headingRef={onHeading} />
        </aside>
      )
      : <div style={HINT_STYLE}>Choose a garment to see it here.</div>
    : undefined;

  const showGallery = wide || !chosenId || galleryShown;

  return (
    <>
      {showGallery ? (
        <div hidden={!wide && !!chosenId}>
          <WardrobeGalleryPage
            chosenId={chosenId}
            panel={panelNode}
            onCardOpen={onCardOpen}
            titleRef={galleryTitleRef}
          />
        </div>
      ) : (
        <div hidden />
      )}
      {!wide && chosenId ? (
        <WardrobeViewerPage garmentId={chosenId} search={location.search} headingRef={onHeading} />
      ) : null}
      <Outlet />
    </>
  );
}

import { useEffect, useState } from "react";

export type ViewportMode = "desktop" | "compact-desktop" | "mobile-landscape";

function classifyViewport(width: number, height: number): ViewportMode {
  if (width > height && width <= 960 && height <= 500) {
    return "mobile-landscape";
  }

  if (width >= 1680 && height >= 900) {
    return "desktop";
  }

  return "compact-desktop";
}

function getCurrentViewportMode(): ViewportMode {
  if (typeof window === "undefined") return "desktop";
  return classifyViewport(window.innerWidth, window.innerHeight);
}

export function useViewportMode(): ViewportMode {
  const [viewportMode, setViewportMode] = useState<ViewportMode>(() => getCurrentViewportMode());

  useEffect(() => {
    function handleResize() {
      setViewportMode(getCurrentViewportMode());
    }

    handleResize();
    window.addEventListener("resize", handleResize);
    window.addEventListener("orientationchange", handleResize);
    return () => {
      window.removeEventListener("resize", handleResize);
      window.removeEventListener("orientationchange", handleResize);
    };
  }, []);

  return viewportMode;
}

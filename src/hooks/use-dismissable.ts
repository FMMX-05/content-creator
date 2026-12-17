import { useEffect, useRef, type RefObject } from "react";

export type DismissReason = "escape" | "outside";

/**
 * Calls onDismiss when the user presses Escape, or presses anywhere outside the container,
 * while `active` is true. Use it for any popup that should close by itself.
 * It only listens while the popup is open, and cleans up when it closes.
 */
export function useDismissable(
  containerRef: RefObject<HTMLElement | null>,
  active: boolean,
  onDismiss: (reason: DismissReason) => void,
) {
  const latest = useRef(onDismiss);
  useEffect(() => {
    latest.current = onDismiss;
  });

  useEffect(() => {
    if (!active) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") latest.current("escape");
    };
    const onPointerDown = (event: PointerEvent) => {
      const container = containerRef.current;
      if (container && event.target instanceof Node && !container.contains(event.target)) {
        latest.current("outside");
      }
    };
    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("pointerdown", onPointerDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("pointerdown", onPointerDown);
    };
  }, [active, containerRef]);
}

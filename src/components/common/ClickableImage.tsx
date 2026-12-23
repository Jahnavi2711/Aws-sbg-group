import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Maximize2, X } from "lucide-react";

interface ClickableImageProps {
  src?: string;
  alt: string;
  fallbackSrc?: string;
  caption?: string;
  className?: string;
  buttonClassName?: string;
}

export function ClickableImage({
  src,
  alt,
  fallbackSrc = "/assets/placeholders/event-workshop.jpg",
  caption,
  className = "h-full w-full object-cover",
  buttonClassName = "",
}: ClickableImageProps) {
  const initialSrc = src || fallbackSrc;
  const [resolvedSrc, setResolvedSrc] = useState(initialSrc);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    setResolvedSrc(src || fallbackSrc);
  }, [src, fallbackSrc]);

  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopImmediatePropagation();
        setOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown, true);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown, true);
    };
  }, [open]);

  return (
    <>
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          setOpen(true);
        }}
        aria-label={`View full image: ${alt}`}
        title="Click to view full image"
        className={`group relative block h-full w-full cursor-zoom-in overflow-hidden text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-aws-blue ${buttonClassName}`}
      >
        <img
          src={resolvedSrc}
          alt={alt}
          onError={() => {
            if (resolvedSrc !== fallbackSrc) {
              setResolvedSrc(fallbackSrc);
            }
          }}
          className={className}
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute bottom-2 right-2 inline-flex items-center justify-center rounded-lg border border-white/20 bg-navy-950/80 p-1 text-slate-200 opacity-0 backdrop-blur-sm transition-opacity duration-200 group-hover:opacity-100"
        >
          <Maximize2 className="h-3.5 w-3.5 text-aws-orange" />
        </span>
      </button>

      {open &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label={caption || alt}
            onClick={(e) => {
              e.stopPropagation();
              if (e.target === e.currentTarget) setOpen(false);
            }}
            className="fixed inset-0 z-[120] flex flex-col items-center justify-center bg-black/90 p-4 backdrop-blur-md sm:p-6"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="mb-4 flex w-full max-w-xl items-center justify-between gap-3 rounded-xl border border-white/15 bg-navy-950/90 px-4 py-2.5 text-slate-100"
            >
              <p className="truncate font-display text-sm font-semibold text-white">
                {caption || alt}
              </p>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close image viewer"
                className="inline-flex shrink-0 items-center justify-center rounded-lg border border-white/15 bg-white/5 p-1.5 text-slate-200 transition hover:border-aws-orange hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div
              onClick={(e) => {
                if (e.target === e.currentTarget) setOpen(false);
              }}
              className="flex flex-1 items-center justify-center"
            >
              <div className="aspect-square w-[min(82vw,440px)] max-h-[78vh] overflow-hidden rounded-full border-2 border-aws-blue/40 bg-navy-950 shadow-2xl">
                <img
                  src={resolvedSrc}
                  alt={alt}
                  className="h-full w-full object-cover"
                />
              </div>
            </div>
          </div>,
          document.body
        )}
    </>
  );
}

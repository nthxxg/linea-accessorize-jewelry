import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Play, X } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  Dialog,
  DialogContent,
  DialogTitle,
} from "@/components/ui/dialog";

// Cloudinary URLs for videos contain "/video/upload/" — images use "/image/upload/".
function isVideoUrl(url: string): boolean {
  return url.includes("/video/upload/");
}

interface Props {
  evidence: string[];
}

export default function ReturnEvidenceViewer({ evidence }: Props) {
  const { t } = useTranslation("admin");
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  if (!evidence.length) {
    return (
      <p className="text-sm text-muted-foreground italic">
        {t("returns.detail.evidenceEmpty")}
      </p>
    );
  }

  const activeUrl = activeIndex !== null ? evidence[activeIndex] : null;
  const activeIsVideo = activeUrl ? isVideoUrl(activeUrl) : false;

  return (
    <>
      <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-3">
        {evidence.map((url, idx) => {
          const isVideo = isVideoUrl(url);
          return (
            <button
              key={url}
              type="button"
              onClick={() => setActiveIndex(idx)}
              className={cn(
                "group relative aspect-square overflow-hidden rounded-md border border-border bg-muted/30",
                "hover:ring-2 hover:ring-[hsl(var(--brand))] focus:outline-none focus:ring-2 focus:ring-[hsl(var(--brand))]",
                "transition-shadow",
              )}
            >
              {isVideo ? (
                <>
                  <video
                    src={url}
                    preload="metadata"
                    muted
                    className="h-full w-full object-cover"
                  />
                  <span className="absolute inset-0 flex items-center justify-center bg-black/30 group-hover:bg-black/40">
                    <Play size={24} className="text-white" fill="white" />
                  </span>
                </>
              ) : (
                <img
                  src={url}
                  alt={t("returns.evidenceViewer.imageAlt")}
                  loading="lazy"
                  className="h-full w-full object-cover"
                />
              )}
            </button>
          );
        })}
      </div>

      <Dialog open={activeIndex !== null} onOpenChange={(o) => !o && setActiveIndex(null)}>
        <DialogContent className="max-w-3xl p-0 overflow-hidden bg-black/95 border-0">
          <DialogTitle className="sr-only">{t("returns.detail.evidence")}</DialogTitle>
          <button
            type="button"
            onClick={() => setActiveIndex(null)}
            aria-label={t("returns.evidenceViewer.closeDialog")}
            className="absolute top-3 right-3 z-10 rounded-full bg-white/10 p-2 text-white hover:bg-white/20"
          >
            <X size={18} />
          </button>
          {activeUrl && (
            activeIsVideo ? (
              <video
                src={activeUrl}
                controls
                autoPlay
                className="max-h-[80vh] w-full object-contain bg-black"
              >
                {t("returns.evidenceViewer.videoUnsupported")}
              </video>
            ) : (
              <img
                src={activeUrl}
                alt={t("returns.evidenceViewer.imageAlt")}
                className="max-h-[80vh] w-full object-contain bg-black"
              />
            )
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}

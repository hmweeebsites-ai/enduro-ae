import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { isPrivateMediaUrl, mediaPath } from "@/lib/media-links";

/** Shows a photo or video. Hidden media is fetched with the admin's session, never through a shareable link. */
export function AdminMedia({
  url,
  kind = "image",
  alt = "",
  className,
}: {
  url: string;
  kind?: string;
  alt?: string;
  className?: string;
}) {
  const isPrivate = isPrivateMediaUrl(url);
  const [blobUrl, setBlobUrl] = useState<string | null>(null);
  useEffect(() => {
    if (!isPrivate) return;
    const path = mediaPath(url);
    if (!path) return;
    let live = true;
    let made: string | null = null;
    supabase.storage
      .from("product-media")
      .download(path)
      .then(({ data }) => {
        if (!live || !data) return;
        made = URL.createObjectURL(data);
        setBlobUrl(made);
      });
    return () => {
      live = false;
      if (made) URL.revokeObjectURL(made);
      setBlobUrl(null);
    };
  }, [url, isPrivate]);
  const src = isPrivate ? blobUrl : url;
  if (!src) return null;
  return kind === "video" ? (
    <video src={src} muted playsInline preload="metadata" className={className} />
  ) : (
    <img src={src} alt={alt} className={className} />
  );
}

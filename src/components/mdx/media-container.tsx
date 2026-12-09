/* eslint-disable @next/next/no-img-element */

interface MediaContainerProps {
  src: string;
  alt?: string;
  type?: "image" | "video";
  className?: string;
}

export function MediaContainer({
  src,
  alt = "",
  type = "image",
  className = "",
}: MediaContainerProps) {
  return (
    <div
      className={`my-6 ring-4 ring-muted w-full max-h-[380px] rounded-xl overflow-hidden border border-border flex items-center justify-center bg-muted/20 ${className}`}
    >
      {type === "image" ? (
        <img
          src={src}
          alt={alt}
          loading="lazy"
          decoding="async"
          className="w-full h-full object-contain max-w-full max-h-[380px]"
        />
      ) : (
        <video
          src={src}
          className="w-full h-full object-cover max-w-full max-h-[380px]"
          controls
        />
      )}
    </div>
  );
}

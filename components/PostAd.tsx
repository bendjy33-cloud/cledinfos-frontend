import type { Ad } from "@/lib/api";

type PostAdProps = {
  ad: Ad;
  locale: string;
};

function getMediaUrl(
  path?: string | null
): string | null {
  if (!path) {
    return null;
  }

  if (
    path.startsWith("http://") ||
    path.startsWith("https://") ||
    path.startsWith("//")
  ) {
    return path;
  }

  const apiUrl =
    process.env.NEXT_PUBLIC_API_URL;

  if (!apiUrl) {
    return path;
  }

  const backendUrl =
    apiUrl.replace(/\/api\/?$/, "");

  const cleanPath =
    path.replace(/^\/+/, "");

  const storagePath =
    cleanPath.startsWith("storage/")
      ? cleanPath
      : `storage/${cleanPath}`;

  return `${backendUrl}/${storagePath}`;
}

function getAdvertisementLabel(
  locale: string
): string {
  switch (locale) {
    case "ht":
      return "Piblisite";

    case "en":
      return "Advertisement";

    case "es":
      return "Publicidad";

    case "fr":
    default:
      return "Publicité";
  }
}

function getAdTitle(
  ad: Ad,
  locale: string
): string {
  switch (locale) {
    case "ht":
      return (
        ad.title_ht ||
        ad.title_fr ||
        ad.title_en ||
        ad.title_es ||
        ad.title ||
        ""
      );

    case "en":
      return (
        ad.title_en ||
        ad.title_fr ||
        ad.title_ht ||
        ad.title_es ||
        ad.title ||
        ""
      );

    case "es":
      return (
        ad.title_es ||
        ad.title_fr ||
        ad.title_en ||
        ad.title_ht ||
        ad.title ||
        ""
      );

    case "fr":
    default:
      return (
        ad.title_fr ||
        ad.title_en ||
        ad.title_ht ||
        ad.title_es ||
        ad.title ||
        ""
      );
  }
}

export default function PostAd({
  ad,
  locale,
}: PostAdProps) {
  if (!ad) {
    return null;
  }

  const imageUrl = getMediaUrl(ad.image);
  const videoUrl = getMediaUrl(ad.video);

  if (!imageUrl && !videoUrl) {
    return null;
  }

  const label =
    getAdvertisementLabel(locale);

  const adTitle =
    getAdTitle(ad, locale);

  // =====================================================
  // AD MEDIA
  // =====================================================

  const media = videoUrl ? (
    <video
      className="
        w-full
        h-auto
        max-h-[500px]
        rounded-xl
        object-contain
      "
      controls
      playsInline
      preload="metadata"
      poster={imageUrl ?? undefined}
    >
      <source src={videoUrl} />

    </video>
  ) : (
    <img
      src={imageUrl ?? ""}
      alt={adTitle || label}
      loading="lazy"
      className="
        w-full
        h-auto
        max-h-[500px]
        rounded-xl
        object-contain
      "
    />
  );

  // =====================================================
  // AD CONTENT
  // =====================================================

  const adContent = (
    <>
      {adTitle && (
        <h3
          className="
            mb-3
            text-lg
            sm:text-xl
            font-bold
            text-gray-900
            dark:text-white
            max-sm:!text-black
            hover:underline
            transition
          "
        >
          {adTitle}
        </h3>
      )}

      {media}
    </>
  );

  return (
    <section
      aria-label={label}
      className="w-full"
    >
      <div
        className="
          mb-2
          text-xs
          font-medium
          uppercase
          tracking-wide
          text-gray-500
          dark:text-gray-400
        "
      >
        {label}
      </div>

      {ad.url ? (
        <a
          href={ad.url}
          target="_blank"
          rel="noopener noreferrer sponsored"
          className="
            block
            overflow-hidden
            rounded-xl
            transition-opacity
            hover:opacity-95
          "
          aria-label={adTitle || label}
        >
          {adContent}
        </a>
      ) : (
        <div
          className="
            overflow-hidden
            rounded-xl
          "
        >
          {adContent}
        </div>
      )}
    </section>
  );
}
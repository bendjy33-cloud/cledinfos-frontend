import { Link } from "@/i18n/navigation";
import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";

import Breadcrumb from "@/components/Breadcrumb";
import ViewCounter from "@/components/ViewCounter";
import PostCard from "@/components/PostCard";
import AuthorBox from "@/components/AuthorBox";
import Comments from "@/components/Comments";
import PostImageGallery from "@/components/PostImageGallery";
import PostAd from "@/components/PostAd";

import {
  getPost,
  getRelatedPosts,
  getComments,
} from "@/lib/api";

type Props = {
  params: Promise<{
    locale: string;
    slug: string;
  }>;
};

const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL ||
  "http://localhost:3000";

const ORGANIZATION = {
  "@type": "NewsMediaOrganization",
  name: "Clé d'Infos",
  url: SITE_URL,

  logo: {
    "@type": "ImageObject",
    url: `${SITE_URL}/icon-512.png`,
  },
};

/*
|--------------------------------------------------------------------------
| LOCALIZE POST
|--------------------------------------------------------------------------
*/

function localizePost(
  post: any,
  locale: string
) {
  if (!post) return post;

  // TITLE
  const title =
    locale === "en"
      ? post.title_en ??
        post.title_fr ??
        post.title_ht ??
        post.title_es
      : locale === "ht"
        ? post.title_ht ??
          post.title_fr ??
          post.title_en ??
          post.title_es
        : locale === "es"
          ? post.title_es ??
            post.title_fr ??
            post.title_en ??
            post.title_ht
          : post.title_fr ??
            post.title_en ??
            post.title_ht ??
            post.title_es;

  // SUBTITLE
  const subtitle =
    locale === "en"
      ? post.subtitle_en ??
        post.subtitle_fr ??
        post.subtitle_ht ??
        post.subtitle_es
      : locale === "ht"
        ? post.subtitle_ht ??
          post.subtitle_fr ??
          post.subtitle_en ??
          post.subtitle_es
        : locale === "es"
          ? post.subtitle_es ??
            post.subtitle_fr ??
            post.subtitle_en ??
            post.subtitle_ht
          : post.subtitle_fr ??
            post.subtitle_en ??
            post.subtitle_ht ??
            post.subtitle_es;

  // CONTENT
  const content =
    locale === "en"
      ? post.content_en ??
        post.content_fr ??
        post.content_ht ??
        post.content_es
      : locale === "ht"
        ? post.content_ht ??
          post.content_fr ??
          post.content_en ??
          post.content_es
        : locale === "es"
          ? post.content_es ??
            post.content_fr ??
            post.content_en ??
            post.content_ht
          : post.content_fr ??
            post.content_en ??
            post.content_ht ??
            post.content_es;

  // META DESCRIPTION
  const meta_description =
    locale === "en"
      ? post.meta_description_en ??
        post.meta_description_fr ??
        post.meta_description_ht ??
        post.meta_description_es
      : locale === "ht"
        ? post.meta_description_ht ??
          post.meta_description_fr ??
          post.meta_description_en ??
          post.meta_description_es
        : locale === "es"
          ? post.meta_description_es ??
            post.meta_description_fr ??
            post.meta_description_en ??
            post.meta_description_ht
          : post.meta_description_fr ??
            post.meta_description_en ??
            post.meta_description_ht ??
            post.meta_description_es;

  // KEYWORDS
  const keywords =
    locale === "en"
      ? post.keywords_en ??
        post.keywords_fr ??
        post.keywords_ht ??
        post.keywords_es
      : locale === "ht"
        ? post.keywords_ht ??
          post.keywords_fr ??
          post.keywords_en ??
          post.keywords_es
        : locale === "es"
          ? post.keywords_es ??
            post.keywords_fr ??
            post.keywords_en ??
            post.keywords_ht
          : post.keywords_fr ??
            post.keywords_en ??
            post.keywords_ht ??
            post.keywords_es;

  // CATEGORY
  const category = post.category
    ? {
        ...post.category,

        name:
          locale === "en"
            ? post.category.name_en ??
              post.category.name_fr ??
              post.category.name_ht ??
              post.category.name_es
            : locale === "ht"
              ? post.category.name_ht ??
                post.category.name_fr ??
                post.category.name_en ??
                post.category.name_es
              : locale === "es"
                ? post.category.name_es ??
                  post.category.name_fr ??
                  post.category.name_en ??
                  post.category.name_ht
                : post.category.name_fr ??
                  post.category.name_en ??
                  post.category.name_ht ??
                  post.category.name_es,
      }
    : null;

  return {
    ...post,

    title: title ?? "",
    subtitle: subtitle ?? "",
    content: content ?? "",
    meta_description: meta_description ?? "",
    keywords: keywords ?? "",

    category,
  };
}

/*
|--------------------------------------------------------------------------
| SPLIT ARTICLE CONTENT FOR ARTICLE AD
|--------------------------------------------------------------------------
| The article advertisement is inserted after the 4th paragraph.
|
| Example:
|
| Paragraph 1
| Paragraph 2
| Paragraph 3
| Paragraph 4
|       ↓
|     AD
|       ↓
| Paragraph 5
| Paragraph 6
|
| If the article has fewer than 4 paragraphs, the ad is displayed
| after the complete article content.
|--------------------------------------------------------------------------
*/

function splitContentForAd(
  content: string,
  afterParagraph: number
): {
  before: string;
  after: string;
  inserted: boolean;
} {
  if (
    !content ||
    afterParagraph <= 0
  ) {
    return {
      before: content || "",
      after: "",
      inserted: false,
    };
  }

  const paragraphEndRegex =
    /<\/p>/gi;

  let match: RegExpExecArray | null =
    null;

  let paragraphCount = 0;

  while (
    (match =
      paragraphEndRegex.exec(
        content
      )) !== null
  ) {
    paragraphCount++;

    if (
      paragraphCount ===
      afterParagraph
    ) {
      const splitIndex =
        match.index +
        match[0].length;

      return {
        before:
          content.slice(
            0,
            splitIndex
          ),

        after:
          content.slice(
            splitIndex
          ),

        inserted: true,
      };
    }
  }

  /*
  |--------------------------------------------------------------------------
  | Fallback
  |--------------------------------------------------------------------------
  | If there are fewer than 4 paragraphs, keep the entire article in
  | "before". The advertisement will therefore appear at the end.
  |--------------------------------------------------------------------------
  */

  return {
    before: content,
    after: "",
    inserted: false,
  };
}

/*
|--------------------------------------------------------------------------
| METADATA
|--------------------------------------------------------------------------
*/

export async function generateMetadata({
  params,
}: Props): Promise<Metadata> {
  const { slug } = await params;

  const locale = await getLocale();

  const rawPost = await getPost(slug);

  if (!rawPost) {
    return {
      title: "Clé d'Infos",
    };
  }

  const post = localizePost(
    rawPost,
    locale
  );

  return {
    title: post.title,

    description:
      post.meta_description ||
      post.title,

    keywords: post.keywords
      ? post.keywords
          .split(",")
          .map((keyword: string) =>
            keyword.trim()
          )
      : [],

    alternates: {
      canonical:
        `${SITE_URL}/${locale}/posts/${post.slug}`,
    },

    openGraph: {
      title: post.title,

      description:
        post.meta_description ||
        post.title,

      url:
        `${SITE_URL}/${locale}/posts/${post.slug}`,

      siteName: "Clé d'Infos",

      type: "article",

      publishedTime:
        post.published_at,

      modifiedTime:
        post.updated_at ||
        post.published_at,

      section:
        post.category?.name,

      images: [
        {
          url:
            post.image ||
            `${SITE_URL}/placeholder.jpg`,

          width: 1200,
          height: 630,

          alt:
            post.title,
        },
      ],
    },

    twitter: {
      card: "summary_large_image",

      title:
        post.title,

      description:
        post.meta_description ||
        post.title,

      images: [
        post.image ||
        `${SITE_URL}/placeholder.jpg`,
      ],
    },
  };
}

/*
|--------------------------------------------------------------------------
| PAGE
|--------------------------------------------------------------------------
*/

export default async function PostPage({
  params,
}: Props) {
  const { slug } = await params;

  const locale = await getLocale();

  const t =
    await getTranslations("PostPage");

  /*
  |--------------------------------------------------------------------------
  | GET POST + RELATED POSTS + COMMENTS
  |--------------------------------------------------------------------------
  */

  const [
    rawPost,
    rawRelated,
    rawComments,
  ] = await Promise.all([
    getPost(slug),
    getRelatedPosts(slug),
    getComments(slug),
  ]);

  /*
  |--------------------------------------------------------------------------
  | CHECK POST
  |--------------------------------------------------------------------------
  */

  if (!rawPost) {
    return null;
  }

  /*
  |--------------------------------------------------------------------------
  | LOCALIZED POST
  |--------------------------------------------------------------------------
  */

  const post =
    localizePost(
      rawPost,
      locale
    );

  /*
  |--------------------------------------------------------------------------
  | LOCALIZED RELATED POSTS
  |--------------------------------------------------------------------------
  */

  const related =
    Array.isArray(rawRelated)
      ? rawRelated.map(
          (item: any) =>
            localizePost(
              item,
              locale
            )
        )
      : [];

  /*
  |--------------------------------------------------------------------------
  | ADS
  |--------------------------------------------------------------------------
  | Ads come directly from the post API.
  | No additional API request is made.
  |--------------------------------------------------------------------------
  */

  const ads = Array.isArray(post.ads)
    ? post.ads
    : [];

  const headerAds = ads.filter(
    (ad: any) =>
      ad.position === "header"
  );

  const sidebarAds = ads.filter(
    (ad: any) =>
      ad.position === "sidebar"
  );

  const articleAds = ads.filter(
    (ad: any) =>
      ad.position === "article"
  );

  const footerAds = ads.filter(
    (ad: any) =>
      ad.position === "footer"
  );

  /*
  |--------------------------------------------------------------------------
  | ARTICLE AD POSITION
  |--------------------------------------------------------------------------
  | The article ad will be displayed after the 4th paragraph.
  |--------------------------------------------------------------------------
  */

  const ARTICLE_AD_AFTER_PARAGRAPH = 4;

  const articleContentParts =
    splitContentForAd(
      post.content || "",
      ARTICLE_AD_AFTER_PARAGRAPH
    );

  /*
  |--------------------------------------------------------------------------
  | DATE LOCALE
  |--------------------------------------------------------------------------
  */

  const localeMap: Record<
    string,
    string
  > = {
    fr: "fr-FR",
    en: "en-US",
    ht: "fr-HT",
    es: "es-ES",
  };

  /*
  |--------------------------------------------------------------------------
  | JSON-LD
  |--------------------------------------------------------------------------
  */

  const jsonLd = {
    "@context":
      "https://schema.org",

    "@type":
      "NewsArticle",

    headline:
      post.title,

    description:
      post.meta_description ||
      post.title,

    keywords:
      post.keywords,

    articleSection:
      post.category?.name,

    image: [
      {
        "@type":
          "ImageObject",

        url:
          post.image ||
          `${SITE_URL}/placeholder.jpg`,

        width: 1200,
        height: 630,
      },
    ],

    datePublished:
      post.published_at,

    dateModified:
      post.updated_at ||
      post.published_at,

    mainEntityOfPage: {
      "@type":
        "WebPage",

      "@id":
        `${SITE_URL}/${locale}/posts/${post.slug}`,
    },

    author: {
      "@type":
        "Person",

      name:
        post.author?.name ||
        "Clé d'Infos",

      url: post.author?.slug
        ? `${SITE_URL}/${locale}/authors/${post.author.slug}`
        : SITE_URL,
    },

    publisher:
      ORGANIZATION,
  };

  /*
  |--------------------------------------------------------------------------
  | RENDER
  |--------------------------------------------------------------------------
  */

  return (
    <main
      className="
        w-full
        max-w-6xl
        mx-auto

        px-4
        sm:px-6
        lg:px-8

        pt-24
        sm:pt-28

        pb-10

        bg-[var(--background)]

        text-gray-900
        dark:text-white
      "
    >

      {/* =====================================================
          VIEW COUNTER
      ===================================================== */}

      <ViewCounter
        slug={post.slug}
      />


      {/* =====================================================
          JSON-LD
      ===================================================== */}

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html:
            JSON.stringify(jsonLd),
        }}
      />


      {/* =====================================================
          BREADCRUMB
      ===================================================== */}

      <div
        className="
          text-gray-600
          dark:text-gray-300
        "
      >
        <Breadcrumb
          items={[
            ...(post.category?.name
              ? [
                  {
                    label:
                      post.category.name,

                    href:
                      `/categories/${post.category.slug}`,
                  },
                ]
              : []),

            {
              label:
                post.title,
            },
          ]}
        />
      </div>


      {/* =====================================================
          ARTICLE HEADER
      ===================================================== */}

      <section
        className="
          mb-12

          text-gray-900
          dark:text-white
        "
      >

        {/* CATEGORY */}

        {post.category?.name && (
          <span
            className="
              inline-block

              bg-red-600
              text-white

              px-3
              py-1

              rounded-full

              text-sm
              font-semibold
            "
          >
            {post.category.name}
          </span>
        )}


        {/* =====================================================
            TITLE
        ===================================================== */}

        <h1
          className="
            text-3xl
            sm:text-4xl
            md:text-5xl

            font-bold
            leading-tight

            mt-5
            mb-4

            text-gray-900
            dark:text-white

            max-sm:!text-black
          "
        >
          {post.title}
        </h1>


        {/* =====================================================
            SUBTITLE
        ===================================================== */}

        {post.subtitle && (
          <p
            className="
              text-lg
              sm:text-xl
              md:text-2xl

              leading-relaxed

              mb-5

              text-gray-700
              dark:text-gray-200

              max-sm:!text-black
            "
          >
            {post.subtitle}
          </p>
        )}


        {/* =====================================================
            HEADER ADS
            The header ad is part of the article header.
        ===================================================== */}

        {headerAds.length > 0 && (
          <div
            className="
              mt-6
              mb-8

              space-y-6
            "
          >
            {headerAds.map(
              (ad: any) => (
                <PostAd
                  key={ad.id}
                  ad={ad}
                  locale={locale}
                />
              )
            )}
          </div>
        )}


        {/* =====================================================
            ARTICLE IMAGE / GALLERY
        ===================================================== */}

        <PostImageGallery
          mainImage={post.image}
          images={post.images}
          title={post.title}
        />

      </section>


      {/* =====================================================
          META
      ===================================================== */}

      <div
        className="
          flex
          flex-wrap

          justify-center

          gap-4
          sm:gap-6

          mb-8

          text-sm
          sm:text-base
          text-center

          text-gray-600
          dark:text-gray-300

          max-sm:!text-black
          max-sm:[&_*]:!text-black
        "
      >

        <span>
          👁️{" "}
          {post.views}{" "}
          {t("views")}
        </span>

        <span>
          📅{" "}

          {post.published_at
            ? new Date(
                post.published_at
              ).toLocaleDateString(
                localeMap[locale] ??
                  "fr-FR"
              )
            : ""}
        </span>

      </div>


      {/* =====================================================
          ARTICLE + SIDEBAR
      ===================================================== */}

      <div
        className="
          grid

          grid-cols-1
          lg:grid-cols-[minmax(0,1fr)_300px]

          gap-10
          lg:gap-12

          items-start
        "
      >

        {/* ===================================================
            MAIN ARTICLE COLUMN
        =================================================== */}

        <div
          className="
            min-w-0
          "
        >

          {/* =================================================
              ARTICLE CONTENT
          ================================================= */}

          <article
            className="
              max-w-none
              text-lg
              leading-8
              text-gray-800
              dark:text-gray-200

              [&_p]:mb-6
              [&_p]:leading-8

              [&_h1]:mt-8
              [&_h1]:mb-6
              [&_h1]:text-3xl
              [&_h1]:font-bold

              [&_h2]:mt-10
              [&_h2]:mb-5
              [&_h2]:text-2xl
              [&_h2]:font-bold

              [&_h3]:mt-8
              [&_h3]:mb-4
              [&_h3]:text-xl
              [&_h3]:font-bold

              [&_h4]:mt-6
              [&_h4]:mb-3
              [&_h4]:font-bold

              [&_strong]:font-bold

              [&_ul]:mb-6
              [&_ul]:list-disc
              [&_ul]:pl-6

              [&_ol]:mb-6
              [&_ol]:list-decimal
              [&_ol]:pl-6

              [&_li]:mb-2

              [&_blockquote]:my-6
              [&_blockquote]:border-l-4
              [&_blockquote]:border-red-600
              [&_blockquote]:pl-5
              [&_blockquote]:italic

              [&_a]:text-red-600
              [&_a]:underline

              [&_img]:my-8
              [&_img]:rounded-xl

              dark:[&_p]:text-gray-200
              dark:[&_li]:text-gray-200
              dark:[&_strong]:text-white
              dark:[&_a]:text-red-400

              max-sm:!text-black

              max-sm:[&_h1]:!text-black
              max-sm:[&_h2]:!text-black
              max-sm:[&_h3]:!text-black
              max-sm:[&_h4]:!text-black
              max-sm:[&_h5]:!text-black
              max-sm:[&_h6]:!text-black

              max-sm:[&_p]:!text-black

              max-sm:[&_li]:!text-black

              max-sm:[&_strong]:!text-black

              max-sm:[&_b]:!text-black

              max-sm:[&_em]:!text-black

              max-sm:[&_blockquote]:!text-black

              max-sm:[&_span]:!text-black

              max-sm:[&_td]:!text-black
              max-sm:[&_th]:!text-black

              max-sm:[&_figcaption]:!text-black
            "
          >

            {/* =================================================
                CONTENT BEFORE ARTICLE AD
            ================================================= */}

            <div
              dangerouslySetInnerHTML={{
                __html:
                  articleContentParts.before,
              }}
            />


            {/* =================================================
                ARTICLE ADS
                Appears after the 4th paragraph.
            ================================================= */}

            {articleAds.length > 0 && (
              <div
                className="
                  my-10
                  space-y-8
                "
              >
                {articleAds.map(
                  (ad: any) => (
                    <PostAd
                      key={ad.id}
                      ad={ad}
                      locale={locale}
                    />
                  )
                )}
              </div>
            )}


            {/* =================================================
                CONTENT AFTER ARTICLE AD
            ================================================= */}

            {articleContentParts.inserted && (
              <div
                dangerouslySetInnerHTML={{
                  __html:
                    articleContentParts.after,
                }}
              />
            )}

          </article>


          {/* =================================================
              COMMENTS
          ================================================= */}

          <section
            className="
              mt-12

              text-gray-900
              dark:text-white

              max-sm:!text-black
              max-sm:[&_*]:!text-black

              max-sm:[&_h1]:!text-black
              max-sm:[&_h2]:!text-black
              max-sm:[&_h3]:!text-black
              max-sm:[&_h4]:!text-black
              max-sm:[&_h5]:!text-black
              max-sm:[&_h6]:!text-black

              max-sm:[&_p]:!text-black

              max-sm:[&_small]:!text-black
              max-sm:[&_span]:!text-black
              max-sm:[&_label]:!text-black

              max-sm:[&_input]:!text-black
              max-sm:[&_textarea]:!text-black

              max-sm:[&_input::placeholder]:!text-gray-600
              max-sm:[&_textarea::placeholder]:!text-gray-600

              max-sm:[&_a]:!text-black
            "
          >

            <Comments
              slug={post.slug}
              initialComments={rawComments}
            />

          </section>


          {/* =================================================
              TAGS
          ================================================= */}

          {post.tags &&
            post.tags.length > 0 && (
              <section
                className="
                  mt-10

                  text-gray-900
                  dark:text-white
                "
              >

                <h3
                  className="
                    text-2xl
                    font-bold

                    mb-4

                    text-gray-900
                    dark:text-white
                  "
                >
                  {t("tags")}
                </h3>


                <div
                  className="
                    flex
                    flex-wrap

                    gap-3
                  "
                >

                  {post.tags.map(
                    (tag: any) => (
                      <Link
                        key={tag.id}
                        href={`/tags/${tag.slug}`}
                        className="
                          px-4
                          py-2

                          rounded-full

                          bg-gray-100
                          dark:bg-gray-800

                          text-gray-700
                          dark:text-gray-200

                          hover:bg-red-600
                          hover:text-white

                          transition
                        "
                      >
                        #{tag.name}
                      </Link>
                    )
                  )}

                </div>

              </section>
            )}


          {/* =================================================
              SHARE
          ================================================= */}

          <section
            className="
              mt-12

              border-t

              border-gray-200
              dark:border-gray-700

              pt-8
            "
          >

            <h3
              className="
                text-2xl
                font-bold

                mb-5

                text-gray-900
                dark:text-white
              "
            >
              {t("share")}
            </h3>


            <div
              className="
                flex
                flex-wrap

                gap-4
              "
            >

              {/* FACEBOOK */}

              <a
                target="_blank"
                rel="noopener noreferrer"

                href={
                  `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(
                    `${SITE_URL}/${locale}/posts/${post.slug}`
                  )}`
                }

                className="
                  bg-blue-600
                  hover:bg-blue-700

                  text-white

                  px-5
                  py-3

                  rounded-lg

                  font-semibold

                  transition
                "
              >
                Facebook
              </a>


              {/* WHATSAPP */}

              <a
                target="_blank"
                rel="noopener noreferrer"

                href={
                  `https://wa.me/?text=${encodeURIComponent(
                    `${SITE_URL}/${locale}/posts/${post.slug}`
                  )}`
                }

                className="
                  bg-green-600
                  hover:bg-green-700

                  text-white

                  px-5
                  py-3

                  rounded-lg

                  font-semibold

                  transition
                "
              >
                WhatsApp
              </a>


              {/* X */}

              <a
                target="_blank"
                rel="noopener noreferrer"

                href={
                  `https://twitter.com/intent/tweet?url=${encodeURIComponent(
                    `${SITE_URL}/${locale}/posts/${post.slug}`
                  )}`
                }

                className="
                  bg-black
                  hover:bg-gray-800

                  text-white

                  px-5
                  py-3

                  rounded-lg

                  font-semibold

                  transition
                "
              >
                X
              </a>

            </div>

          </section>


          {/* =================================================
              AUTHOR
          ================================================= */}

          <section
            className="
              mt-10

              text-gray-900
              dark:text-white

              max-sm:!text-black
              max-sm:[&_*]:!text-black

              max-sm:[&_h1]:!text-black
              max-sm:[&_h2]:!text-black
              max-sm:[&_h3]:!text-black
              max-sm:[&_h4]:!text-black
              max-sm:[&_h5]:!text-black
              max-sm:[&_h6]:!text-black

              max-sm:[&_p]:!text-black
              max-sm:[&_span]:!text-black
              max-sm:[&_small]:!text-black

              max-sm:[&_a]:!text-black

              max-sm:[&_strong]:!text-black
              max-sm:[&_b]:!text-black
            "
          >

            <AuthorBox
              author={
                post.author
              }

              published_at={
                post.published_at
              }
            />

          </section>

        </div>


        {/* ===================================================
            SIDEBAR ADS
        =================================================== */}

        {sidebarAds.length > 0 && (
          <aside
            className="
              hidden
              lg:block

              w-full

              lg:sticky
              lg:top-28

              space-y-8
            "
          >

            {sidebarAds.map(
              (ad: any) => (
                <PostAd
                  key={ad.id}
                  ad={ad}
                  locale={locale}
                />
              )
            )}

          </aside>
        )}

      </div>


      {/* =====================================================
          FOOTER ADS
      ===================================================== */}

      {footerAds.length > 0 && (
        <section
          className="
            mt-12
            mb-10

            space-y-8
          "
        >

          {footerAds.map(
            (ad: any) => (
              <PostAd
                key={ad.id}
                ad={ad}
                locale={locale}
              />
            )
          )}

        </section>
      )}


      {/* =====================================================
          RELATED POSTS
      ===================================================== */}

      {related.length > 0 && (
        <section
          className="
            mt-20
            max-sm:mt-4

            max-sm:!text-black
          "
        >

          <h2
            className="
              text-3xl
              sm:text-4xl

              font-bold

              mb-8

              text-gray-900
              dark:text-white

              max-sm:!text-black
              max-sm:!opacity-100
              max-sm:!visible
            "
          >
            {t("related")}
          </h2>


          <div
            className="
              grid

              grid-cols-1
              sm:grid-cols-2
              lg:grid-cols-3

              gap-6
              md:gap-8
            "
          >

            {related.map(
              (item: any) => (
                <PostCard
                  key={item.id}
                  post={item}
                />
              )
            )}

          </div>

        </section>
      )}

    </main>
  );
}
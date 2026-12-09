import { ImageResponse } from "next/og";
import { buildOgFonts, getOgFontData, ogSize, ogStyles } from "@/lib/og";
import { SITE } from "@/lib/site";

export const dynamic = "force-static";

export const alt = SITE.fullTitle;
export const size = ogSize;
export const contentType = "image/png";

export default async function Image() {
  try {
    const fontData = await getOgFontData();

    return new ImageResponse(
      (
        <div style={ogStyles.outerWrapper}>
          <div style={ogStyles.wrapper}>
            <div style={ogStyles.badge}>Rajarshi&apos;s Online Notes</div>
            <div style={ogStyles.mainContainer}>
              <div style={ogStyles.title}>{SITE.name}</div>
              <div style={ogStyles.description}>{SITE.tagline}</div>
            </div>
            <div style={ogStyles.footer}>
              <span>OS · ML · DL · DSA</span>
              <span>{SITE.author}</span>
            </div>
          </div>
        </div>
      ),
      {
        ...size,
        fonts: buildOgFonts(fontData),
      }
    );
  } catch (error) {
    console.error("Error generating OpenGraph image:", error);
    return new Response(
      `Failed to generate image: ${error instanceof Error ? error.message : "Unknown error"}`,
      { status: 500 }
    );
  }
}

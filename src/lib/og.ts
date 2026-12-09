import { readFile } from "node:fs/promises";
import path from "node:path";

const toArrayBuffer = (buf: Buffer): ArrayBuffer =>
  buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength) as ArrayBuffer;

export interface OgFontData {
  cabinetGrotesk: ArrayBuffer;
  clashDisplay: ArrayBuffer;
}

export async function getOgFontData(): Promise<OgFontData | null> {
  try {
    const fontsDir = path.join(process.cwd(), "public", "fonts");
    const [cabinetGrotesk, clashDisplay] = await Promise.all([
      readFile(path.join(fontsDir, "CabinetGrotesk-Medium.ttf")).then(toArrayBuffer),
      readFile(path.join(fontsDir, "ClashDisplay-Semibold.ttf")).then(toArrayBuffer),
    ]);
    return { cabinetGrotesk, clashDisplay };
  } catch (error) {
    console.error("Failed to load OG fonts:", error);
    return null;
  }
}

export function buildOgFonts(fontData: OgFontData | null) {
  if (!fontData) return undefined;
  return [
    {
      name: "Cabinet Grotesk",
      data: fontData.cabinetGrotesk,
      weight: 400 as const,
      style: "normal" as const,
    },
    {
      name: "Cabinet Grotesk",
      data: fontData.cabinetGrotesk,
      weight: 700 as const,
      style: "normal" as const,
    },
    {
      name: "Clash Display",
      data: fontData.clashDisplay,
      weight: 600 as const,
      style: "normal" as const,
    },
  ];
}

export const ogSize = {
  width: 1200,
  height: 630,
};

export const ogStyles = {
  outerWrapper: {
    height: "100%",
    width: "100%",
    display: "flex",
    flexDirection: "column",
    backgroundColor: "#ffffff",
    padding: "40px",
  },
  wrapper: {
    height: "100%",
    width: "100%",
    display: "flex",
    flexDirection: "column",
    justifyContent: "space-between",
    backgroundColor: "#fafafa",
    padding: "48px",
    border: "1px solid #e5e5e5",
    borderRadius: "16px",
  },
  badge: {
    display: "flex",
    alignItems: "center",
    fontFamily: "Cabinet Grotesk",
    fontSize: "18px",
    fontWeight: "700",
    color: "#525252",
    backgroundColor: "#ffffff",
    border: "1px solid #e5e5e5",
    borderRadius: "999px",
    padding: "8px 18px",
    alignSelf: "flex-start",
  },
  mainContainer: {
    display: "flex",
    flexDirection: "column",
    alignItems: "flex-start",
  },
  title: {
    fontFamily: "Clash Display",
    fontSize: "56px",
    fontWeight: "600",
    lineHeight: "1.1",
    textAlign: "left",
    color: "#111111",
    marginBottom: "18px",
    letterSpacing: "-0.025em",
    maxWidth: "980px",
  },
  description: {
    fontFamily: "Cabinet Grotesk",
    fontSize: "24px",
    fontWeight: "400",
    lineHeight: "1.45",
    textAlign: "left",
    maxWidth: "860px",
    color: "#525252",
  },
  footer: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    width: "100%",
    borderTop: "1px solid #e5e5e5",
    paddingTop: "24px",
    fontFamily: "Cabinet Grotesk",
    fontSize: "20px",
    color: "#525252",
  },
} as const;

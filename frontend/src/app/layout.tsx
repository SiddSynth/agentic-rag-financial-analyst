import type { Metadata } from "next";
import { IBM_Plex_Mono, Instrument_Serif, Newsreader, Source_Sans_3 } from "next/font/google";
import "./globals.css";

const instrumentSerif = Instrument_Serif({
  weight: ["400"],
  style: ["normal", "italic"],
  subsets: ["latin"],
  variable: "--font-display",
  display: "swap",
});

const newsreader = Newsreader({
  weight: ["400", "500", "600"],
  style: ["normal", "italic"],
  subsets: ["latin"],
  variable: "--font-editorial",
  display: "swap",
});

const sourceSans = Source_Sans_3({
  weight: ["400", "500", "600"],
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
});

const ibmPlexMono = IBM_Plex_Mono({
  weight: ["400", "500"],
  subsets: ["latin"],
  variable: "--font-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "The Footnote — Agentic Financial Research",
  description:
    "An evidence-first financial research publication where every AI-generated claim links to inspectable SEC Form 10-K passages and deterministic calculations.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      className={`${instrumentSerif.variable} ${newsreader.variable} ${sourceSans.variable} ${ibmPlexMono.variable}`}
    >
      <body>
        <a href="#main-desk" className="skip-link">
          Skip to research workspace
        </a>
        {children}
      </body>
    </html>
  );
}

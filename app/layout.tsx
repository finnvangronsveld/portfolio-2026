import type { Metadata, Viewport } from "next";
import { Anton, Archivo, JetBrains_Mono, Yellowtail } from "next/font/google";
import TransitionProvider from "@/components/TransitionProvider";
import CharacterWheel from "@/components/CharacterWheel";
import "./globals.css";

const anton = Anton({ variable: "--font-anton", subsets: ["latin"], weight: "400" });
const archivo = Archivo({ variable: "--font-archivo", subsets: ["latin"] });
const script = Yellowtail({ variable: "--font-script", subsets: ["latin"], weight: "400" });
const mono = JetBrains_Mono({ variable: "--font-mono", subsets: ["latin"], weight: ["500", "700"] });

export const metadata: Metadata = {
  title: "Finn Vangronsveld · Choose your character",
  description: "Finn Vangronsveld from Retie, Belgium. Pick a side: personal, education or professional.",
  robots: { index: false, follow: false }, // test build on test.finnvangronsveld.be
};

export const viewport: Viewport = { themeColor: "#120818", viewportFit: "cover" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${anton.variable} ${archivo.variable} ${script.variable} ${mono.variable}`}>
      <body>
        <TransitionProvider>
          {children}
          <CharacterWheel />
        </TransitionProvider>
        <div className="grain" aria-hidden="true" />
      </body>
    </html>
  );
}

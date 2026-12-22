import { Inter, Space_Grotesk, JetBrains_Mono } from "next/font/google";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
const grotesk = Space_Grotesk({ subsets: ["latin"], variable: "--font-grotesk", display: "swap" });
const mono = JetBrains_Mono({ subsets: ["latin"], variable: "--font-mono", display: "swap" });

// Set NEXT_PUBLIC_SITE_URL to the live address when the site goes online,
// so link previews (WhatsApp, LinkedIn, X) get a full image URL.
const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
const title = "Dhiraj Dagabaj | Cloud DevOps Engineer";
const description =
  "Walk through my data centre: Cloud DevOps Engineer in Pune working with AWS, Kubernetes, Terraform and CI/CD. Experience, projects, toolkit and contact.";

export const metadata = {
  metadataBase: new URL(siteUrl),
  title,
  description,
  applicationName: "Dhiraj Dagabaj",
  authors: [{ name: "Dhiraj Dagabaj" }],
  keywords: ["Dhiraj Dagabaj", "Cloud DevOps Engineer", "AWS", "Kubernetes", "Terraform", "CI/CD", "Pune", "Portfolio"],
  openGraph: {
    type: "website",
    url: "/",
    siteName: "Dhiraj Dagabaj",
    title,
    description,
    locale: "en_IN",
  },
  twitter: { card: "summary_large_image", title, description },
};

export const viewport = {
  themeColor: "#04060a",
  colorScheme: "dark",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={`${inter.variable} ${grotesk.variable} ${mono.variable}`}>
      <body>{children}</body>
    </html>
  );
}

import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = { title: "On Point News | The News. Straight to the Point.", description: "Independent reporting and clear context across the stories shaping our world." };
export default function RootLayout({children}:{children:React.ReactNode}) { return <html lang="en"><body>{children}</body></html>; }

import type { Metadata } from "next";
import Script from "next/script";
import "./globals.css";
import "../kb.css";
import { Providers } from "./providers";
import { DndlBridge } from "@/components/DndlBridge";

export const metadata: Metadata = {
  title: "南邮知识库 | NJUPT Knowledge Archive",
  description: "南京邮电大学课程资料、保研政策与竞赛信息的开源检索站。",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="zh-CN"
      data-theme="paper"
      data-density="compact"
      suppressHydrationWarning
    >
      <head>
        <link rel="stylesheet" href="/vendor/dndl3/tokens.css" />
        <link rel="stylesheet" href="/vendor/dndl3/dndl.css" />
      </head>
      <body>
        <Script src="/vendor/dndl3/js/dndl.js" strategy="beforeInteractive" />
        <Providers>
          <DndlBridge />
          {children}
        </Providers>
      </body>
    </html>
  );
}

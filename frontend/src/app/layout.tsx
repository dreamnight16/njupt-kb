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
      data-product="njupt-kb"
      data-expression="expressive"
      suppressHydrationWarning
    >
      <head>
        <link rel="stylesheet" href="/dndl/css/dndl.css" />
      </head>
      <body>
        <Script src="/dndl/js/dndl.js" strategy="beforeInteractive" />
        <Providers>
          <DndlBridge />
          {children}
        </Providers>
      </body>
    </html>
  );
}

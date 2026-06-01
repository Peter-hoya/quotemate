import type { Metadata } from "next";
import { Noto_Sans_KR, Inter } from "next/font/google";
import { TooltipProvider } from "@/components/ui/tooltip";
import "./globals.css";

const inter = Inter({
  variable: "--font-sans",
  subsets: ["latin"],
  display: "swap",
});

const notoSansKR = Noto_Sans_KR({
  variable: "--font-kr",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "견적메이트 | AI 견적·제안서 자동화",
  description:
    "홈페이지 제작자를 위한 AI 견적·제안서 자동화 도구. 상담 입력부터 PDF 제안서 발송까지 10분 안에.",
  keywords: ["견적", "제안서", "홈페이지 제작", "AI", "자동화", "웹 에이전시"],
  openGraph: {
    title: "견적메이트 | AI 견적·제안서 자동화",
    description: "상담 입력부터 PDF 제안서 발송까지 10분 안에.",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="ko"
      className={`${inter.variable} ${notoSansKR.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col keep-all">
        <TooltipProvider>{children}</TooltipProvider>
      </body>
    </html>
  );
}

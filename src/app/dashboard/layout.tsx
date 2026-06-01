"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import {
  LayoutDashboard,
  MessageSquarePlus,
  FileText,
  FileBarChart2,
  BookTemplate,
  Settings,
  LogOut,
  Menu,
  ClipboardCheck,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Separator } from "@/components/ui/separator";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { useState } from "react";

const navItems = [
  { href: "/dashboard", label: "대시보드", icon: LayoutDashboard },
  { href: "/dashboard/leads", label: "상담 관리 및 견적 생성", icon: MessageSquarePlus },
  { href: "/dashboard/quotes", label: "견적 관리", icon: FileText },
  { href: "/dashboard/proposals", label: "제안서", icon: FileBarChart2 },
  { href: "/dashboard/contracts", label: "계약서", icon: ClipboardCheck },
  { href: "/dashboard/templates", label: "템플릿", icon: BookTemplate },
  { href: "/dashboard/settings", label: "설정", icon: Settings },
];

function SidebarContent({ pathname, onLinkClick }: { pathname: string; onLinkClick?: () => void }) {
  return (
    <div className="flex h-full flex-col">
      {/* Logo */}
      <div className="flex h-[64px] items-center px-5">
        <h1 className="text-[18px] font-bold text-[var(--tds-grey-900)]">
          견적메이트
        </h1>
      </div>

      <Separator />

      {/* Navigation */}
      <nav className="flex-1 space-y-1 px-3 pt-4">
        {navItems.map((item) => {
          const isActive = pathname === item.href || 
            (item.href !== "/dashboard" && pathname.startsWith(item.href));
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onLinkClick}
              className={`
                flex items-center gap-3 rounded-[12px] px-3 py-2.5 text-[14px] font-medium
                transition-colors duration-[var(--motion-fast)]
                ${
                  isActive
                    ? "bg-[var(--tds-blue-50)] text-[var(--tds-blue-500)]"
                    : "text-[var(--tds-grey-600)] hover:bg-[var(--tds-grey-100)] hover:text-[var(--tds-grey-900)]"
                }
              `}
            >
              <item.icon className={`h-5 w-5 ${isActive ? "text-[var(--tds-blue-500)]" : ""}`} />
              {item.label}
            </Link>
          );
        })}
      </nav>

      {/* User section */}
      <div className="border-t border-[var(--tds-grey-200)] p-4">
        <div className="flex items-center gap-3">
          <Avatar className="h-8 w-8">
            <AvatarFallback className="bg-[var(--tds-blue-50)] text-[var(--tds-blue-500)] text-[12px] font-bold">
              QM
            </AvatarFallback>
          </Avatar>
          <div className="flex-1 min-w-0">
            <p className="text-[13px] font-medium text-[var(--tds-grey-800)] truncate">
              내 워크스페이스
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const supabase = createClient();
  const [mobileOpen, setMobileOpen] = useState(false);

  async function handleLogout() {
    await supabase.auth.signOut();
    router.push("/login");
  }

  return (
    <div className="flex h-screen overflow-hidden bg-[var(--tds-grey-50)]">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-[240px] lg:flex-col bg-white border-r border-[var(--tds-grey-200)]">
        <SidebarContent pathname={pathname} />
      </aside>

      {/* Mobile Sidebar */}
      <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetContent side="left" className="w-[240px] p-0">
          <SidebarContent pathname={pathname} onLinkClick={() => setMobileOpen(false)} />
        </SheetContent>
      </Sheet>

      {/* Main Content */}
      <div className="flex flex-1 flex-col overflow-hidden">
        {/* Header */}
        <header className="flex h-[64px] items-center gap-4 border-b border-[var(--tds-grey-200)] bg-white px-4 lg:px-6">
          {/* Mobile menu button */}
          <Button
            variant="ghost"
            size="icon"
            className="lg:hidden"
            onClick={() => setMobileOpen(true)}
          >
            <Menu className="h-5 w-5" />
          </Button>

          <div className="flex-1" />

          {/* Actions */}
          <Button
            variant="ghost"
            size="sm"
            onClick={handleLogout}
            className="text-[13px] text-[var(--tds-grey-500)] hover:text-[var(--tds-grey-700)]"
          >
            <LogOut className="mr-1.5 h-4 w-4" />
            로그아웃
          </Button>
        </header>

        {/* Page Content */}
        <main className="flex-1 overflow-y-auto p-4 lg:p-6">
          <div className="mx-auto max-w-[1280px]">{children}</div>
        </main>
      </div>
    </div>
  );
}

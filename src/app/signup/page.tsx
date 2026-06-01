"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import Link from "next/link";
import { useRouter } from "next/navigation";

export default function SignupPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const router = useRouter();
  const supabase = createClient();

  async function handleSignup(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { full_name: name },
        emailRedirectTo: `${window.location.origin}/auth/callback`,
      },
    });

    if (error) {
      setError("회원가입에 실패했어요. 입력 정보를 확인해주세요.");
      setLoading(false);
      return;
    }

    setSuccess(true);
    setLoading(false);
  }

  if (success) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[var(--tds-grey-50)] px-4">
        <Card className="w-full max-w-[400px] shadow-[var(--shadow-standard)]">
          <CardContent className="pt-8 pb-8 text-center space-y-3">
            <div className="mx-auto w-12 h-12 rounded-full bg-[rgba(34,197,94,0.15)] flex items-center justify-center">
              <svg className="w-6 h-6 text-[var(--tds-green-500)]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <h2 className="text-[18px] font-bold text-[var(--tds-grey-900)]">
              인증 이메일을 보냈어요
            </h2>
            <p className="text-[14px] text-[var(--tds-grey-600)]">
              {email}로 전송된 링크를 클릭하면 가입이 완료됩니다.
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-[var(--tds-grey-50)] px-4">
      <Card className="w-full max-w-[400px] shadow-[var(--shadow-standard)]">
        <CardHeader className="text-center">
          <CardTitle className="text-[22px] font-bold text-[var(--tds-grey-900)]">
            회원가입
          </CardTitle>
          <CardDescription className="text-[14px] text-[var(--tds-grey-500)]">
            견적메이트를 시작하세요
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSignup} className="space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="name" className="text-[13px] text-[var(--tds-grey-700)]">
                이름
              </Label>
              <Input
                id="name"
                type="text"
                placeholder="홍길동"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                className="h-[48px] rounded-[14px] border-[var(--tds-grey-200)] bg-[rgba(0,23,51,0.02)] text-[15px]"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="email" className="text-[13px] text-[var(--tds-grey-700)]">
                이메일
              </Label>
              <Input
                id="email"
                type="email"
                placeholder="hello@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="h-[48px] rounded-[14px] border-[var(--tds-grey-200)] bg-[rgba(0,23,51,0.02)] text-[15px]"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="password" className="text-[13px] text-[var(--tds-grey-700)]">
                비밀번호
              </Label>
              <Input
                id="password"
                type="password"
                placeholder="6자 이상 입력하세요"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                minLength={6}
                className="h-[48px] rounded-[14px] border-[var(--tds-grey-200)] bg-[rgba(0,23,51,0.02)] text-[15px]"
              />
            </div>

            {error && (
              <p className="text-[13px] text-[var(--tds-red-500)]">{error}</p>
            )}

            <Button
              type="submit"
              disabled={loading}
              className="w-full h-[48px] rounded-[16px] bg-[var(--tds-blue-500)] text-[15px] font-semibold text-white hover:bg-[var(--tds-blue-600)]"
            >
              {loading ? "가입 중..." : "회원가입"}
            </Button>
          </form>

          <p className="mt-4 text-center text-[13px] text-[var(--tds-grey-500)]">
            이미 계정이 있으신가요?{" "}
            <Link href="/login" className="text-[var(--tds-blue-500)] font-medium hover:underline">
              로그인
            </Link>
          </p>
        </CardContent>
      </Card>
    </div>
  );
}

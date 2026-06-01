"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { createBrowserClient } from "@supabase/ssr";
import { Save, Upload, Trash2, Building2, Stamp } from "lucide-react";

interface CompanySettings {
  company_name: string;
  representative: string;
  business_number: string;
  address: string;
  phone: string;
  email: string;
  bank_name: string;
  bank_account: string;
  bank_holder: string;
  seal_base64: string; // 직인 이미지 base64
  logo_base64: string; // 로고 이미지 base64
  special_terms: string; // 기본 특약사항
}

const defaultSettings: CompanySettings = {
  company_name: "",
  representative: "",
  business_number: "",
  address: "",
  phone: "",
  email: "",
  bank_name: "",
  bank_account: "",
  bank_holder: "",
  seal_base64: "",
  logo_base64: "",
  special_terms: `1. 본 계약의 내용은 쌍방 합의 하에 변경할 수 있다.\n2. 프로젝트 범위 외 추가 작업 발생 시 별도 협의한다.\n3. 납품된 결과물의 저작권은 잔금 완납 시 수요자에게 이전된다.\n4. 천재지변 등 불가항력적 사유 발생 시 쌍방 협의하여 일정을 조정할 수 있다.`,
};

export default function SettingsPage() {
  const [settings, setSettings] = useState<CompanySettings>(defaultSettings);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const logoInputRef = useRef<HTMLInputElement>(null);

  const supabase = createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );

  const loadSettings = useCallback(async () => {
    setLoading(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data: membership } = await supabase
        .from("workspace_members")
        .select("workspace_id")
        .eq("user_id", user.id)
        .limit(1)
        .single();

      if (!membership) return;

      const { data: workspace } = await supabase
        .from("workspaces")
        .select("settings")
        .eq("id", membership.workspace_id)
        .single();

      if (workspace?.settings && typeof workspace.settings === "object") {
        setSettings({ ...defaultSettings, ...(workspace.settings as Partial<CompanySettings>) });
      }
    } catch (err) {
      console.error("Settings load error:", err);
    } finally {
      setLoading(false);
    }
  }, [supabase]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadSettings();
  }, [loadSettings]);

  async function handleSave() {
    setSaving(true);
    setMessage(null);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("인증 필요");

      const { data: membership } = await supabase
        .from("workspace_members")
        .select("workspace_id")
        .eq("user_id", user.id)
        .limit(1)
        .single();

      if (!membership) throw new Error("워크스페이스 없음");

      const { error } = await supabase
        .from("workspaces")
        .update({ settings: settings as unknown as Record<string, unknown> })
        .eq("id", membership.workspace_id);

      if (error) throw error;

      setMessage({ type: "success", text: "설정이 저장되었습니다." });
    } catch (err) {
      console.error("Settings save error:", err);
      setMessage({ type: "error", text: "저장에 실패했습니다." });
    } finally {
      setSaving(false);
    }
  }

  function handleSealUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 500 * 1024) {
      setMessage({ type: "error", text: "직인 이미지는 500KB 이하만 가능합니다." });
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      setSettings((prev) => ({
        ...prev,
        seal_base64: reader.result as string,
      }));
    };
    reader.readAsDataURL(file);
  }

  function handleLogoUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 500 * 1024) {
      setMessage({ type: "error", text: "로고 이미지는 500KB 이하만 가능합니다." });
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      setSettings((prev) => ({
        ...prev,
        logo_base64: reader.result as string,
      }));
    };
    reader.readAsDataURL(file);
  }

  function updateField(field: keyof CompanySettings, value: string) {
    setSettings((prev) => ({ ...prev, [field]: value }));
  }

  const inputClass =
    "h-[48px] rounded-[14px] border-[var(--tds-grey-200)] bg-[rgba(0,23,51,0.02)] text-[15px] placeholder:text-[var(--tds-grey-400)] focus:border-[var(--tds-blue-500)]";

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="h-6 w-6 animate-spin rounded-full border-2 border-[var(--tds-blue-500)] border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-[22px] font-bold text-[var(--tds-grey-900)]">설정</h1>
          <p className="mt-1 text-[14px] text-[var(--tds-grey-500)]">
            견적서에 표시될 회사 정보를 설정하세요
          </p>
        </div>
        <Button
          onClick={handleSave}
          disabled={saving}
          className="h-[40px] rounded-[12px] bg-[var(--tds-blue-500)] text-[14px] font-semibold text-white hover:bg-[var(--tds-blue-600)]"
        >
          <Save className="mr-1.5 h-4 w-4" />
          {saving ? "저장 중..." : "저장"}
        </Button>
      </div>

      {message && (
        <div
          className={`rounded-[12px] p-3 text-[13px] font-medium ${
            message.type === "success"
              ? "bg-[var(--tds-green-50)] text-[var(--tds-green-500)]"
              : "bg-[rgba(240,68,82,0.08)] text-[var(--tds-red-500)]"
          }`}
        >
          {message.text}
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Left Column: Company Info & Deposit Info */}
        <div className="space-y-6">
          {/* 회사 기본 정보 */}
          <Card className="shadow-[var(--shadow-standard)] border-none">
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-[16px] font-semibold text-[var(--tds-grey-900)]">
                <Building2 className="h-5 w-5 text-[var(--tds-blue-500)]" />
                회사 정보
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 pt-0">
              <div className="space-y-1.5">
                <Label className="text-[13px] text-[var(--tds-grey-700)]">회사명 / 상호</Label>
                <Input
                  placeholder="OO웹에이전시"
                  value={settings.company_name}
                  onChange={(e) => updateField("company_name", e.target.value)}
                  className={inputClass}
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-[13px] text-[var(--tds-grey-700)]">대표자명</Label>
                <Input
                  placeholder="홍길동"
                  value={settings.representative}
                  onChange={(e) => updateField("representative", e.target.value)}
                  className={inputClass}
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-[13px] text-[var(--tds-grey-700)]">사업자번호</Label>
                <Input
                  placeholder="123-45-67890"
                  value={settings.business_number}
                  onChange={(e) => updateField("business_number", e.target.value)}
                  className={inputClass}
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-[13px] text-[var(--tds-grey-700)]">사업장 주소</Label>
                <Input
                  placeholder="서울시 강남구..."
                  value={settings.address}
                  onChange={(e) => updateField("address", e.target.value)}
                  className={inputClass}
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label className="text-[13px] text-[var(--tds-grey-700)]">전화번호</Label>
                  <Input
                    placeholder="02-1234-5678"
                    value={settings.phone}
                    onChange={(e) => updateField("phone", e.target.value)}
                    className={inputClass}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-[13px] text-[var(--tds-grey-700)]">이메일</Label>
                  <Input
                    placeholder="info@company.com"
                    value={settings.email}
                    onChange={(e) => updateField("email", e.target.value)}
                    className={inputClass}
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* 입금 정보 */}
          <Card className="shadow-[var(--shadow-standard)] border-none">
            <CardHeader className="pb-3">
              <CardTitle className="text-[16px] font-semibold text-[var(--tds-grey-900)]">
                입금 정보
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 pt-0">
              <div className="space-y-1.5">
                <Label className="text-[13px] text-[var(--tds-grey-700)]">은행명</Label>
                <Input
                  placeholder="국민은행"
                  value={settings.bank_name}
                  onChange={(e) => updateField("bank_name", e.target.value)}
                  className={inputClass}
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-[13px] text-[var(--tds-grey-700)]">계좌번호</Label>
                <Input
                  placeholder="123-456-7890123"
                  value={settings.bank_account}
                  onChange={(e) => updateField("bank_account", e.target.value)}
                  className={inputClass}
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-[13px] text-[var(--tds-grey-700)]">예금주</Label>
                <Input
                  placeholder="OO웹에이전시"
                  value={settings.bank_holder}
                  onChange={(e) => updateField("bank_holder", e.target.value)}
                  className={inputClass}
                />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Right Column: Logos, Seals & Special Terms */}
        <div className="space-y-6">
          {/* 로고 & 직인 업로드 (가로 배치) */}
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            {/* 회사 로고 */}
            <Card className="shadow-[var(--shadow-standard)] border-none flex flex-col h-full">
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-[16px] font-semibold text-[var(--tds-grey-900)]">
                  <Building2 className="h-5 w-5 text-[var(--tds-blue-500)]" />
                  회사 로고
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-0 flex-1 flex flex-col justify-between">
                <div>
                  <p className="mb-3 text-[13px] text-[var(--tds-grey-500)]">
                    견적서 및 계약서 상단에 표시될 회사 로고를 등록하세요 (권장 사이즈: 240 x 60px, 가로형, 투명 배경)
                  </p>
                </div>

                <div className="flex-1 flex flex-col justify-center min-h-[160px]">
                  {settings.logo_base64 ? (
                    <div className="flex flex-col items-center gap-3">
                      <div className="flex h-32 w-full items-center justify-center rounded-[16px] border-2 border-dashed border-[var(--tds-grey-200)] bg-[rgba(0,23,51,0.02)] p-4">
                        <img
                          src={settings.logo_base64}
                          alt="회사 로고"
                          className="max-h-full max-w-full object-contain"
                        />
                      </div>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setSettings((p) => ({ ...p, logo_base64: "" }))}
                        className="rounded-[10px] border-[var(--tds-red-200)] text-[13px] text-[var(--tds-red-500)]"
                      >
                        <Trash2 className="mr-1 h-3.5 w-3.5" />
                        로고 삭제
                      </Button>
                    </div>
                  ) : (
                    <div
                      onClick={() => logoInputRef.current?.click()}
                      className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-[16px] border-2 border-dashed border-[var(--tds-grey-300)] py-8 transition-colors hover:border-[var(--tds-blue-400)] hover:bg-[var(--tds-blue-50)] h-full"
                    >
                      <Upload className="h-8 w-8 text-[var(--tds-grey-400)]" />
                      <p className="text-[14px] font-medium text-[var(--tds-grey-600)]">
                        로고 이미지 업로드
                      </p>
                      <p className="text-[12px] text-[var(--tds-grey-400)]">
                        PNG / JPG · 500KB 이하
                      </p>
                    </div>
                  )}
                </div>

                <input
                  ref={logoInputRef}
                  type="file"
                  accept="image/png,image/jpeg"
                  onChange={handleLogoUpload}
                  className="hidden"
                />
              </CardContent>
            </Card>

            {/* 대표 직인 */}
            <Card className="shadow-[var(--shadow-standard)] border-none flex flex-col h-full">
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-[16px] font-semibold text-[var(--tds-grey-900)]">
                  <Stamp className="h-5 w-5 text-[var(--tds-red-500)]" />
                  대표 직인
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-0 flex-1 flex flex-col justify-between">
                <div>
                  <p className="mb-3 text-[13px] text-[var(--tds-grey-500)]">
                    견적서 PDF에 날인될 직인 이미지를 등록하세요 (PNG, 투명 배경 권장)
                  </p>
                </div>

                <div className="flex-1 flex flex-col justify-center min-h-[160px]">
                  {settings.seal_base64 ? (
                    <div className="flex flex-col items-center gap-3">
                      <div className="flex h-32 w-32 items-center justify-center rounded-[16px] border-2 border-dashed border-[var(--tds-grey-200)] bg-white p-4">
                        <img
                          src={settings.seal_base64}
                          alt="직인"
                          className="max-h-full max-w-full object-contain"
                        />
                      </div>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setSettings((p) => ({ ...p, seal_base64: "" }))}
                        className="rounded-[10px] border-[var(--tds-red-200)] text-[13px] text-[var(--tds-red-500)]"
                      >
                        <Trash2 className="mr-1 h-3.5 w-3.5" />
                        직인 삭제
                      </Button>
                    </div>
                  ) : (
                    <div
                      onClick={() => fileInputRef.current?.click()}
                      className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-[16px] border-2 border-dashed border-[var(--tds-grey-300)] py-8 transition-colors hover:border-[var(--tds-blue-400)] hover:bg-[var(--tds-blue-50)] h-full"
                    >
                      <Upload className="h-8 w-8 text-[var(--tds-grey-400)]" />
                      <p className="text-[14px] font-medium text-[var(--tds-grey-600)]">
                        직인 이미지 업로드
                      </p>
                      <p className="text-[12px] text-[var(--tds-grey-400)]">
                        PNG / JPG · 500KB 이하
                      </p>
                    </div>
                  )}
                </div>

                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/png,image/jpeg"
                  onChange={handleSealUpload}
                  className="hidden"
                />
              </CardContent>
            </Card>
          </div>

          {/* 기본 특약사항 */}
          <Card className="shadow-[var(--shadow-standard)] border-none">
            <CardHeader className="pb-3">
              <CardTitle className="text-[16px] font-semibold text-[var(--tds-grey-900)]">
                기본 특약사항
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-0">
              <p className="mb-3 text-[13px] text-[var(--tds-grey-500)]">
                새 계약서 작성 시 기본으로 채워질 특약사항을 입력하세요.
              </p>
              <textarea
                value={settings.special_terms}
                onChange={(e) => updateField("special_terms", e.target.value)}
                rows={6}
                className="w-full rounded-[14px] border border-[var(--tds-grey-200)] bg-[rgba(0,23,51,0.02)] p-3 text-[15px] leading-relaxed placeholder:text-[var(--tds-grey-400)] focus:border-[var(--tds-blue-500)] focus:outline-none"
              />
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

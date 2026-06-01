export default function TemplatesPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-[22px] font-bold text-[var(--tds-grey-900)]">템플릿</h1>
        <p className="mt-1 text-[14px] text-[var(--tds-grey-500)]">재사용 가능한 견적 템플릿을 관리하세요</p>
      </div>
      <div className="flex flex-col items-center justify-center py-20">
        <p className="text-[14px] text-[var(--tds-grey-700)]">아직 템플릿이 없어요</p>
        <p className="mt-1 text-[13px] text-[var(--tds-grey-500)]">견적을 생성한 뒤 템플릿으로 저장할 수 있어요</p>
      </div>
    </div>
  );
}

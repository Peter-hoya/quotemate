/**
 * 계약서 PDF 생성 유틸 (html2pdf.js 기반)
 */

interface PaymentStage {
  stage: string;
  percentage: number;
  amount: number;
  due_date: string;
}

interface QuoteBlock {
  category: string;
  item_name: string;
  description: string;
  unit_price: number;
  quantity: number;
  subtotal: number;
  is_optional: boolean;
}

interface ContractPdfData {
  title: string;
  contract_number: string;
  // 공급자
  supplier_company: string;
  supplier_representative: string;
  supplier_business_number: string;
  supplier_address: string;
  supplier_phone: string;
  supplier_email: string;
  logo_base64?: string; // 추가된 로고 베이스64 필드
  // 수요자
  client_company: string;
  client_representative: string;
  client_business_number: string;
  client_address: string;
  // 계약 내용
  project_name: string;
  project_description: string;
  supply_amount: number;
  tax_amount: number;
  contract_amount: number;
  payment_detail: PaymentStage[];
  contract_date: string;
  start_date: string | null;
  end_date: string | null;
  warranty_months: number;
  special_terms: string;
  blocks: QuoteBlock[];
  // 직인
  seal_base64: string;
}

function formatDate(d: string | null): string {
  if (!d) return "별도 협의";
  return new Date(d).toLocaleDateString("ko-KR", { year: "numeric", month: "long", day: "numeric" });
}

function buildContractHtml(data: ContractPdfData): string {
  const contractDateStr = data.contract_date ? new Date(data.contract_date).toLocaleDateString("ko-KR", {
    year: "numeric", month: "2-digit", day: "2-digit"
  }).replace(/\./g, '').split(' ').join('년 ') + '일' : "";

  const categoryLabels: Record<string, string> = {
    design: "디자인",
    development: "개발",
    content: "콘텐츠",
    marketing: "마케팅",
    maintenance: "유지보수",
  };

  let rowsHtml = "";
  if (data.blocks && data.blocks.length > 0) {
    data.blocks.forEach((b) => {
      rowsHtml += `
        <tr>
          <td class="item-category">${categoryLabels[b.category] || b.category}</td>
          <td class="item-detail">
            <div class="item-title">${b.item_name}</div>
            <div class="item-desc">${b.description}</div>
          </td>
          <td class="item-optional"><span class="item-badge ${b.is_optional ? 'optional' : ''}"><span class="badge-text">${b.is_optional ? "선택" : "기본"}</span></span></td>
          <td class="item-quantity">${b.quantity} ea</td>
          <td class="item-subtotal">₩${b.subtotal.toLocaleString()}</td>
        </tr>`;
    });
  } else {
    rowsHtml = `
      <tr>
        <td class="item-category">프로젝트</td>
        <td class="item-detail">
          <div class="item-title">${data.project_name}</div>
          <div class="item-desc">${data.project_description || '상세 내용 협의'}</div>
        </td>
        <td class="item-optional"><span class="item-badge"><span class="badge-text">기본</span></span></td>
        <td class="item-quantity">1 ea</td>
        <td class="item-subtotal">₩${data.supply_amount.toLocaleString()}</td>
      </tr>`;
  }

  return `
<!DOCTYPE html>
<html lang="ko">
<head>
  <meta charset="utf-8">
  <style>
    @import url('https://fonts.googleapis.com/css2?family=Noto+Sans+KR:wght@400;500;700&display=swap');
    * { margin:0; padding:0; box-sizing:border-box; }
    body { font-family:'Noto Sans KR',sans-serif; color:#222; line-height:1.4; background:#fff; }
    .page { width:210mm; padding:16mm 16mm; margin:0 auto; background:#fff; position:relative; box-sizing:border-box; }
    
    .header-section { display: flex; justify-content: space-between; align-items: flex-end; border-bottom: 2px solid #002b5e; padding-bottom: 12px; margin-bottom: 20px; }
    .header-title { font-size: 22px; font-weight: 700; color: #002b5e; letter-spacing: -0.5px; }
    .header-logo { font-size: 14px; font-weight: 700; color: #c2a366; display: flex; align-items: center; gap: 6px; }
    
    .info-grid { display: flex; gap: 12px; margin-bottom: 16px; }
    .info-card { flex: 1; background: #fafafa; border-radius: 6px; padding: 10px 12px; border: 1px solid #eaeaea; }
    .client-card { border-top: 3px solid #c2a366; }
    .supplier-card { border-top: 3px solid #002b5e; }
    .card-title { font-size: 12px; font-weight: 700; color: #111; margin-bottom: 8px; letter-spacing: -0.2px; }
    .card-row { display: flex; justify-content: space-between; padding: 4px 0; border-bottom: 1px dashed #eef0f2; font-size: 10px; }
    .card-row:last-child { border-bottom: none; }
    .card-row .label { color: #666; font-weight: 500; }
    .card-row .val { color: #111; font-weight: 600; text-align: right; }
    .amount-row { background: #fbf9f4; padding: 8px; margin-top: 6px; border-radius: 4px; border: 1px solid #f2ece0; }
    .amount-row .val.highlight { color: #c2a366; font-size: 13px; font-weight: 700; }
    .amount-row .vat { font-size: 10px; color: #999; font-weight: 400; }
    
    .greeting { text-align: center; font-size: 15px; font-weight: 700; margin: 20px 0; color: #111; letter-spacing: 2px; }
    
    .section-title { font-size: 13px; font-weight: 700; color: #002b5e; margin-bottom: 8px; display: flex; align-items: center; gap: 6px; }
    .section-title::before { content: ""; display: inline-block; width: 4px; height: 12px; background: #c2a366; border-radius: 2px; }
    
    .quote-table-wrapper { border: 1px solid #eaeaea; border-radius: 8px; overflow: hidden; margin-bottom: 20px; box-shadow: 0 2px 4px rgba(0,0,0,0.02); }
    .quote-table { width: 100%; border-collapse: collapse; }
    .quote-table th { padding: 8px 12px; font-size: 11px; font-weight: 600; color: #fff; text-align: left; }
    .quote-table th.gold { background: #c2a366; text-align: center; }
    .quote-table th.blue { background: #002b5e; }
    
    .quote-table td { padding: 8px 12px; font-size: 11px; border-bottom: 1px solid #eaeaea; color: #333; }
    
    .item-category { font-weight: 700; color: #c2a366; text-align: center; }
    .item-detail { text-align: left; }
    .item-title { font-weight: 700; color: #111; font-size: 12px; }
    .item-desc { font-size: 10px; color: #666; margin-top: 2px; line-height: 1.5; }
    .item-optional { text-align: center; vertical-align: middle; }
    .item-badge { display: inline-flex; align-items: center; justify-content: center; width: 34px; height: 18px; background: #eef2f6; color: #4b5563; border-radius: 4px; font-size: 10px; font-weight: 600; line-height: 1; }
    .badge-text { position: relative; top: -4.5px; }
    .item-badge.optional { background: #fef2f2; color: #ef4444; }
    .item-quantity { text-align: center; color: #555; }
    .item-subtotal { text-align: right; font-weight: 600; color: #111; font-variant-numeric: tabular-nums; }
    
    .summary-row { background: #fcfbf9; }
    .summary-row td { border-bottom: 1px solid #eaeaea; }
    .summary-label { font-weight: 700; color: #c2a366; text-align: center; }
    .summary-desc { color: #555; font-weight: 500; }
    .summary-val { text-align: right; font-weight: 600; color: #333; font-variant-numeric: tabular-nums; }
    
    .total-row { background: #f1f5f9; }
    .total-row td { border-bottom: none; }
    .total-label { font-weight: 700; color: #002b5e; text-align: center; }
    .total-desc { color: #111; font-weight: 600; }
    .total-val { text-align: right; font-weight: 800; color: #002b5e; font-size: 13px; font-variant-numeric: tabular-nums; }
    
    .terms-box { margin-top: 16px; background: #fafafa; border: 1px solid #eaeaea; border-radius: 8px; padding: 14px; font-size: 11px; color: #333; line-height: 1.5; }
    .terms-title { font-weight: 700; font-size: 12px; color: #002b5e; margin-bottom: 8px; display: flex; align-items: center; gap: 6px; }
    .terms-title::before { content: ""; display: inline-block; width: 4px; height: 10px; background: #c2a366; border-radius: 2px; }
    .terms-desc { margin-bottom: 8px; font-weight: 500; color: #555; white-space: pre-line; }
    
    .signatures { display: flex; justify-content: space-around; align-items: center; margin-top: 24px; font-size: 12px; font-weight: 500; padding: 10px 16px; background: #fbfbfb; border: 1px solid #eee; border-radius: 8px; }
    .sig-block { display: flex; align-items: center; gap: 16px; position: relative; }
    .sig-line { display: inline-block; width: 100px; border-bottom: 1px solid #000; text-align: center; padding-bottom: 2px; font-weight: 600; font-size: 13px; color: #111; }
    
    .footer-date { text-align: right; font-size: 12px; color: #333; margin-top: 20px; font-weight: 500; }
  </style>
</head>
<body>
  <div class="page">
    <div class="header-section">
      <div class="header-title">${data.supplier_company || '회사'} 견적서 및 계약서</div>
      <div class="header-logo">
        ${data.logo_base64 
          ? `<img src="${data.logo_base64}" alt="Company Logo" style="max-height: 40px; width: auto; object-fit: contain;" />` 
          : `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#c2a366" stroke-width="2"><path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20"/></svg>
             ${data.supplier_company || '회사명'}`
        }
      </div>
    </div>

    <div class="info-grid">
      <div class="info-card client-card">
        <div class="card-title">의뢰인 (Client)</div>
        <div class="card-row"><span class="label">업체명</span><span class="val">${data.client_company}</span></div>
        <div class="card-row"><span class="label">사업자번호</span><span class="val">${data.client_business_number || '-'}</span></div>
        <div class="card-row"><span class="label">대표자</span><span class="val">${data.client_representative} 대표님</span></div>
        <div class="card-row"><span class="label">연락처</span><span class="val">-</span></div>
        <div class="card-row amount-row"><span class="label">계약금액</span><span class="val highlight">₩${data.contract_amount.toLocaleString()} <span class="vat">(VAT 포함)</span></span></div>
      </div>
      
      <div class="info-card supplier-card">
        <div class="card-title">공급자 (Provider)</div>
        <div class="card-row"><span class="label">상 호</span><span class="val">${data.supplier_company || '-'}</span></div>
        <div class="card-row"><span class="label">사업자번호</span><span class="val">${data.supplier_business_number || '-'}</span></div>
        <div class="card-row"><span class="label">대표자</span><span class="val">${data.supplier_representative || '-'}</span></div>
        <div class="card-row"><span class="label">연락처</span><span class="val">${data.supplier_phone || '-'}</span></div>
        <div class="card-row"><span class="label">소재지</span><span class="val">${data.supplier_address || '-'}</span></div>
      </div>
    </div>

    <div class="greeting">${data.client_representative} 대표님 귀중</div>

    <div class="section-title">상세 계약 내역</div>
    <div class="quote-table-wrapper">
      <table class="quote-table">
        <thead>
          <tr>
            <th class="gold" style="width:18%; text-align:center;">품명</th>
            <th class="blue" style="width:42%">상세 내용</th>
            <th class="blue" style="width:12%; text-align:center;">비고</th>
            <th class="blue" style="width:10%; text-align:center;">단위</th>
            <th class="blue" style="width:18%; text-align:right;">금 액 (VAT 별도)</th>
          </tr>
        </thead>
        <tbody>
          ${rowsHtml}
          
          <tr class="summary-row">
            <td class="summary-label">[소 계]</td>
            <td colspan="3" class="summary-desc">서비스 구축비 합계 (정상가)</td>
            <td class="summary-val">₩${data.supply_amount.toLocaleString()}</td>
          </tr>
          
          <tr class="total-row">
            <td class="total-label">합 계</td>
            <td colspan="3" class="total-desc">최종 계약금액 (Total)</td>
            <td class="total-val">₩${data.contract_amount.toLocaleString()}</td>
          </tr>
        </tbody>
      </table>
    </div>

    <div class="terms-box">
      <div class="terms-title">특약사항</div>
      <div class="terms-desc">${data.special_terms || '해당 없음'}</div>
    </div>

    <div class="signatures">
      <div class="sig-block">
        <span>의뢰인</span>
        <span class="sig-line">${data.client_representative}</span>
        <span>(인)</span>
      </div>
      <div class="sig-block">
        <span>공급자</span>
        <span class="sig-line">${data.supplier_representative}</span>
        <span>(인)</span>
        ${data.seal_base64 ? `<img src="${data.seal_base64}" style="position:absolute;right:-15px;top:-10px;width:50px;height:50px;object-fit:contain;mix-blend-mode:multiply;" />` : ''}
      </div>
    </div>
    
    <div class="footer-date">${contractDateStr}</div>
  </div>
</body>
</html>`;
}

export async function generateContractPdf(data: ContractPdfData): Promise<void> {
  const html2pdf = (await import("html2pdf.js")).default;

  const htmlString = buildContractHtml(data);

  const container = document.createElement("div");
  container.innerHTML = htmlString;
  document.body.appendChild(container);

  const element = container.querySelector(".page") as HTMLElement;

  await html2pdf()
    .set({
      margin: 0,
      filename: `계약서_${data.client_company}_${new Date().toISOString().slice(0, 10)}.pdf`,
      image: { type: "jpeg", quality: 0.98 },
      html2canvas: { scale: 2, useCORS: true, letterRendering: true },
      jsPDF: { unit: "mm", format: "a4", orientation: "portrait" },
    })
    .from(element)
    .save();

  document.body.removeChild(container);
}

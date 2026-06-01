/**
 * 견적서 PDF 생성 유틸 (html2pdf.js 기반)
 */

interface QuoteBlock {
  category: string;
  item_name: string;
  description: string;
  unit_price: number;
  quantity: number;
  subtotal: number;
  is_optional: boolean;
}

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
  seal_base64: string;
  logo_base64?: string;
}

interface QuotePdfData {
  title: string;
  company_name: string;
  contact_name: string;
  client_business_number?: string;
  total_price: number;
  final_price: number;
  tax_rate: number;
  discount_amount: number;
  valid_until: string | null;
  created_at: string;
  blocks: QuoteBlock[];
  settings: CompanySettings;
}

const categoryLabels: Record<string, string> = {
  design: "디자인",
  development: "개발",
  content: "콘텐츠",
  marketing: "마케팅",
  maintenance: "유지보수",
};

function buildQuoteHtml(data: QuotePdfData): string {
  const { blocks, settings: s } = data;
  const taxAmount = Math.round(data.total_price * (data.tax_rate / 100));
  
  const today = new Date().toLocaleDateString("ko-KR", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).replace(/\./g, '').split(' ').join('년 ') + '일';
  
  let rowsHtml = "";
  blocks.forEach((b) => {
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
    
    .discount-row { background: #fffefe; }
    .discount-row td { border-bottom: 1px solid #eaeaea; }
    .discount-label { font-weight: 700; color: #dc2626; text-align: center; }
    .discount-desc { color: #dc2626; font-weight: 600; }
    .discount-val { text-align: right; font-weight: 700; color: #dc2626; font-variant-numeric: tabular-nums; }
    
    .total-row { background: #f1f5f9; }
    .total-row td { border-bottom: none; }
    .total-label { font-weight: 700; color: #002b5e; text-align: center; }
    .total-desc { color: #111; font-weight: 600; }
    .total-val { text-align: right; font-weight: 800; color: #002b5e; font-size: 13px; font-variant-numeric: tabular-nums; }
    
    .footer-date { text-align: right; font-size: 12px; color: #666; margin-top: 20px; font-weight: 500; }
  </style>
</head>
<body>
  <div class="page">
    <div class="header-section">
      <div class="header-title">${s.company_name || '회사'} 견적서</div>
      <div class="header-logo">
        ${s.logo_base64 
          ? `<img src="${s.logo_base64}" alt="Company Logo" style="max-height: 40px; width: auto; object-fit: contain;" />` 
          : `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#c2a366" stroke-width="2"><path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20"/></svg>
             ${s.company_name || '회사명'}`
        }
      </div>
    </div>

    <div class="info-grid">
      <div class="info-card client-card">
        <div class="card-title">견적 대상 (Client)</div>
        <div class="card-row"><span class="label">업체명</span><span class="val">${data.company_name}</span></div>
        <div class="card-row"><span class="label">사업자번호</span><span class="val">${data.client_business_number || '-'}</span></div>
        <div class="card-row"><span class="label">대표자</span><span class="val">${data.contact_name} 대표님</span></div>
        <div class="card-row"><span class="label">연락처</span><span class="val">-</span></div>
        <div class="card-row amount-row"><span class="label">견적금액</span><span class="val highlight">₩${data.final_price.toLocaleString()} <span class="vat">(VAT 포함)</span></span></div>
      </div>
      
      <div class="info-card supplier-card">
        <div class="card-title">공급자 정보 (Provider)</div>
        <div class="card-row"><span class="label">상 호</span><span class="val">${s.company_name || '-'}</span></div>
        <div class="card-row"><span class="label">사업자번호</span><span class="val">${s.business_number || '-'}</span></div>
        <div class="card-row"><span class="label">대표자</span><span class="val">${s.representative || '-'}</span></div>
        <div class="card-row"><span class="label">연락처</span><span class="val">${s.phone || '-'}</span></div>
        <div class="card-row"><span class="label">소재지</span><span class="val">${s.address || '-'}</span></div>
      </div>
    </div>

    <div class="greeting">${data.contact_name} 대표님 귀중</div>

    <div class="section-title">상세 견적 내역</div>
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
            <td class="summary-val">₩${data.total_price.toLocaleString()}</td>
          </tr>
          
          ${data.discount_amount > 0 ? `
          <tr class="discount-row">
            <td class="discount-label">[할 인]</td>
            <td colspan="3" class="discount-desc">할인 적용</td>
            <td class="discount-val">-₩${data.discount_amount.toLocaleString()}</td>
          </tr>
          ` : ''}
          
          <tr class="total-row">
            <td class="total-label">합 계</td>
            <td colspan="3" class="total-desc">최종 공급가액 (Supply Price)</td>
            <td class="total-val">₩${data.final_price.toLocaleString()}</td>
          </tr>
        </tbody>
      </table>
    </div>
    
    <div class="footer-date">${today}</div>
  </div>
</body>
</html>`;
}

export async function generateQuotePdf(data: QuotePdfData): Promise<void> {
  const html2pdf = (await import("html2pdf.js")).default;

  const htmlString = buildQuoteHtml(data);

  const container = document.createElement("div");
  container.innerHTML = htmlString;
  document.body.appendChild(container);

  const element = container.querySelector(".page") as HTMLElement;

  await html2pdf()
    .set({
      margin: 0,
      filename: `견적서_${data.company_name}_${new Date().toISOString().slice(0, 10)}.pdf`,
      image: { type: "jpeg", quality: 0.98 },
      html2canvas: { scale: 2, useCORS: true, letterRendering: true },
      jsPDF: { unit: "mm", format: "a4", orientation: "portrait" },
    })
    .from(element)
    .save();

  document.body.removeChild(container);
}

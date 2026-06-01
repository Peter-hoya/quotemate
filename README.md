# 💼 QuotMate (쿼트메이트)

QuotMate는 프리랜서와 소규모 비즈니스를 위한 스마트한 AI 기반 견적서 및 계약서 자동 생성 관리 플랫폼입니다.

## 🚀 주요 기능
* **AI 기반 상담 및 견적 초안 생성**: 대화 내용을 분석하여 자동으로 최적의 단가와 품목을 산출합니다.
* **고급 견적서 PDF 생성**: 고객 정보(Client)와 공급자 정보(Provider)가 세련된 2컬럼 카드로 구성되며, 골드 & 네이비톤 테마의 깔끔하고 직관적인 표 레이아웃을 제공합니다. (부가가치세 별도 표시 및 자동 할인율 적용)
* **견적서 및 계약서 PDF 연동**: 견적 완료 후 원클릭으로 정식 계약서로 변환하여 보관 가능하며, 날인 영역(도장 이미지 base64 연동) 및 약관이 포함된 프리미엄 계약서 PDF를 생성합니다.
* **템플릿 및 단가표 관리**: 자주 사용하는 서비스 구성 및 가격 정보를 템플릿화하여 일관성 있게 견적을 제안합니다.

## 🛠 기술 스택
* **Framework**: Next.js 16.2 (App Router, Turbopack)
* **Styling**: Tailwind CSS & Vanilla CSS
* **Database / Auth**: Supabase (PostgreSQL)
* **PDF Utility**: `html2pdf.js`

## 💻 로컬 개발 환경 실행 방법

1. **의존성 설치**
```bash
npm install
```

2. **로컬 개발 서버 실행**
```bash
npm run dev
```
기본적으로 [http://localhost:3000](http://localhost:3000)에서 실행됩니다.

3. **프로덕션 빌드**
```bash
npm run build
npm start
```

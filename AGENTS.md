<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->

# 견적메이트 (QuoteMate) 서비스 명세서

견적메이트(QuoteMate)는 프리랜서 및 아웃소싱 에이전시를 위한 **AI 기반 스마트 견적 및 리드/계약 관리 자동화 플랫폼**입니다. 고객 상담(리드) 등록부터 AI를 활용한 맞춤형 견적 제안서 생성, 최종 계약서 변환 및 발송까지의 전체 비즈니스 파이프라인을 일원화합니다.

---

## 1. 핵심 기능 (Key Features)

### ① 리드 및 상담 관리 (Leads)
- 고객사 기본 정보(회사명, 담당자명, 연락처, 이메일 등) 관리
- 프로젝트 요구사항(분야, 사이트 유형, 목표 예산, 예상 일정, 페이지 수, 콘텐츠 준비 상태 등) 등록 및 관리
- 상담 상세 내용에 기반한 기능 요구사항 다중 매핑

### ② AI 기반 견적 생성 및 실시간 편집 (Quotes)
- 등록된 상담 내용을 기반으로 카테고리별(디자인, 개발, 콘텐츠, 마케팅, 유지보수) 견적 항목(블록) 자동 생성
- 견적 항목의 세부 단위 가격, 수량, 할인율, 부가세율 적용 및 실시간 가격 계산 기능
- 필수(Required) 항목과 선택(Optional) 항목으로 구분하여 총액 및 최종 제안가 다원화 관리
- 버전 관리 기능 및 실시간 견적 항목 인라인 편집(이동, 추가, 수정, 삭제)

### ③ 제안서 및 계약서 자동 변환 (Proposals & Contracts)
- 확정된 견적 내역을 기반으로 커버, 소개, 수행 범위, 상세 견적, 표준 계약 약관 등으로 구성된 맞춤형 제안서 자동 생성
- 제안서의 각 섹션 편집 및 공개 제어
- 최종 수락된 견적을 법적 효력을 갖는 표준 계약서로 자동 변환 및 변환 필드(고객 정보, 프로젝트 일정, 대금 지급 조건 등) 바인딩

### ④ 클라이언트 웹 공유 및 모니터링 (Sharing & Analytics)
- 클라이언트용 고유 공유 링크 생성 (선택적 패스워드 설정 지원)
- 클라이언트의 견적서 열람 이력(열람 여부, 열람 횟수, 기기 및 IP 정보 등) 실시간 수집 및 모니터링
- 워크스페이스 내 모든 작업 흐름을 기록하는 활동 로그(Activity Logs) 제공

---

## 2. 기술 스택 및 데이터 아키텍처 (Tech Stack)

### 프론트엔드 & 프레임워크
- **Next.js (App Router)**: 최신 파일 기반 라우팅 및 서버 컴포넌트(RSC)를 활용한 렌더링 최적화
- **Tailwind CSS**: 디자인 가이드라인에 맞춘 유틸리티 클래스 기반 스타일링
- **Shadcn/UI**: Radix UI 기반의 컴포넌트 라이브러리 및 Lucide React 아이콘 세트

### 백엔드 & 데이터베이스
- **Supabase (PostgreSQL)**: 사용자 인증, 실시간 데이터 동기화 및 관계형 데이터 관리
- **RLS (Row Level Security)**: 워크스페이스(멀티테넌시) 단위의 철저한 데이터 격리 및 권한 관리
- **Supabase JS Client**: 프론트엔드와 백엔드 간 안전하고 빠른 API 통신

---

## 3. 디자인 시스템 (Toss Design System - TDS 기반)

Toss의 미니멀하고 직관적인 디자인 철학을 차용하여 신뢰감을 주는 금융/비즈니스 UI/UX를 제공합니다.
- **주요 테마**: Pure White (`#ffffff`) 배경, Charcoal (`#191f28`) 텍스트, Accent Cerulean Blue (`#3182f6`) 상호작용 컬러
- **타이포그래피**: 한국어/영어 가독성에 최적화된 서체 조합 사용
- **컴포넌트 라운드**: 8px (입력 필드), 12px (기본 카드 및 버튼), 16px (바텀 시트 및 모달)의 일관된 코너 라운드 값 적용
- **레이아웃**: 모바일-웹 해상도를 동시 수용하며, 금액 데이터의 가독성을 위한 고정 너비(Tabular) 숫자 폰트 적용

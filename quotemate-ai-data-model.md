# QuoteMate AI Data Model

## 원칙

AI 결과는 기존 핵심 테이블에 바로 저장하지 않는다.

먼저 AI 전용 보조 테이블에 저장한다.

사용자가 명시적으로 “적용” 버튼을 눌렀을 때만 기존 견적, 제안서 기능에 반영한다.

기존 테이블 구조를 먼저 확인하고, 유사한 테이블이 이미 있으면 새로 만들지 말고 재사용한다.

## 권장 보조 테이블

### ai_consultation_analyses

리드 상담 메모 분석 결과 저장.

필드:
- id
- workspace_id
- lead_id
- user_id
- raw_input
- result_json
- summary
- missing_questions
- risk_signals
- ai_model
- created_at
- updated_at

### ai_quote_drafts

AI 견적 초안 저장.

필드:
- id
- workspace_id
- lead_id
- quote_id nullable
- consultation_analysis_id nullable
- user_id
- result_json
- status: draft | applied | archived
- created_at
- updated_at

### ai_proposal_suggestions

AI 제안서 문구 개선안 저장.

필드:
- id
- workspace_id
- lead_id nullable
- quote_id nullable
- proposal_id nullable
- user_id
- section_key
- original_content nullable
- suggested_content
- tone
- status: draft | applied | archived
- created_at
- updated_at

### ai_client_messages

AI 발송 메시지 저장.

필드:
- id
- workspace_id
- lead_id nullable
- quote_id nullable
- proposal_id nullable
- user_id
- channel
- tone
- subject nullable
- content
- status: draft | copied | used | archived
- created_at
- updated_at

### ai_followup_suggestions

AI 팔로업 문구 저장.

필드:
- id
- workspace_id
- lead_id nullable
- quote_id nullable
- proposal_id nullable
- share_id nullable
- user_id
- followup_day
- scenario
- content
- status: draft | copied | used | archived
- created_at
- updated_at

## RLS 원칙

1. 모든 AI 보조 테이블은 workspace_id 기준으로 격리한다.
2. 사용자는 자신이 속한 workspace의 AI 데이터만 읽고 쓸 수 있다.
3. public 공유 링크 접근자는 AI 내부 분석 데이터에 접근할 수 없다.
4. 기존 RLS 정책은 삭제하거나 약화하지 않는다.
5. 신규 RLS는 기존 workspace 권한 구조를 따른다.

## 기존 기능 연결 방식

### AI 견적 초안 → 기존 견적관리 적용

AI 견적 초안은 기존 quote_items에 바로 저장하지 않는다.

먼저 ai_quote_drafts에 저장한다.

사용자가 선택한 항목만 기존 quote_items 구조에 맞게 변환한다.

adapter 함수 예시:

- mapAiQuoteDraftItemToQuoteItemInput()

주의:
- 기존 견적 계산 로직을 사용한다.
- AI가 계산한 총액으로 기존 총액을 덮어쓰지 않는다.
- 기존 필드명을 확인한 뒤 매핑한다.

### AI 제안서 문구 → 기존 제안서 적용

AI 문구는 기존 제안서에 바로 덮어쓰지 않는다.

먼저 ai_proposal_suggestions에 저장한다.

사용자가 섹션별로 선택한 문구만 기존 제안서에 반영한다.

adapter 함수 예시:

- mapAiProposalSuggestionToProposalSectionInput()

주의:
- 전체 제안서를 덮어쓰지 않는다.
- 섹션별로 적용한다.
- 가능하면 원문을 보존한다.

## 활동 로그

아래 이벤트는 기존 activity_logs 구조를 사용해 기록한다.

- AI 상담 분석 생성
- AI 견적 초안 생성
- AI 견적 초안 적용
- AI 제안서 문구 생성
- AI 제안서 문구 적용
- AI 발송 메시지 생성
- AI 메시지 복사
- AI 팔로업 메시지 생성
- AI 팔로업 사용 완료
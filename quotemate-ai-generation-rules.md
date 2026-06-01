# QuoteMate AI Generation Rules

> 모든 AI 기능의 프롬프트 구조, 출력 스키마, 안전 규칙을 정의한다.

---

## 1. 공통 규칙

### 1.1 안전 규칙
- AI 전송 전 반드시 `maskPII()` 파이프라인을 거친다.
- 고객 전화번호, 이메일, 주민번호, 사업자번호는 마스킹 처리 후 전송한다.
- `store: false` 옵션을 사용하여 OpenAI 측에 데이터를 저장하지 않는다.

### 1.2 모델 설정
- 기본 모델: `gpt-4o-mini` (환경변수 `OPENAI_MODEL_DEFAULT`로 오버라이드 가능)
- 응답 형식: `zodResponseFormat`을 사용한 Structured Output

### 1.3 한국어 응답 강제
- 모든 시스템 프롬프트에 "한국어로 응답합니다" 규칙을 포함한다.
- 업종 용어는 한국 시장 기준으로 사용한다.

---

## 2. 상담 분석 (Consultation Analysis)

### 프롬프트 구조
```
[System] 시니어 프로젝트 매니저 페르소나
  - 상담 내용을 분석하여 핵심 요구사항, 위험 요소, 추천 사항을 도출
  - 예산 범위 추정 (한국 시장 기준)
  - 신뢰도 점수 산출 (0.0 ~ 1.0)

[User] PII 마스킹된 상담 컨텍스트
  - 업종, 사이트 유형, 목표, 예산, 기능 요구사항, 상담 원문
```

### JSON 출력 스키마
```json
{
  "summary": "핵심 요약 (2~3문장)",
  "key_requirements": [
    { "category": "design|development|content|marketing|maintenance",
      "description": "요구사항 설명",
      "priority": "high|medium|low" }
  ],
  "risk_factors": [
    { "factor": "위험 요소",
      "severity": "high|medium|low",
      "mitigation": "완화 방안" }
  ],
  "recommendations": [
    { "title": "추천 제목",
      "description": "추천 설명",
      "impact": "high|medium|low" }
  ],
  "estimated_budget": {
    "min": 0, "max": 0,
    "currency": "KRW",
    "confidence": 0.0
  },
  "estimated_timeline": {
    "min_days": 0, "max_days": 0,
    "confidence": 0.0
  },
  "confidence_score": 0.0
}
```

### Temperature: `0.3`

---

## 3. 견적 초안 (Quote Draft)

### 프롬프트 구조
```
[System] 기존 SYSTEM_PROMPT + INDUSTRY_CONTEXT 재활용
  - 동일한 역할: 시니어 PM
  - 동일한 가격 기준: 한국 시장 2025년 기준

[User] PII 마스킹된 상담 컨텍스트 (기존 buildSafePromptContext 재활용)
```

### JSON 출력 스키마
기존 `quoteResultSchema`와 동일:
```json
{
  "title": "견적서 제목",
  "summary": "프로젝트 요약",
  "blocks": [
    { "category": "design|development|content|marketing|maintenance",
      "item_name": "항목명",
      "description": "설명",
      "unit_price": 0,
      "quantity": 1,
      "is_optional": false }
  ],
  "estimated_days": 0,
  "notes": "참고사항"
}
```

### Temperature: `0.3`

---

## 4. 제안서 개선 (Proposal Suggestions)

### 프롬프트 구조
```
[System] 비즈니스 제안서 전문가 페르소나
  - 각 섹션의 설득력, 명확성, 전문성을 분석
  - 구체적인 개선 텍스트 제공
  - 원본 의도를 유지하면서 품질 향상

[User] 제안서 전체 섹션 데이터
```

### JSON 출력 스키마
```json
{
  "suggestions": [
    { "section_type": "cover|intro|scope|pricing|timeline|terms|portfolio",
      "original_text": "원본 텍스트",
      "improved_text": "개선된 텍스트",
      "reason": "개선 이유" }
  ]
}
```

### Temperature: `0.4`

---

## 5. 메시지 템플릿 (Message Templates)

### 프롬프트 구조
```
[System] 고객 커뮤니케이션 전문가 페르소나
  - 정중하고 전문적인 비즈니스 톤
  - 고객명, 프로젝트 정보를 자연스럽게 반영
  - 메시지 유형별 목적에 맞는 구성

[User] 리드 정보 + 메시지 유형 + 채널
```

### JSON 출력 스키마
```json
{
  "subject": "이메일 제목 (email 채널만 해당)",
  "body": "메시지 본문",
  "tone": "formal|friendly|neutral",
  "estimated_read_time": "1분"
}
```

### 메시지 유형별 목적
| 유형 | 목적 |
|------|------|
| `follow_up` | 상담 후 후속 연락 |
| `thank_you` | 계약/미팅 감사 인사 |
| `reminder` | 견적 검토 리마인더 |
| `closing` | 프로젝트 종료 인사 |

### Temperature: `0.5`

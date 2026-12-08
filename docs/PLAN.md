# HW6 계획 — 문제렌즈

코드를 쓰기 전에 작성한 계획이다. (AGENTS.md 작업 순서 1번)

## 한 줄 설명
카메라로 문제를 비추면 LLM이 답과 짧은 설명을 주는 모바일 웹앱. LLM이 실패해도 앱은 멈추지 않는다.

## 순수 로직 모듈 (DB·네트워크 없음)
| 모듈 | 역할 |
|---|---|
| `public/vision.js` | 장면 변화 감지, 가이드 영역 좌표 계산 (기존) |
| `lib/result.js` | LLM 출력 검증·정규화 |
| `lib/llm.js` | LLM 호출 계약: 주입된 `send`, JSON 재시도 |
| `lib/service.js` | 요청 검증, 대체 응답, 지표 기록 |
| `lib/metrics.js` | 호출·실패·버림·대체 횟수 |
| `lib/health.js` | `/health` 응답 생성 |
| `public/history.js` | 브라우저의 최근 결과 캐시 (같은 페이지면 재사용) |

## 테스트로 고정할 규칙 ("X이면 Y여야 한다")
1. LLM 응답이 JSON이 아니면 → 정확히 한 번 재시도한다. 두 번 다 아니면 `not_json` 오류.
2. `kind`가 answer/summary/guide가 아니면 → 버리고 이유 `bad_kind`.
3. `titleLine`이 비었거나 200자를 넘으면 → 버리고 이유 `empty_title` / `title_too_long`.
4. `kind`가 guide이면 → `explanation`은 빈 문자열로 정규화한다.
5. API 키가 없으면 → LLM을 부르지 않고 대체 응답(guide, "잠시 후 다시 비춰 주세요", `source: fallback`)을 200으로 준다.
6. LLM 호출이 실패(네트워크·타임아웃)하거나 검증에 실패하면 → 대체 응답을 주고 실패·버림·대체 횟수를 기록한다.
7. 이미지가 JPEG data URL이 아니거나 너무 크면 → 400, LLM을 부르지 않는다.
8. 브라우저: 같은 페이지(`changed()`가 false)를 다시 비추면 → 저장된 답을 재사용한다. guide 결과는 저장하지 않는다. 최대 20개, 오래된 것부터 버린다.
9. `/health`는 → `status`, `version`(배포 커밋), `llmConfigured`(boolean), 지표를 준다. 키 값은 절대 포함하지 않는다.

## LLM 사용처와 대체 동작
- 사용처: `lib/llm.js` → Anthropic Messages API (이미지 입력, JSON 스키마 출력). 한 가지 일만 한다: 가이드 안의 문제를 읽고 답하기.
- 대체 동작:
  1. 브라우저가 같은 페이지의 이전 답을 가지고 있으면 그 답을 보여준다 (`public/history.js`).
  2. 없으면 서버가 guide 응답 "잠시 후 다시 비춰 주세요"를 준다. 카메라는 계속 동작한다.
  3. 모든 실패는 `/health`의 지표로 보인다.

## 배포
- `server.js`(0.0.0.0 바인딩) + Dockerfile → Docker Hub → self-hosted runner에서 컨테이너 교체, `/health` 확인, 실패 시 롤백.
- 폰 카메라는 HTTPS가 필요하므로 Vercel도 `needs: test`로 함께 배포한다.
- 저장하는 데이터가 없으므로 볼륨은 필요 없다.

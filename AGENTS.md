# AGENTS.md — 문제렌즈 (munje-lens)

에이전트는 세션을 시작할 때마다 이 파일을 먼저 읽고 따른다.

## 제품
휴대폰 카메라로 문제 하나를 비추면 LLM(Anthropic)이 답과 짧은 설명을 돌려주는 웹앱.
- 프런트: `public/` (순수 ES 모듈, 빌드 없음)
- 서버 로직: `lib/` (순수 로직, DB·네트워크 없음)
- 진입점: `server.js`(Docker), `api/*.js`(Vercel 함수)

## 작업 순서 (반드시 지킨다)
1. 코드를 쓰기 전에 계획을 먼저 보여준다. 계획 단계에서는 파일을 수정하지 않는다.
2. TDD: 새 규칙마다 **실패하는 테스트만 먼저** 추가하고 `npm test`로 기대한 이유로 실패하는지 확인한다.
3. 테스트 커밋(`test: ...`)을 먼저, 구현 커밋(`feat: ...`/`fix: ...`)을 나중에 한다. 한 커밋에 둘을 섞지 않는다.
4. 구현은 테스트를 통과시키는 가장 작은 변경으로 한다.
5. 커밋은 feature 브랜치에만 한다. 에이전트는 main에 직접 push하지 않는다. feature 브랜치 → PR → CI 통과 → merge.

## 테스트 규칙
- 프레임워크: Node 내장 `node:test` (`npm test`). 외부 패키지를 추가하지 않는다.
- 테스트는 네트워크를 절대 호출하지 않는다. LLM은 `send` 함수를 주입해 가짜 응답으로 대체한다.
- CI에는 API 키를 주지 않는다. 키 없이 모든 테스트가 통과해야 한다.
- 순수 로직(`lib/`, `public/vision.js`, `public/history.js`)은 DOM·fetch·process.env에 의존하지 않는다.

## LLM 규칙
- LLM 출력은 믿지 않는다. `lib/result.js`의 `validateResult`를 통과한 결과만 사용자에게 보낸다.
- 응답이 JSON이 아니면 정확히 한 번만 재시도한다.
- 키가 없거나, 호출이 실패하거나, 검증에 실패하면 서비스는 멈추지 않고 대체 응답(`source: "fallback"`)을 준다.
- 호출 수, 실패 수, 버린 응답 수, 대체 응답 수를 `lib/metrics.js`에 기록하고 `/health`로 노출한다.

## 보안
- API 키(`ANTHROPIC_API_KEY`)는 코드, 테스트, Docker 이미지, 로그, 커밋 어디에도 넣지 않는다. `.env`는 `.gitignore`에 있다.
- `/health`는 키 존재 여부(boolean)만 보여주고 키 값은 절대 보여주지 않는다.
- 촬영 이미지는 저장하지 않는다. 요청 처리 중 메모리에서만 쓴다.

## 배포
- GitHub Actions: `test → build(Docker Hub) → deploy(self-hosted runner)`, 그리고 `test → Vercel`.
- build와 deploy는 `needs: test`. 테스트가 실패하면 배포하지 않는다.
- 배포 후 `/health`의 `version`이 새 커밋과 같아질 때까지 확인하고, 실패하면 이전 이미지로 되돌린다.

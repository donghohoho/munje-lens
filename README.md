# 문제렌즈 (munje-lens)

휴대폰 카메라로 문제 하나를 가이드 안에 맞추면 LLM이 답과 짧은 설명을 보여주는 웹앱입니다. 질문이 없는 글은 요약하고, 흐리거나 잘린 문제에는 촬영 안내를 줍니다. LLM이 멈춰도 앱은 계속 동작합니다. 카메라가 없으면 **사진 올리기**로 이미지 파일을 올려도 됩니다.

## 빠른 실행 (Node.js 22 이상, 설치할 패키지 없음)

```sh
cp .env.example .env      # ANTHROPIC_API_KEY 입력 (없어도 대체 응답으로 동작)
npm test                  # 네트워크·키 없이 전부 통과
npm start                 # http://localhost:3000
```

## Docker로 실행

```sh
docker build -t munje-lens .
docker run -d -p 3000:3000 -e ANTHROPIC_API_KEY=... munje-lens
curl http://localhost:3000/health
```

카메라는 HTTPS 또는 localhost에서만 열립니다. 휴대폰에서는 Vercel 주소를 사용합니다.

## 구조

| 경로 | 역할 |
|---|---|
| `public/vision.js` | 장면 변화 감지, 가이드 영역 좌표 (순수 로직) |
| `public/history.js` | 같은 페이지의 이전 답 재사용 (순수 로직) |
| `public/upload.js` | 사진 올리기: 파일 검사(이미지, 20MB 이하), 긴 변 1600px로 축소 (순수 로직) |
| `lib/result.js` | LLM 출력 검증·정규화 |
| `lib/llm.js` | LLM 호출. `send` 주입, JSON 아니면 1회 재시도 |
| `lib/service.js` | 입력 검증, 대체 응답, 지표 기록 |
| `lib/health.js` | `/health` 응답 |
| `api/*.js` | Vercel 함수 (`/api/analyze`, `/health`) |
| `server.js` | 로컬·Docker용 Node 서버 |

## LLM을 믿지 않는 규칙

| LLM이 이렇게 하면 | 문제렌즈는 | 테스트 |
|---|---|---|
| JSON이 아닌 글을 돌려줌 | 정확히 1회 재시도, 또 실패하면 대체 응답 | `test/llm.test.js` |
| kind가 answer/summary/guide가 아님 | 버리고 `discarded` 증가 | `test/result.test.js`, `test/service.test.js` |
| 제목이 비었거나 200자 초과 | 버림 | `test/result.test.js` |
| guide에 설명(답)을 붙임 | 설명을 비움 | `test/result.test.js` |
| 키 없음 / 네트워크 실패 / 타임아웃 | "잠시 후 다시 비춰 주세요" 대체 응답(200) | `test/service.test.js` |
| 대체 응답이 왔고 같은 페이지의 이전 답이 있음 | 브라우저가 "저장된 답"으로 보여줌 | `test/history.test.js` |

호출·실패·버림·대체 횟수는 `GET /health`의 `metrics`에서 볼 수 있습니다. 키 값은 노출하지 않고 `llmConfigured`(true/false)만 보여줍니다.

## CI/CD (`.github/workflows/ci-cd.yml`)

```
push → test ─┬→ build (Docker Hub) → deploy (self-hosted runner, /health 확인, 실패 시 롤백)
             └→ vercel (HTTPS, 휴대폰용)
```

테스트가 실패하면 build·deploy·vercel이 모두 건너뜁니다. PR에서는 test만 실행됩니다.

GitHub → Settings → Secrets and variables → Actions:

| 이름 | 사용처 |
|---|---|
| `DOCKERHUB_USERNAME`, `DOCKERHUB_TOKEN` | build, deploy |
| `ANTHROPIC_API_KEY` | deploy만 (CI 테스트에는 주지 않음) |
| `VERCEL_TOKEN`, `VERCEL_ORG_ID`, `VERCEL_PROJECT_ID` | vercel |

Vercel 프로젝트 환경변수에도 `ANTHROPIC_API_KEY`를 등록합니다. `vercel.json`이 Git 자동 배포를 꺼 두므로 Vercel도 테스트를 통과한 커밋만 배포합니다.

촬영 이미지는 저장하지 않으며 요청 처리 중 메모리에서만 사용합니다.

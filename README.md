# 문제렌즈

한국어 모바일 카메라 풀이 웹앱. 한 문제를 가이드 안에 맞추고 잠시 멈추면 답과 짧은 설명을 표시합니다. 질문 없는 글은 요약하며 흐리거나 잘린 문제에는 촬영 안내를 요청합니다.

## 로컬 실행

Node.js 22.9 이상에서 아래 명령을 실행합니다. 별도 패키지 설치는 필요 없습니다.

```sh
cp .env.example .env
npm start
```

.env의 ANTHROPIC_API_KEY에 이미지 입력을 지원하는 Anthropic API 키를 설정하고 서버를 시작합니다. ANTHROPIC_MODEL은 선택 사항이며 기본값은 claude-opus-5-5입니다. 모델 변경 시 이미지와 구조화된 JSON 출력을 모두 지원해야 합니다. 컴퓨터에서 http://localhost:3000 을 엽니다.

## 휴대폰용 HTTPS 배포

1. 이 프로젝트를 Git 저장소에 올리고 Vercel에서 새 프로젝트로 가져옵니다.
2. Framework Preset은 Other, Output Directory는 public으로 지정하고 Build Command는 비워 둡니다. api/analyze.js는 서버 함수로 배포됩니다.
3. 프로젝트 환경변수에 ANTHROPIC_API_KEY를 등록합니다. 미리보기 배포를 쓰면 Preview 환경에도 적용합니다. 필요할 때만 ANTHROPIC_MODEL을 지정합니다.
4. Deploy 후 Vercel이 발급한 HTTPS 주소를 아이폰 Safari 또는 안드로이드 Chrome에서 열고 **카메라 시작**을 누릅니다. 환경변수를 변경하면 다시 배포합니다.

## 조정 및 검증

public/vision.js의 STABLE_MS는 기본 1000밀리초입니다. changed()의 평균 밝기 차이와 변화 픽셀 비율이 장면 전환 민감도를 결정합니다. 같은 종이의 위치가 크게 바뀌거나 작은 문자만 달라지는 경우에는 기기와 조명에 따라 재분석 또는 전환 누락이 생길 수 있습니다.

npm test는 노출 변화, 장면 변화, 가이드 영역의 센서 좌표 변환을 검사합니다. 앱은 가이드 영역 JPEG를 요청 처리 중 메모리에서만 사용합니다.

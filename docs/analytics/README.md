# 개인 콘솔

## 운영 설정

Vercel Production에 다음 환경변수를 등록하고 다시 빌드합니다. 로컬 인증 검증에는 콜백 주소가 `http://localhost:3000/api/auth/callback/github`인 별도 GitHub OAuth 앱을 사용합니다. 인증 설정이 누락되면 개발 서버에서는 누락된 변수 이름을 안내하고 프로덕션에서는 404를 반환합니다.

- GitHub OAuth App의 콜백은 `https://toosign.me/api/auth/callback/github`로 지정합니다. `AUTH_GITHUB_ID`, `AUTH_GITHUB_SECRET`, 독립적으로 생성한 32바이트 이상의 `AUTH_SECRET`, 허용한 GitHub 계정의 숫자 ID인 `CONSOLE_GITHUB_ID`를 설정합니다. 세션은 24시간입니다.
- PostHog 미국 프로젝트의 공개 수집 키를 `NEXT_PUBLIC_POSTHOG_KEY`에 설정합니다. Vercel의 시스템 환경변수 노출을 활성화해 `NEXT_PUBLIC_VERCEL_ENV`가 production인지 확인합니다. 운영 도메인에서 동의한 방문자만 측정합니다. 리플레이와 자동 클릭 수집은 끕니다.
- [blog-views.sql](blog-views.sql)을 PostHog SQL Endpoint `blog_views`로 저장합니다. 프로젝트 번호는 `POSTHOG_PROJECT_ID`, 해당 프로젝트의 endpoint:read 키는 `POSTHOG_ENDPOINT_KEY`로 등록합니다. 서버가 최대 181일의 페이지 단위 결과를 1,000행씩 읽습니다. 5만 행에 도달하면 부분 통계 대신 오류를 표시하므로 그 전에 서버 측 집계 쿼리로 전환합니다.
- Google Cloud에서 Search Console API를 활성화합니다. sc-domain:toosign.me에 접근 가능한 계정으로 webmasters.readonly 범위의 오프라인 권한을 발급합니다. `GSC_CLIENT_ID`, `GSC_CLIENT_SECRET`, `GSC_REFRESH_TOKEN`을 서버에 등록합니다.

## 검증

- /console 및 /console/analytics에서 허용 계정 로그인, 로그아웃, 타 계정 거절, 캐시 차단을 확인합니다.
- 동의 후 공개 글을 열고 본문 끝까지 이동합니다. 본문 90% 도달과 활성 30초를 모두 만족하면 완독 추정 이벤트가 한 번 발생합니다. 마지막 활동 후 최대 30초까지 보이는 탭을 활성으로 간주합니다. 이력서와 코드 복사는 각각 버튼 클릭과 브라우저 복사 이벤트를 기준으로 합니다.
- 이벤트 목록, 세션 경로와 콘텐츠 통계를 PostHog에서 대조합니다. 기간 경계에서는 선택 기간 안의 첫 페이지와 마지막 페이지를 사용합니다. Search 탭은 미국 태평양 시간 기준 확정 데이터로 조회하며 공개되지 않은 검색어가 있어 페이지 합계와 차이가 납니다.
- 동의 철회 후 전송 중단, 콘솔과 미리보기의 수집 제외를 확인합니다. 기존 D1과 Vercel 통계는 수집 기준이 다릅니다.
- 수집 중단 시 공개 키를 제거하고 재배포합니다. 관리자 접근 중단 시 허용 ID를 제거하고 재배포합니다.

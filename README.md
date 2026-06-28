# 카테고리 Todo 웹앱

Supabase의 `categories`, `todos` 테이블을 사용하는 정적 Todo 웹앱입니다. 카테고리 추가와 조회, 할 일 추가와 조회, 완료 체크, 삭제, 카테고리 이름 JOIN 표시, 카테고리별 남은 할 일 개수와 평균 달성속도를 지원합니다.

## 1. 필요한 파일

이 프로젝트는 루트 폴더의 아래 파일로 동작합니다.

- `index.html`: 화면 구조
- `style.css`: 화면 디자인
- `config.js`: Supabase 접속 정보
- `app.js`: Supabase 조회, 저장, 완료, 삭제, 통계 계산
- `docs/supabase-테이블-생성.sql`: Supabase 테이블 생성 SQL
- `docs/category-stats-view.sql`: 카테고리별 통계 View 생성 SQL

## 2. 설치 방법

이 앱은 정적 HTML/CSS/JavaScript로 만들어져서 프로젝트 안에 따로 설치할 패키지가 없습니다.

로컬 서버 실행에 `npx serve .`를 쓰려면 Node.js만 설치되어 있으면 됩니다.

1. Node.js 공식 사이트에서 LTS 버전을 설치합니다.
2. 새 터미널을 열고 아래 명령으로 설치 여부를 확인합니다.

```bash
node -v
npx -v
```

버전이 표시되면 준비가 끝난 것입니다.

VS Code Live Server 확장 프로그램을 사용할 경우 Node.js 없이도 실행할 수 있습니다.

## 3. Supabase 테이블 만들기

1. Supabase 프로젝트를 엽니다.
2. 왼쪽 메뉴에서 SQL Editor를 엽니다.
3. `docs/supabase-테이블-생성.sql` 내용을 붙여넣고 실행합니다.
4. `docs/category-stats-view.sql` 내용을 붙여넣고 실행합니다.
5. `categories`, `todos` 테이블과 `category_stats` View가 만들어졌는지 확인합니다.

이 앱은 SQL 파일 기준 컬럼을 사용합니다.

- `categories`: `id`, `name`, `created_at`
- `todos`: `id`, `title`, `checked`, `category_id`, `target_date`, `completed_at`, `created_at`
- `category_stats`: `category_id`, `category_name`, `total_count`, `completed_count`, `remaining_count`, `average_speed_days`

## 4. Supabase 접속 정보 넣기

`config.js`를 열고 아래 두 값을 본인의 Supabase 프로젝트 값으로 바꿉니다.

```js
window.TODO_APP_CONFIG = {
  SUPABASE_URL: "https://YOUR_PROJECT_ID.supabase.co",
  SUPABASE_ANON_KEY: "YOUR_SUPABASE_ANON_KEY",
};
```

Supabase에서 값 찾는 위치:

1. Supabase 프로젝트 화면에서 Project Settings를 엽니다.
2. API 메뉴를 엽니다.
3. Project URL을 `SUPABASE_URL`에 넣습니다.
4. Project API keys의 anon public key를 `SUPABASE_ANON_KEY`에 넣습니다.

주의: service_role key는 브라우저 코드에 넣으면 안 됩니다.

## 5. 실행 방법

Node.js가 설치되어 있다면 아래 명령으로 실행할 수 있습니다.

```bash
npx serve .
```

터미널에 표시되는 주소를 브라우저에서 엽니다. 보통 아래 주소 중 하나입니다.

```text
http://localhost:3000
http://localhost:5000
```

VS Code를 사용한다면 Live Server 확장 프로그램으로 `index.html`을 열어도 됩니다.

## 6. 사용 방법

1. 페이지를 열면 Supabase에 저장된 카테고리와 할 일을 불러옵니다.
2. 카테고리 이름을 입력하고 추가 버튼을 누릅니다.
3. 할 일 제목, 카테고리, 해야 하는 날짜를 입력하고 할 일 추가 버튼을 누릅니다.
4. 날짜별 관리에서 오늘, 이전, 다음, 직접 선택으로 기준 날짜를 바꿉니다.
5. 선택 날짜보다 이전인 미완료 할 일은 밀린 할 일에 보입니다.
6. 선택 날짜와 같은 미완료 할 일은 오늘 할 일에 보입니다.
7. 밀린 할 일은 원래 해야 했던 날짜를 그대로 보여주고, 며칠 밀렸는지도 표시합니다.
8. 카테고리 영역에서 전체 개수, 완료 개수, 남은 개수, 평균 달성속도를 확인합니다.
9. 완료 체크를 누르면 `checked`가 `true`로 바뀌고 `completed_at`에 오늘 날짜가 저장됩니다.
10. 삭제 버튼을 누르면 Supabase DB에서 해당 할 일이 삭제됩니다.

## 7. GitHub Pages 배포

1. 이 폴더를 GitHub 저장소에 올립니다.
2. GitHub 저장소의 Settings로 이동합니다.
3. Pages 메뉴를 엽니다.
4. Branch를 `main`, 폴더를 `/root`로 선택하고 저장합니다.
5. 배포 주소에서 앱이 열리는지 확인합니다.

정적 파일만 사용하므로 별도 빌드 명령은 필요하지 않습니다.

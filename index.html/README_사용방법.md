# PLK 멤버십 양도 안내 페이지 — VS Code 직접 수정용

이 폴더는 사용자가 제공한 `transfer.html`, `styles.css`, `transfer-v2(1).css`, `script(1).js`, 히어로/계약 이미지, `notice_ico_hd.svg`를 **원래 파일의 내용 그대로** 배치한 프로젝트입니다. 누락된 파일을 임의로 대체하지 않았습니다.

## VS Code에서 여는 방법

1. ZIP 압축을 풀고 **폴더 전체**를 보관하세요. HTML만 별도 위치로 이동하면 이미지 및 스타일이 표시되지 않을 수 있습니다.
2. VS Code → **파일 > 폴더 열기** → 압축을 푼 `PLK_양도페이지_원본소스_직접편집` 폴더를 선택하세요.
3. VS Code 확장 기능에서 **Live Server (Ritwick Dey)** 설치 후, `transfer.html`을 열고 마우스 오른쪽 버튼 → **Open with Live Server**를 선택하세요.
4. 브라우저에서 `http://127.0.0.1:5500/transfer.html` 형태로 열립니다. (포트는 환경에 따라 달라질 수 있습니다.)

### 어디를 수정하나요?

- **`transfer.html`**: 히어로 문구, 상담 절차, 프라이버시, 유의사항, CTA 등 화면 구성과 텍스트
- **`transfer-v2.css`**: 이 페이지 전용 디자인 (이미지 위치, 색상, 폰트, 여백, 버튼, 모바일 규칙)
- **`styles.css`**: 공통 디자인 및 바텀시트 기본 스타일. 영향 범위가 넓으니 주의
- **`script.js`**: 바텀시트, 회원권 항목 선택, 통화 버튼 동작
- **`assets/`**: 사이트에 실제로 쓰이는 이미지 2장과 SVG 아이콘

`index.html`은 `transfer.html`로 이동하는 시작 페이지이므로, **실제로 수정할 파일은 `transfer.html` 하나**입니다.

## 테스트 방법

`http://127.0.0.1:5500/transfer.html?membershipTest=multiple`로 접속하면 로컬 테스트용 멤버십 3개가 표시됩니다. `single`, `empty`, `error`도 지원합니다. 이는 **실제 회원 정보가 아닌 테스트 데이터**입니다.

실제 서비스에서는 멤버십 정보를 제공하는 별도 연결 코드가 필요합니다. 현재 `script.js`에는 기본 임시 멤버십 배열도 포함되어 있으므로, 실제 회원 데이터와 혼동하지 마세요.

## 주의

- 이 파일들은 **로컬 편집용 소스**입니다. VS Code에서 바꿔도 기존 `chatgpt.site` 주소에 자동 배포되지 않습니다.
- 이미지에 있는 로고는 업로드한 파일 그대로 사용했습니다. 실제 회사 공식 에셋과 일치하는지 최종 검수하세요.
- 외부 Pretendard 폰트 파일을 포함하지 않으므로, 해당 폰트가 PC에 없으면 시스템 대체 폰트가 표시될 수 있습니다.
- 이미지를 페이지 안에 띄우는 경로는 `assets/transfer-hero-card-original.png`, `assets/transfer-contract-original.png`입니다.

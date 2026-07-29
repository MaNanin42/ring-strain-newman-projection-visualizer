# 고리 무리와 뉴만 투영도 시각화 도구 v2

고등학교 화학 수업에서 3~8원 탄소 고리의 대표 배좌, 상대적인 고리 무리, 치환된 사이클로헥세인의 축/평면 방향, 뉴만 투영도를 함께 비교하는 로컬 React/Vite 웹앱입니다.

## v2 핵심 개선

- `고리 무리수`를 올바른 화학 용어인 `고리 무리`로 수정했습니다.
- 의자형 사이클로헥세인에서 상향/하향과 축/평면 방향을 분리하고, 탄소마다 축 방향이 교대로 바뀌도록 계산합니다.
- 의자형, 뒤틀린 보트형, 보트형을 구분합니다.
- 근거 없는 `각 무리 70% + 비틀림/입체 무리 30%` 분해를 제거했습니다.
- 상대 에너지는 `고리·배좌 기준값 + 의자형 축 치환기의 근사 A-value`만 합산합니다.
- 정량화하지 않은 다중 치환기 상호작용은 숫자로 더하지 않고 모델 한계 경고로 표시합니다.
- 3D 좌표의 평균 결합 길이와 결합각을 화면에서 다시 계산해 문헌 참고값과 분리해 보여 줍니다.
- 뉴만 투영 그림과 겹침/엇갈림 판정이 동일한 전체 결합쌍 분석을 사용합니다.
- 캔버스는 고해상도 화면 배율, 키보드 회전·확대, 대체 설명을 지원합니다.
- Data-Dense Dashboard 구조로 현재 고리·배좌·에너지·기하·이면각을 한 줄에서 비교합니다.
- Soft UI Evolution은 얇은 안쪽 하이라이트와 낮은 입체감, 명확한 눌림 상태로만 절제해 적용했습니다.
- 밝은 Data Focus Light 팔레트(아이스 그레이·화이트 기반, 시안·앰버 강조색)로 전환했습니다.

## 화면 기준

- 기본 목표: 15.6인치 노트북
- 권장 최소 해상도: `1366 × 768`
- 앱의 최소 작업 폭: `1180px`
- 모바일 전용 레이아웃은 제공하지 않습니다.

## 에너지 모델의 범위

표시 에너지는 반응열이나 정밀 양자화학 계산 결과가 아니라 수업에서 배좌를 비교하기 위한 상대값입니다.

- 비치환 고리: 문헌에서 널리 사용하는 근사 고리 무리값
- 사이클로헥세인: 의자형 `0.0`, 뒤틀린 보트형 `5.5`, 보트형 `6.9 kcal/mol`
- 의자형 축 치환기 근사 A-value: `CH3 1.75`, `OH 0.87`, `Cl 0.43 kcal/mol`
- 다중 치환기 사이의 장거리·입체 상호작용은 정량 합산하지 않습니다.
- 보트형과 뒤틀린 보트형에는 축/평면 A-value를 적용하지 않습니다.

## 실행과 검증

필수 준비물은 Node.js입니다. 현재 `package-lock.json`과 npm 구성을 유지합니다.

```powershell
npm install
npm run dev
```

개발 서버 기본 주소는 `http://localhost:3000`입니다.

```powershell
npm run lint
npm test
npm run build
```

- `npm run lint`: TypeScript 정적 검사
- `npm test`: 화학 계산 및 기하 모듈 단위 테스트
- `npm run build`: 기존 `dist/`를 정리하고 새 정적 빌드 생성

최종 자동·브라우저 검증 결과는 VALIDATION.md에 기록합니다.

## 단일 HTML 내보내기

```powershell
npm run export:html
```

프로젝트 루트에 아래 개선판이 생성됩니다.

```text
고리-무리-및-뉴만-투영도-시각화-도구-v2.html
```

기존 `고리-무리수-및-뉴만-투영도-시각화-도구.html`은 이전 버전 확인용으로 보존합니다.

## 주요 파일

- `src/data.ts`: 문헌 참고 데이터와 모델 상수
- `src/chemistry.ts`: 축/평면 판정, 상대 에너지, 분자식
- `src/geometry.ts`: 3D 좌표, 기하 측정, 뉴만 투영 분석
- `src/chemistry.test.ts`: 단위 테스트
- `src/App.tsx`: 15.6인치 노트북용 작업 화면

## 참고 자료

- [IUPAC Gold Book — torsion angle](https://goldbook.iupac.org/terms/view/T06406)
- [J. Chem. Theory Comput. — cyclohexane inversion and twist-boat energy](https://pubs.acs.org/doi/10.1021/ct100605v)
- [J. Chem. Educ. — cyclohexane boat conformation](https://pubs.acs.org/doi/10.1021/ed077p332)
- [J. Phys. Chem. A — substituted cyclohexane conformational preferences](https://pubs.acs.org/doi/10.1021/jp0550311)

## 배포 경계

- 외부 API, 로그인, 서버, 환경 변수는 사용하지 않습니다.
- 시스템 글꼴을 사용하므로 Google Fonts 네트워크 요청이 없습니다.
- 소스와 단일 HTML은 로컬에서 생성되며 자동 배포하지 않습니다.
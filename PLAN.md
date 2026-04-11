# BHS3 번역 및 성구집 제작기

## Summary
- `BHS3 - 번역 및 성구집 제작` 안에 완전 신규 데스크톱 앱을 만든다. 입력은 기존 `organized/`를 읽기 전용으로 사용하고, 출력은 새 `output/` 아래에 생성한다.
- 기능은 `장별 번역`과 `장별 성구집 제작` 두 가지뿐이다. GUI는 `PySide6 + QML`로 만들고, 같은 백엔드를 쓰는 보조 CLI도 같이 둔다.
- 번역은 OpenAI API로 수행하고, 성구집은 lesson JSON의 section/scripture order를 그대로 따라가며, 성경 본문은 BHS2의 `bible.json` 기반 검색 결과를 사용한다. 결과 의미는 BHS2와 같게 유지하되 출력만 Markdown으로 바꾼다.

## Key Changes
### 입력 및 인덱싱
- `organized/<책>/lessons/*.md`와 같은 basename의 `.json`을 canonical input으로 사용한다.
- `_book_index.json`은 책/챕터 목록 표시와 빠른 초기 로딩에만 사용하고, 실제 처리 시에는 lesson `.md + .json` 쌍이 있는 chapter만 유효 대상으로 본다.
- exam 파일은 v1 범위에서 제외한다.
- 앱 시작 시 입력 폴더를 스캔해 내부 library index를 만들고, 책/챕터 선택 UI에 바로 표시한다.

### 번역 파이프라인
- 입력은 lesson Markdown 한 장 단위다.
- OpenAI 번역 프롬프트는 별도 설정 파일로 분리하고, Markdown 구조는 보존한다: heading level, paragraph break, list, emphasis, inline reference 순서 유지.
- 출력은 한국어-only Markdown이며, inline scripture reference는 BHS2와 같은 한국어 성경 표기 스타일로 변환한다.
- 번역은 사용자에게 보이는 텍스트만 바꾸고, Markdown 문법과 문서 구조는 유지한다.
- 각 장 출력 경로는 `output/translations/<책>/<책> - Chapter NN - <챕터명>.md`로 고정한다.
- 각 번역 실행의 source file, model, prompt version/hash, timestamp, status는 `output/manifests/translations.jsonl`에 기록한다.

### 성구집 파이프라인
- 입력은 lesson metadata JSON의 `sections[]`와 각 section의 `scripture_refs[]`다.
- 참조는 source JSON의 순서 그대로 사용하고, dedupe나 재정렬은 하지 않는다.
- 성경 본문은 BHS2에서 쓰던 `bible.json`과 동일한 검색 규칙으로 가져온다.
- 출력 Markdown 구조는 아래로 고정한다.
  - `# {챕터명}`
  - section heading이 있으면 `## {section heading}`
  - 각 성구는 `### ({한국어 성구 표기})`
  - 그 아래에 해당 성경 본문
- section heading이 비어 있으면 별도 소제목 없이 해당 위치에 성구만 이어서 출력한다.
- 각 장 출력 경로는 `output/scripture_books/<책>/<책> - Chapter NN - <챕터명>.md`로 고정한다.
- 각 성구집 실행의 source file, used refs, timestamp, status는 `output/manifests/scripture_books.jsonl`에 기록한다.

### 공통 백엔드 및 설정
- 새 앱은 BHS2 GUI/추출기 구조를 그대로 가져오지 않고, `indexer`, `translator`, `scripture_builder`, `bible_service`, `job_runner`, `qml bridge` 중심의 새 구조로 만든다.
- Bible lookup과 한국어 성구 표기 변환만 BHS2 로직/데이터를 재사용하거나 포팅한다.
- API 키는 repo-tracked 파일에 넣지 않는다. 기본은 `OPENAI_API_KEY`, 보조로 gitignore된 local config를 지원한다.
- 기본 실행 정책은 chapter 단위 독립 처리로 둔다. 한 chapter가 실패해도 다음 항목은 계속 진행하고, 기존 출력은 기본 `skip`, GUI에서 `overwrite`를 선택하면 덮어쓴다.

### GUI
- `PySide6 + QML` 단일 창으로 만들고, 웹앱 스타일의 좌측 library 패널 + 중앙 작업 패널 + 우측 실행/미리보기 패널 레이아웃으로 고정한다.
- 좌측은 책/챕터 트리, 검색, 다중 선택을 제공한다.
- 중앙은 작업 모드 카드 `번역`, `성구집`, `둘 다`, 입력 폴더/출력 폴더, 모델/프롬프트 설정을 제공한다.
- 우측은 실행 큐, 진행률, 현재 로그, 결과 미리보기, 출력 폴더 열기 버튼을 제공한다.
- 기능은 최소화한다: scan, select, run, cancel, rerun failed, open output만 넣고, 기존 앱의 추출/후처리 기능은 넣지 않는다.

## Public Interfaces
- GUI 기본 실행: `python main.py`
- 보조 CLI:
  - `python main.py scan`
  - `python main.py translate --book "<책>" --chapter <n>`
  - `python main.py booklet --book "<책>" --chapter <n>`
  - `python main.py run --mode both --book "<책>" --all-chapters`
- 설정 파일:
  - `config/app.json`: input/output 기본 경로, model defaults, skip/overwrite default
  - `config/prompts/translation.md`: 번역 프롬프트 템플릿
- 입력 계약:
  - `organized/<책>/lessons/*.md`
  - 동일 basename의 `*.json`
- 출력 계약:
  - `output/translations/<책>/<책> - Chapter NN - <챕터명>.md`
  - `output/scripture_books/<책>/<책> - Chapter NN - <챕터명>.md`
  - `output/manifests/*.jsonl`
  - `logs/app.log`

## Test Plan
- 인덱싱: `organized` 스캔 시 책/챕터 수가 `_book_index.json`과 실제 lesson `.md/.json` 쌍 수와 일치하는지 확인
- 번역: 한 chapter의 Markdown 구조가 입력과 동일하게 유지되고, heading/list/paragraph/inline reference가 깨지지 않는지 확인
- 번역: inline scripture reference가 영어 표기에서 한국어 표기로 정상 변환되는지 확인
- 성구집: lesson JSON의 `sections[]` 순서와 각 `scripture_refs[]` 순서가 출력 Markdown에 그대로 반영되는지 확인
- 성구집: 각 성구 heading이 정확히 `### ({한국어 성구 표기})` 형식으로 출력되는지 확인
- 성구집: BHS2 `bible.json` 검색 결과와 동일한 성구 본문이 출력되는지 샘플 ref 세트로 비교
- 배치 실행: 여러 chapter 처리 시 실패한 chapter만 기록되고 나머지는 계속 생성되는지 확인
- GUI: scan -> multi-select -> translate/booklet/both 실행 -> 결과 미리보기/출력 폴더 열기가 정상 동작하는지 확인
- 회귀 검증: 임의의 기존 BHS2 산출물 1~2개와 같은 chapter의 새 성구집을 비교해 제목 계층, ref ordering, 성경 본문 배치가 의미상 동일한지 확인

## Assumptions
- v1 입력은 `organized`에 있는 lesson chapter만 사용하며 exams는 제외한다.
- 번역은 한국어-only Markdown으로 저장하고, 원문은 입력 파일에만 남긴다.
- 성구집 생성에는 LLM을 쓰지 않고, lesson JSON + BHS2 bible data로 결정적으로 만든다.
- `organized`는 read-only로 유지하고, 새 프로그램의 산출물은 모두 `output` 아래로 분리한다.
- 장 단위 파일 생성이 기본 단위지만, GUI/CLI에서 여러 chapter 또는 책 전체 batch 실행은 지원한다.

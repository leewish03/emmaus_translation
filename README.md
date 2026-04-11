# BHS3 번역 및 성구집 제작기

`organized/` 안의 Emmaus lesson Markdown/JSON을 읽어서 장별 번역 Markdown과 장별 성구집 Markdown을 생성하는 데스크톱 앱입니다.

## 기능

- `scan`: 입력 라이브러리 스캔 및 인덱스 생성
- `translate`: 장별 번역 Markdown 생성
- `booklet`: 장별 성구집 Markdown 생성
- `run`: 번역과 성구집을 한 번에 생성
- GUI: `PySide6 + QML` 기반 작업 화면

## 입력 구조

- `organized/<책>/lessons/*.md`
- 동일 basename의 `*.json`

## 출력 구조

- `output/translations/<책>/<책> - Chapter NN - <챕터명>.md`
- `output/scripture_books/<책>/<책> - Chapter NN - <챕터명>.md`
- `output/manifests/*.jsonl`
- `logs/app.log`

## 실행 예시

```powershell
python main.py scan
python main.py booklet --book "The Story of the King" --chapter 1
python main.py run --mode both --book "The Story of the King" --all-chapters
python main.py
```

## 설정

- 기본 설정: `config/app.json`
- 로컬 오버라이드: `config/app.local.json`
- API 키: `OPENAI_API_KEY` 환경변수 또는 `config/app.local.json`

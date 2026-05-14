# Emmaus Translation Studio (BHS4)

Emmaus Translation Studio (BHS4)는 "What the Bible Teaches" 성경공부 교재 시리즈의 번역을 위해 제작된 맞춤형 AI 번역 위젯 및 백엔드 애플리케이션입니다. 직관적인 React 프론트엔드와 안정적인 Python Flask 백엔드를 결합하여, OpenAI의 최신 모델을 통해 신학 번역 작업을 자동화하고 정교하게 다듬을 수 있도록 설계되었습니다.

## ✨ 주요 기능

- **AI 자동 번역:** 최신 OpenAI 언어 모델(예: GPT-5.5 시리즈)을 사용하여 영어 마크다운(Markdown) 원문을 한국어로 매끄럽게 번역합니다.
- **인터랙티브 번역 스튜디오:** React 기반의 웹 인터페이스를 통해 원본과 번역본을 나란히 보며 효율적으로 검수하고 관리할 수 있습니다.
- **용어 사전(Glossary) 관리:** 자주 쓰이는 고유명사나 신학 용어의 번역 규칙을 등록하여 일관성을 강제할 수 있습니다.
- **AI 프롬프트 커스터마이징:** 번역 엔진과 채팅 엔진에 내릴 프롬프트(번역 지침)를 설정 패널에서 직접 수정하고 즉시 적용할 수 있습니다.
- **독립 실행형 파일(Standalone):** PyInstaller를 통해 번거로운 환경 설정 없이 더블클릭 한 번으로 실행 가능한 `.exe` 파일(`BHS4_Studio.exe`) 형태로 제공됩니다.

## 📁 프로젝트 구조

```
BHS4_Widget/
├── bhs3_app/                  # 핵심 파이썬 백엔드 (기존 BHS3 엔진 통합)
├── src/ (or root)             # React 프론트엔드 코드 (TranslationStudioWidget.jsx 등)
├── bhs4_api.py                # 메인 Flask 애플리케이션 및 API 엔드포인트
├── build_exe.py               # PyInstaller 실행 파일 자동 빌드 스크립트
├── package.json               # Node.js 의존성 파일
└── release/                   # (빌드 시 생성) 최종 배포용 실행 파일 및 설정 폴더
```

## 🚀 개발 환경 세팅 및 실행

### 필수 요구사항
- Python 3.10 이상
- Node.js (React 프론트엔드용)

### 설치 및 실행 방법

1. **Python 의존성 설치:**
   ```bash
   pip install -r requirements.txt
   ```
2. **Node 의존성 설치:**
   ```bash
   npm install
   ```
3. **백엔드(Flask) 실행:**
   ```bash
   python bhs4_api.py
   ```
4. **프론트엔드(Vite) 실행:**
   ```bash
   npm run dev
   ```

## 📦 배포용 실행 파일(.exe) 빌드 방법

사용자(아버님)를 위한 포터블 `.exe` 파일을 생성하려면 아래 과정을 따릅니다.

1. **React 프론트엔드 정적 파일 빌드:**
   ```bash
   npm run build
   ```
2. **애플리케이션 패키징:**
   ```bash
   python build_exe.py
   ```
   *위 스크립트를 실행하면 `release/` 폴더 내에 `BHS4_Studio.exe`가 생성됩니다.*

## 📜 레거시 아카이브 안내

기존 터미널 방식의 BHS3 CLI 코드베이스는 안전하게 `archive-bhs` 브랜치로 백업 및 아카이브 처리되었습니다. 현재 `main` 브랜치는 새로운 BHS4 Studio 코드베이스만을 관리합니다.

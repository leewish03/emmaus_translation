# Emmaus Translation Studio (BHS4)

Emmaus Translation Studio (BHS4) is a specialized AI-powered translation widget and backend application designed for translating the "What the Bible Teaches" series of Bible study booklets. It provides an intuitive, web-based React frontend paired with a robust Python Flask backend, integrating with OpenAI models to automate and refine theological translations.

## ✨ Features

- **Automated AI Translation:** Seamlessly translates English Markdown chapters into Korean using advanced OpenAI language models (e.g., GPT-5.5 series).
- **Interactive Translation Studio:** A React-based web interface to manage and review translations side-by-side.
- **Glossary Management:** Enforces consistent translation of theological terms through an integrated glossary system.
- **Customizable AI Prompts:** Modify translation and chat engine prompts directly from the settings dashboard.
- **Standalone Execution:** Built to be bundled via PyInstaller, offering a zero-setup, one-click execution environment (`BHS4_Studio.exe`).

## 📁 Project Structure

```
BHS4_Widget/
├── bhs3_app/                  # Core Python backend (imported from legacy BHS3)
├── src/ (or root)             # React frontend components (e.g., TranslationStudioWidget.jsx)
├── bhs4_api.py                # Main Flask application and API endpoints
├── build_exe.py               # PyInstaller build automation script
├── package.json               # Node.js dependencies
└── release/                   # (Generated) Standalone Windows executable and configs
```

## 🚀 Getting Started (Development)

### Prerequisites
- Python 3.10+
- Node.js (for React frontend)

### Installation & Run

1. **Install Python Dependencies:**
   ```bash
   pip install -r requirements.txt
   ```
2. **Install Node Dependencies:**
   ```bash
   npm install
   ```
3. **Run Backend (Flask):**
   ```bash
   python bhs4_api.py
   ```
4. **Run Frontend (Vite):**
   ```bash
   npm run dev
   ```

## 📦 Building the Standalone Executable

To create a portable `.exe` for end-users:

1. **Build the React Frontend:**
   ```bash
   npm run build
   ```
2. **Package the Application:**
   ```bash
   python build_exe.py
   ```
   *This will generate `BHS4_Studio.exe` inside the `release/` folder.*

## 📜 Legacy Archive

The legacy BHS3 CLI codebase has been archived to the `archive-bhs` branch. The `main` branch now strictly tracks the BHS4 Studio codebase.

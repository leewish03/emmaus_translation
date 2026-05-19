import os
import json
from pathlib import Path
from flask import Flask, request, jsonify
from flask_cors import CORS

import sys

from bhs3_app.config import load_app_config
from bhs3_app.indexer import LibraryIndexer
from bhs3_app.bible_service import BibleService
from bhs3_app.scripture_builder import ScriptureBookletBuilder
from bhs3_app.job_runner import JobRunner
from bhs3_app.translation_service import TranslationService

import sys

if getattr(sys, 'frozen', False):
    import logging
    log_dir = Path(sys.executable).resolve().parent / "logs"
    log_dir.mkdir(exist_ok=True)
    logging.basicConfig(
        filename=log_dir / "bhs4_studio.log",
        level=logging.INFO,
        format='%(asctime)s %(levelname)s %(name)s %(threadName)s : %(message)s'
    )
    sys.stdout = open(log_dir / "bhs4_studio_out.log", "w", encoding="utf-8")
    sys.stderr = open(log_dir / "bhs4_studio_err.log", "w", encoding="utf-8")
    
    template_folder = os.path.join(sys._MEIPASS, 'dist')
    static_folder = os.path.join(sys._MEIPASS, 'dist')
    app = Flask(__name__, template_folder=template_folder, static_folder=static_folder, static_url_path='')
else:
    app = Flask(__name__)
    CORS(app)

@app.route('/')
def serve_index():
    if getattr(sys, 'frozen', False):
        from flask import send_from_directory
        return send_from_directory(app.static_folder, 'index.html')
    return "API is running. Use frontend server (port 3000) for development."

@app.errorhandler(404)
def not_found(e):
    if getattr(sys, 'frozen', False):
        from flask import send_from_directory
        return send_from_directory(app.static_folder, 'index.html')
    return jsonify({"error": "Not found"}), 404


# --- BHS3 인스턴스 초기화 ---
config = load_app_config()
indexer = LibraryIndexer(config)
job_runner = JobRunner(config, indexer=indexer)
bible_service = BibleService(config.bible_json_path)

def get_glossary_path():
    path = config.project_root / "config" / "glossary.json"
    if not path.exists():
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text("[]", encoding="utf-8")
    return path

def read_glossary():
    path = get_glossary_path()
    try:
        return json.loads(path.read_text(encoding="utf-8"))
    except:
        return []

def write_glossary(data):
    path = get_glossary_path()
    path.write_text(json.dumps(data, ensure_ascii=False, indent=2), encoding="utf-8")

def get_chapter_source(chapter_id: str):
    books = indexer.scan()
    for book in books:
        for ch in book.chapters:
            if ch.key == chapter_id:
                return ch
    return None

def get_translated_md_path(ch):
    return ch.translation_output_path.with_name(ch.translation_output_path.stem + ".ko.md")

def get_chapter_status(ch) -> str:
    log_path = ch.translation_log_output_path
    if log_path.exists():
        try:
            with log_path.open("r", encoding="utf-8") as f:
                data = json.load(f)
                if 'manual_status' in data:
                    return data['manual_status']
        except Exception:
            pass

    # 번역 파일이 존재하는지 기본 확인
    if get_translated_md_path(ch).exists():
        return 'done'
    return 'untranslated'

def _ask_directory(title):
    import sys
    if getattr(sys, 'frozen', False):
        import webview
        try:
            if webview.windows:
                # FOLDER_DIALOG is 20
                result = webview.windows[0].create_file_dialog(webview.FOLDER_DIALOG)
                if result and len(result) > 0:
                    return result[0]
                return ""
        except Exception as e:
            app.logger.error(f"Webview dialog error: {e}")
            pass

    import tkinter as tk
    from tkinter import filedialog
    root = tk.Tk()
    root.withdraw()
    root.attributes('-topmost', True)
    path = filedialog.askdirectory(title=title)
    root.destroy()
    return path

@app.route('/api/projects/import_dialog', methods=['POST'])
def import_project_dialog():
    folder_path = _ask_directory("가져올 프로젝트 폴더를 선택하세요")
    if folder_path:
        config.input_root = Path(folder_path)
        books = indexer.scan()
        count = sum(len(b.chapters) for b in books)
        return jsonify({"success": True, "path": folder_path, "message": f"{count}개의 장을 스캔했습니다."})
    else:
        return jsonify({"success": False, "message": "취소되었습니다."})

@app.route('/api/projects/export_dialog', methods=['POST'])
def export_project_dialog():
    folder_path = _ask_directory("내보낼 폴더를 선택하세요")
    if folder_path:
        import shutil
        target_dir = Path(folder_path)
        books = indexer.scan()
        count = 0
        for b in books:
            for ch in b.chapters:
                translated_md = get_translated_md_path(ch)
                if translated_md.exists():
                    shutil.copy2(translated_md, target_dir / translated_md.name)
                    count += 1
        return jsonify({"success": True, "path": folder_path, "message": f"{count}개의 번역 파일을 내보냈습니다."})
    else:
        return jsonify({"success": False, "message": "취소되었습니다."})

@app.route('/api/bible/lookup', methods=['GET'])
def lookup_bible():
    query = request.args.get('q')
    if not query:
        return jsonify({"error": "Empty query"}), 400
    
    from bhs3_app.models import ScriptureReference
    try:
        ref = ScriptureReference.from_dict({"title": query})
        heading = bible_service.passage_heading(ref)
        lines = bible_service.passage_lines(ref)
        if not lines:
            return jsonify({"error": "해당 성구를 찾을 수 없습니다."}), 404
            
        return jsonify({
            "heading": heading,
            "lines": lines
        })
    except Exception as e:
        return jsonify({"error": str(e)}), 400

@app.route('/api/chapters', methods=['GET'])
def get_chapters():
    books = indexer.scan()
    result = []
    for book in books:
        for ch in book.chapters:
            result.append({
                "id": ch.key,
                "title": f"[{book.title}] {ch.chapter_title}",
                "status": get_chapter_status(ch)
            })
    return jsonify(result)

def get_chapter_data(ch):
    original_text = ""
    if ch.markdown_path.exists():
        original_text = ch.markdown_path.read_text(encoding="utf-8")
        
    translated_text = ""
    translated_md = get_translated_md_path(ch)
    if translated_md.exists():
        translated_text = translated_md.read_text(encoding="utf-8")
        
    scriptures_set = {}
    from bhs3_app.book_names import normalize_reference_label, korean_reference_from_parts, get_book_by_number, get_book_by_url_code, get_book_by_name
    from bhs3_app.models import LessonMetadata

    # 1. 원문 메타데이터에서 성구 추출
    if ch.metadata_path and ch.metadata_path.exists():
        try:
            with ch.metadata_path.open("r", encoding="utf-8") as f:
                meta_data = json.load(f)
            
            lesson_meta = LessonMetadata.from_dict(meta_data)
            
            # 모든 성구 레퍼런스 수집 (최상위 및 각 섹션)
            all_refs = []
            all_refs.extend(lesson_meta.scripture_refs)
            for sec in lesson_meta.sections:
                all_refs.extend(sec.scripture_refs)
                
            for ref in all_refs:
                book = None
                if ref.bible_book is not None:
                    book = (get_book_by_number(ref.bible_book) or 
                            get_book_by_url_code(str(ref.bible_book)) or 
                            get_book_by_name(str(ref.bible_book)))
                
                if book and ref.chapter_start is not None:
                    norm = korean_reference_from_parts(
                        book_number=book["number"],
                        chapter=ref.chapter_start,
                        chapter_end=ref.chapter_end,
                        verse_start=ref.verse_start,
                        verse_end=ref.verse_end,
                        use_abbreviation=True
                    )
                else:
                    label = ref.label or ref.title
                    if label:
                        norm = normalize_reference_label(label, use_abbreviation=True)
                    else:
                        norm = None
                        
                if norm:
                    scriptures_set[norm] = True
        except Exception as e:
            app.logger.error(f"Error parsing metadata file {ch.metadata_path}: {e}")

    # 2. 번역본 마크다운 내부 성구 링크 추출
    if translated_text:
        import re
        from bhs3_app.markdown_utils import LINK_RE
        matches = LINK_RE.findall(translated_text)
        for label, url in matches:
            label_strip = label.strip()
            if label_strip:
                norm = normalize_reference_label(label_strip, use_abbreviation=True)
                if norm:
                    scriptures_set[norm] = True
                    
    scriptures = list(scriptures_set.keys())

    ai_metadata = {
        "term_decisions": [],
        "review_flags": []
    }
    log_path = ch.translation_log_output_path
    if log_path.exists():
        try:
            with log_path.open("r", encoding="utf-8") as f:
                log_data = json.load(f)
                if isinstance(log_data, dict):
                    ai_metadata["term_decisions"] = log_data.get("term_decisions", [])
                    ai_metadata["review_flags"] = log_data.get("review_flags", [])
                elif isinstance(log_data, list):
                    for chunk in log_data:
                        if isinstance(chunk, dict):
                            ai_metadata["term_decisions"].extend(chunk.get("term_decisions", []))
                            ai_metadata["review_flags"].extend(chunk.get("review_flags", []))
        except Exception:
            pass

    return {
        "original": original_text,
        "translated": translated_text,
        "scriptures": scriptures,
        "ai_metadata": ai_metadata
    }

@app.route('/api/chapters/<path:chapter_id>', methods=['GET'])
def get_chapter(chapter_id):
    ch = get_chapter_source(chapter_id)
    if not ch:
        return jsonify({"error": "Not found"}), 404
    return jsonify(get_chapter_data(ch))

@app.route('/api/chapters/<path:chapter_id>/status', methods=['POST'])
def set_chapter_status(chapter_id):
    ch = get_chapter_source(chapter_id)
    if not ch:
        return jsonify({"error": "Not found"}), 404
        
    data = request.json
    new_status = data.get('status')
    
    log_path = ch.translation_log_output_path
    log_data = {}
    if log_path.exists():
        try:
            with log_path.open("r", encoding="utf-8") as f:
                log_data = json.load(f)
        except Exception:
            pass
            
    log_data['manual_status'] = new_status
    log_path.parent.mkdir(parents=True, exist_ok=True)
    with log_path.open("w", encoding="utf-8") as f:
        json.dump(log_data, f, ensure_ascii=False, indent=2)
        
    return jsonify({"success": True})


@app.route('/api/save', methods=['POST'])
def save_chapter():
    data = request.json
    chapter_id = data.get('chapterId')
    translated_text = data.get('translatedText')
    
    ch = get_chapter_source(chapter_id)
    if not ch:
        return jsonify({"error": "Chapter not found"}), 404

    # 직접 파일에 덮어쓰기
    translated_path = get_translated_md_path(ch)
    translated_path.parent.mkdir(parents=True, exist_ok=True)
    translated_path.write_text(translated_text, encoding="utf-8")
    
    return jsonify({"success": True})

@app.route('/api/glossary', methods=['GET', 'POST'])
def manage_glossary():
    items = read_glossary()
    if request.method == 'GET':
        return jsonify(items)
    else:
        data = request.json
        new_id = str(max([int(item.get("id", 0)) for item in items] + [0]) + 1)
        new_item = {"id": new_id, "en": data['en'], "ko": data['ko']}
        items.append(new_item)
        write_glossary(items)
        return jsonify(new_item)

@app.route('/api/glossary/<item_id>', methods=['DELETE'])
def delete_glossary(item_id):
    items = read_glossary()
    items = [item for item in items if str(item.get("id")) != str(item_id)]
    write_glossary(items)
    return jsonify({"success": True})

@app.route('/api/build_scripture', methods=['POST'])
def build_scripture():
    data = request.json
    chapter_id = data.get('chapterId')
    ch = get_chapter_source(chapter_id)
    
    if not ch:
        return jsonify({"error": "Chapter not found"}), 404
        
    # JobRunner의 _run_one을 직접 호출하여 로깅과 파일 저장을 모두 처리
    result = job_runner._run_one(
        chapter=ch,
        job_type="booklet",
        overwrite=True,
        progress=(1, 1),
        progress_callback=None,
        log_callback=None
      )
      
    if result.status == "success":
        return jsonify({"success": True, "message": result.message})
    else:
        return jsonify({"error": result.message}), 500

@app.route('/api/translate', methods=['POST'])
def translate():
    data = request.json
    chapter_id = data.get('chapterId')
    text = data.get('text') # text는 프론트에서 넘기지만, JobRunner가 파일을 읽어서 하므로 무시됨.
    
    ch = get_chapter_source(chapter_id)
    if not ch:
        return jsonify({"error": "Chapter not found"}), 404

    items = read_glossary()
    glossary_rules = "\n".join([f'- "{item["en"]}" -> "{item["ko"]}"' for item in items])
    if not glossary_rules:
        glossary_rules = "(None provided yet)"

    # JobRunner를 통해 TranslationService 연동, JSON 로깅 및 구조화 번역 수행
    result = job_runner._run_one(
        chapter=ch,
        job_type="translate",
        overwrite=True,
        progress=(1, 1),
        progress_callback=None,
        log_callback=None,
        glossary_text=glossary_rules
    )

    if result.status == "success":
        # 분리해둔 공통 헬퍼 함수로 최신 데이터 취합
        ch_data = get_chapter_data(ch)
        return jsonify({
            "translatedText": ch_data["translated"],
            "scriptures": ch_data["scriptures"],
            "ai_metadata": ch_data["ai_metadata"]
        })
    else:
        # 에러 발생 시
        return jsonify({"translatedText": f"# 번역 실패\n{result.message}"}), 500

@app.route('/api/settings', methods=['GET', 'POST'])
def manage_settings():
    try:
        from bhs3_app.app_paths import CONFIG_DIR
        local_config_path = CONFIG_DIR / "app.local.json"
        
        translation_path = config.translation_prompt_path
        chat_path = config.chat_prompt_path
        
        if request.method == 'GET':
            translation_prompt = translation_path.read_text(encoding="utf-8") if translation_path.exists() else ""
            chat_prompt = chat_path.read_text(encoding="utf-8") if chat_path.exists() else ""
            
            return jsonify({
                "translation_prompt": translation_prompt,
                "chat_prompt": chat_prompt,
                "openai_base_url": config.openai_base_url,
                "translation_model": config.translation_model,
                "translation_temperature": config.translation_temperature,
                "max_chunk_chars": config.max_chunk_chars,
                "request_timeout_sec": config.request_timeout_sec,
                "overwrite_default": config.overwrite_default
            })
        else:
            data = request.json
            
            if 'translation_prompt' in data:
                translation_path.write_text(data['translation_prompt'], encoding="utf-8")
            if 'chat_prompt' in data:
                chat_path.write_text(data['chat_prompt'], encoding="utf-8")
                
            local_config = {}
            if local_config_path.exists():
                with local_config_path.open("r", encoding="utf-8") as f:
                    local_config = json.load(f)
            
            if 'openai_base_url' in data:
                local_config['openai_base_url'] = data['openai_base_url']
                config.openai_base_url = data['openai_base_url']
            if 'translation_model' in data:
                local_config['translation_model'] = data['translation_model']
                config.translation_model = data['translation_model']
            if 'translation_temperature' in data:
                local_config['translation_temperature'] = float(data['translation_temperature'])
                config.translation_temperature = float(data['translation_temperature'])
            if 'max_chunk_chars' in data:
                local_config['max_chunk_chars'] = int(data['max_chunk_chars'])
                config.max_chunk_chars = int(data['max_chunk_chars'])
            if 'request_timeout_sec' in data:
                local_config['request_timeout_sec'] = int(data['request_timeout_sec'])
                config.request_timeout_sec = int(data['request_timeout_sec'])
            if 'overwrite_default' in data:
                local_config['overwrite_default'] = bool(data['overwrite_default'])
                config.overwrite_default = bool(data['overwrite_default'])
                
            local_config_path.parent.mkdir(parents=True, exist_ok=True)
            with local_config_path.open("w", encoding="utf-8") as f:
                json.dump(local_config, f, ensure_ascii=False, indent=2)
                
            return jsonify({"success": True})
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route('/api/chat', methods=['POST'])
def api_chat():
    data = request.json
    original = data.get('original', '')
    translated = data.get('translated', '')
    history = data.get('history', [])
    message = data.get('message', '')
    
    if not message:
        return jsonify({"error": "Empty message"}), 400
        
    glossary_data = read_glossary()
    glossary_text = "\n".join([f"- {g['en']}: {g['ko']}" for g in glossary_data])
    if not glossary_text:
        glossary_text = "(None provided yet)"
    
    service = TranslationService(config)
    try:
        response = service.chat_with_context(
            original_text=original,
            translated_text=translated,
            glossary_text=glossary_text,
            history=history,
            user_message=message
        )
        return jsonify(response)
    except Exception as e:
        import traceback
        traceback.print_exc()
        return jsonify({"error": str(e)}), 500

if __name__ == '__main__':
    if getattr(sys, 'frozen', False):
        import threading
        import webview
        import time
        
        def start_server():
            app.run(port=5000, debug=False, use_reloader=False)
            
        t = threading.Thread(target=start_server)
        t.daemon = True
        t.start()
        
        # 서버 구동 대기 후 창 생성
        time.sleep(1)
        webview.create_window("Emmaus Translation Studio", "http://127.0.0.1:5000/", width=1400, height=900)
        webview.start()
    else:
        app.run(port=3001, debug=True)

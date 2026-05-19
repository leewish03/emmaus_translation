import sys
from pathlib import Path
import json

# 프로젝트 경로 설정
sys.path.append(str(Path(__file__).parent))

from bhs3_app.config import load_app_config
from bhs3_app.indexer import LibraryIndexer
from bhs3_app.book_names import normalize_reference_label, korean_reference_from_parts, get_book_by_number, get_book_by_url_code, get_book_by_name
from bhs3_app.models import LessonMetadata

print("Loading config...")
config = load_app_config()
indexer = LibraryIndexer(config)
books = indexer.scan()

print(f"Total books found: {len(books)}")

for book in books:
    print(f"Book: {book.title}")
    for ch in book.chapters:
        print(f"  Chapter: {ch.chapter_title}")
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
                
                print(f"    Found {len(all_refs)} references in metadata.")
                for ref in all_refs:
                    book_ref = None
                    if ref.bible_book is not None:
                        book_ref = get_book_by_number(ref.bible_book) or get_book_by_url_code(str(ref.bible_book)) or get_book_by_name(str(ref.bible_book))
                    
                    print(f"      ref.bible_book: {ref.bible_book}, book_ref found: {book_ref is not None}")
                    if book_ref and ref.chapter_start is not None:
                        try:
                            norm = korean_reference_from_parts(
                                book_number=book_ref["number"],
                                chapter=ref.chapter_start,
                                chapter_end=ref.chapter_end,
                                verse_start=ref.verse_start,
                                verse_end=ref.verse_end,
                                use_abbreviation=True
                            )
                            print(f"        Normalized Part: {norm}")
                        except Exception as ex:
                            print(f"        [ERR] korean_reference_from_parts error: {ex}")
                    else:
                        label = ref.label or ref.title
                        if label:
                            try:
                                norm = normalize_reference_label(label, use_abbreviation=True)
                                print(f"        Normalized Label: {norm}")
                            except Exception as ex:
                                print(f"        [ERR] normalize_reference_label error: {ex}")
                        else:
                            print("        No book/chapter and no label/title")
            except Exception as e:
                print(f"    [ERR] Error parsing metadata: {e}")

from __future__ import annotations

import argparse
import json
import sys

from bhs3_app.config import AppConfig, load_app_config
from bhs3_app.indexer import LibraryIndexer
from bhs3_app.job_runner import JobRunner
from bhs3_app.logging_utils import setup_logging


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(description="BHS3 번역 및 성구집 제작기")
    subparsers = parser.add_subparsers(dest="command")

    subparsers.add_parser("scan", help="organized 입력 폴더를 스캔합니다.")
    subparsers.add_parser("gui", help="GUI를 실행합니다.")

    translate = subparsers.add_parser("translate", help="장별 번역 Markdown을 생성합니다.")
    translate.add_argument("--book", required=True, help="책 제목")
    translate.add_argument("--chapter", type=int, action="append", dest="chapters", help="장 번호")
    translate.add_argument("--all-chapters", action="store_true", help="책의 모든 장을 처리합니다.")
    translate.add_argument("--overwrite", action="store_true", help="기존 결과를 덮어씁니다.")
    translate.add_argument("--model", help="OpenAI 모델명")

    booklet = subparsers.add_parser("booklet", help="장별 성구집 Markdown을 생성합니다.")
    booklet.add_argument("--book", required=True, help="책 제목")
    booklet.add_argument("--chapter", type=int, action="append", dest="chapters", help="장 번호")
    booklet.add_argument("--all-chapters", action="store_true", help="책의 모든 장을 처리합니다.")
    booklet.add_argument("--overwrite", action="store_true", help="기존 결과를 덮어씁니다.")

    run = subparsers.add_parser("run", help="번역과 성구집을 배치 실행합니다.")
    run.add_argument("--mode", choices=("translate", "booklet", "both"), required=True)
    run.add_argument("--book", required=True, help="책 제목")
    run.add_argument("--chapter", type=int, action="append", dest="chapters", help="장 번호")
    run.add_argument("--all-chapters", action="store_true", help="책의 모든 장을 처리합니다.")
    run.add_argument("--overwrite", action="store_true", help="기존 결과를 덮어씁니다.")
    run.add_argument("--model", help="OpenAI 모델명")

    return parser


def resolve_chapters(indexer: LibraryIndexer, book: str, chapters: list[int] | None, all_chapters: bool):
    if all_chapters:
        return indexer.get_chapters_for_book(book)
    if chapters:
        return indexer.resolve_specific_chapters(book, chapters)
    raise ValueError("--chapter 또는 --all-chapters 중 하나는 필요합니다.")


def run_cli_command(args: argparse.Namespace, config: AppConfig) -> int:
    indexer = LibraryIndexer(config)
    library = indexer.scan()

    if args.command == "scan":
        summary = indexer.write_library_manifest(library)
        print(json.dumps(summary, ensure_ascii=False, indent=2))
        return 0

    if args.command in {"translate", "booklet", "run"}:
        if getattr(args, "model", None):
            config.translation_model = args.model

        chapters = resolve_chapters(indexer, args.book, getattr(args, "chapters", None), args.all_chapters)
        runner = JobRunner(config, indexer=indexer)
        mode = args.mode if args.command == "run" else args.command
        results = runner.run(
            chapters=chapters,
            mode=mode,
            overwrite=args.overwrite or config.overwrite_default,
        )
        print(json.dumps([result.to_dict() for result in results], ensure_ascii=False, indent=2))
        return 0 if all(result.status != "failed" for result in results) else 1

    from bhs3_app.gui import launch_gui

    return launch_gui(config)


def main(argv: list[str] | None = None) -> int:
    parser = build_parser()
    args = parser.parse_args(argv)
    config = load_app_config()
    setup_logging(config.log_path, config.log_level)

    if not args.command:
        args.command = "gui"
    return run_cli_command(args, config)


if __name__ == "__main__":
    raise SystemExit(main(sys.argv[1:]))

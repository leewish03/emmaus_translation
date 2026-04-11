from __future__ import annotations

import sys

from .app_paths import QML_DIR
from .bridge import AppBridge
from .config import AppConfig


def launch_gui(config: AppConfig) -> int:
    try:
        from PySide6.QtGui import QGuiApplication
        from PySide6.QtQml import QQmlApplicationEngine
    except ImportError as exc:
        raise RuntimeError("PySide6가 필요합니다. requirements.txt를 설치한 뒤 다시 실행하세요.") from exc

    from .qml_models import DictListModel

    app = QGuiApplication(sys.argv)
    books_model = DictListModel(["title", "chapterCount"])
    chapters_model = DictListModel(["chapterNumber", "chapterTitle", "selected", "hasTranslation", "hasBooklet"])
    bridge = AppBridge(config, books_model, chapters_model)

    engine = QQmlApplicationEngine()
    engine.rootContext().setContextProperty("bridge", bridge)
    engine.rootContext().setContextProperty("booksModel", books_model)
    engine.rootContext().setContextProperty("chaptersModel", chapters_model)
    engine.load(str(QML_DIR / "Main.qml"))

    if not engine.rootObjects():
        return 1

    bridge.scanLibrary()
    return app.exec()

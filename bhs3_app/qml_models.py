from __future__ import annotations

from PySide6.QtCore import QAbstractListModel, QModelIndex, Qt


class DictListModel(QAbstractListModel):
    def __init__(self, roles: list[str], parent=None):
        super().__init__(parent)
        self._roles = roles
        self._items: list[dict[str, object]] = []
        self._role_map = {Qt.UserRole + index + 1: role.encode("utf-8") for index, role in enumerate(roles)}

    def rowCount(self, parent=QModelIndex()) -> int:  # noqa: N802
        if parent.isValid():
            return 0
        return len(self._items)

    def data(self, index: QModelIndex, role: int = Qt.DisplayRole):  # noqa: N802
        if not index.isValid():
            return None
        item = self._items[index.row()]
        if role == Qt.DisplayRole:
            return item
        role_name = self._role_map.get(role)
        if not role_name:
            return None
        return item.get(role_name.decode("utf-8"))

    def roleNames(self):  # noqa: N802
        return self._role_map

    def set_items(self, items: list[dict[str, object]]) -> None:
        self.beginResetModel()
        self._items = items
        self.endResetModel()

    def update_item(self, row: int, key: str, value: object) -> None:
        if row < 0 or row >= len(self._items):
            return
        self._items[row][key] = value
        model_index = self.index(row, 0)
        role_key = None
        for role, name in self._role_map.items():
            if name.decode("utf-8") == key:
                role_key = role
                break
        if role_key is not None:
            self.dataChanged.emit(model_index, model_index, [role_key])

    def item(self, row: int) -> dict[str, object] | None:
        if row < 0 or row >= len(self._items):
            return None
        return self._items[row]

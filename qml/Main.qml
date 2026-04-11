import QtQuick
import QtQuick.Controls
import QtQuick.Layouts
import QtQuick.Controls.Material

ApplicationWindow {
    id: window
    width: 1600
    height: 980
    visible: true
    title: "BHS3 번역 및 성구집 제작기"

    Material.theme: Material.Light
    Material.accent: "#b85c38"

    property string currentMode: "both"

    background: Rectangle {
        gradient: Gradient {
            GradientStop { position: 0.0; color: "#f6efe7" }
            GradientStop { position: 0.45; color: "#f3f5f7" }
            GradientStop { position: 1.0; color: "#e9eef2" }
        }
    }

    header: ToolBar {
        padding: 16
        contentItem: RowLayout {
            spacing: 16

            ColumnLayout {
                Layout.fillWidth: true
                spacing: 2

                Label {
                    text: "BHS3 번역 및 성구집 제작기"
                    font.pixelSize: 28
                    font.family: "Bahnschrift"
                    font.weight: Font.DemiBold
                    color: "#1e2a32"
                }

                Label {
                    text: "organized lesson을 읽어 번역과 성구집을 장별 Markdown으로 생성합니다."
                    color: "#5d6970"
                    font.pixelSize: 13
                }
            }

            Button {
                text: "다시 스캔"
                onClicked: bridge.scanLibrary()
            }

            Button {
                text: "출력 폴더"
                onClicked: bridge.openOutputRoot()
            }
        }
    }

    RowLayout {
        anchors.fill: parent
        anchors.margins: 24
        spacing: 18

        Frame {
            Layout.fillHeight: true
            Layout.preferredWidth: 310
            padding: 18
            background: Rectangle {
                radius: 28
                color: "#ffffff"
                border.color: "#dfdfdf"
            }

            ColumnLayout {
                anchors.fill: parent
                spacing: 14

                Label {
                    text: "Books"
                    font.family: "Bahnschrift"
                    font.pixelSize: 22
                    color: "#24323b"
                }

                TextField {
                    placeholderText: "책 검색"
                    onTextChanged: bridge.filterBooks(text)
                    Layout.fillWidth: true
                }

                ListView {
                    id: booksView
                    Layout.fillWidth: true
                    Layout.fillHeight: true
                    model: booksModel
                    spacing: 10
                    clip: true

                    delegate: ItemDelegate {
                        required property string title
                        required property int chapterCount

                        width: booksView.width
                        padding: 0
                        background: Rectangle {
                            radius: 20
                            color: bridge.selectedBookTitle === title ? "#24323b" : "#f5f1ec"
                            border.color: bridge.selectedBookTitle === title ? "#24323b" : "#e2d7cb"
                        }

                        contentItem: RowLayout {
                            anchors.fill: parent
                            anchors.margins: 14
                            spacing: 10

                            ColumnLayout {
                                Layout.fillWidth: true
                                spacing: 2

                                Label {
                                    text: title
                                    color: bridge.selectedBookTitle === title ? "#ffffff" : "#24323b"
                                    wrapMode: Text.Wrap
                                    font.pixelSize: 15
                                    font.family: "Bahnschrift"
                                }

                                Label {
                                    text: chapterCount + " chapters"
                                    color: bridge.selectedBookTitle === title ? "#d1dde4" : "#7b858b"
                                    font.pixelSize: 12
                                }
                            }
                        }

                        onClicked: bridge.chooseBook(title)
                    }
                }
            }
        }

        Frame {
            Layout.fillHeight: true
            Layout.preferredWidth: 520
            padding: 18
            background: Rectangle {
                radius: 28
                color: "#ffffff"
                border.color: "#dfdfdf"
            }

            ColumnLayout {
                anchors.fill: parent
                spacing: 14

                RowLayout {
                    Layout.fillWidth: true

                    Label {
                        text: bridge.selectedBookTitle === "" ? "Chapters" : bridge.selectedBookTitle
                        font.family: "Bahnschrift"
                        font.pixelSize: 22
                        color: "#24323b"
                        Layout.fillWidth: true
                    }

                    Label {
                        text: bridge.selectedCount + " selected"
                        color: "#7b858b"
                    }
                }

                RowLayout {
                    Layout.fillWidth: true

                    Button {
                        text: "전체 선택"
                        onClicked: bridge.selectAllVisibleChapters()
                    }

                    Button {
                        text: "선택 해제"
                        onClicked: bridge.clearVisibleSelection()
                    }
                }

                ListView {
                    id: chapterList
                    Layout.fillWidth: true
                    Layout.fillHeight: true
                    model: chaptersModel
                    spacing: 10
                    clip: true

                    delegate: ItemDelegate {
                        required property int chapterNumber
                        required property string chapterTitle
                        required property bool selected
                        required property bool hasTranslation
                        required property bool hasBooklet

                        width: chapterList.width
                        padding: 0
                        background: Rectangle {
                            radius: 22
                            color: chapterList.currentIndex === index ? "#f0ede8" : "#f8f9fb"
                            border.color: chapterList.currentIndex === index ? "#cfa98f" : "#dde4e9"
                        }

                        contentItem: RowLayout {
                            anchors.fill: parent
                            anchors.margins: 14
                            spacing: 12

                            CheckBox {
                                checked: selected
                                onToggled: bridge.toggleChapterSelection(index, checked)
                            }

                            ColumnLayout {
                                Layout.fillWidth: true
                                spacing: 3

                                Label {
                                    text: "Chapter " + chapterNumber.toString().padStart(2, "0")
                                    color: "#8b5a44"
                                    font.pixelSize: 12
                                }

                                Label {
                                    text: chapterTitle
                                    wrapMode: Text.Wrap
                                    color: "#24323b"
                                    font.pixelSize: 15
                                    font.family: "Bahnschrift"
                                }
                            }

                            Rectangle {
                                radius: 12
                                color: hasTranslation ? "#dcefe0" : "#eceff3"
                                implicitWidth: 74
                                implicitHeight: 28

                                Label {
                                    anchors.centerIn: parent
                                    text: "번역"
                                    color: hasTranslation ? "#22603b" : "#7b858b"
                                    font.pixelSize: 12
                                }
                            }

                            Rectangle {
                                radius: 12
                                color: hasBooklet ? "#f4e1d8" : "#eceff3"
                                implicitWidth: 74
                                implicitHeight: 28

                                Label {
                                    anchors.centerIn: parent
                                    text: "성구집"
                                    color: hasBooklet ? "#8b4a2f" : "#7b858b"
                                    font.pixelSize: 12
                                }
                            }
                        }

                        onClicked: {
                            chapterList.currentIndex = index
                            bridge.previewSource(index)
                        }
                    }
                }

                Frame {
                    Layout.fillWidth: true
                    padding: 18
                    background: Rectangle {
                        radius: 24
                        color: "#24323b"
                    }

                    ColumnLayout {
                        anchors.fill: parent
                        spacing: 12

                        Label {
                            text: "작업"
                            color: "#ffffff"
                            font.family: "Bahnschrift"
                            font.pixelSize: 20
                        }

                        RowLayout {
                            Layout.fillWidth: true
                            spacing: 10

                            Repeater {
                                model: [
                                    { label: "번역", value: "translate" },
                                    { label: "성구집", value: "booklet" },
                                    { label: "둘 다", value: "both" }
                                ]

                                delegate: Button {
                                    required property var modelData
                                    text: modelData.label
                                    flat: window.currentMode !== modelData.value
                                    highlighted: window.currentMode === modelData.value
                                    onClicked: window.currentMode = modelData.value
                                }
                            }
                        }

                        CheckBox {
                            id: overwriteBox
                            text: "기존 파일 덮어쓰기"
                            checked: false
                            palette.windowText: "#ffffff"
                        }

                        RowLayout {
                            Layout.fillWidth: true
                            spacing: 10

                            Button {
                                text: bridge.busy ? "실행 중" : "실행"
                                enabled: !bridge.busy
                                Layout.fillWidth: true
                                onClicked: bridge.runJobs(window.currentMode, overwriteBox.checked)
                            }

                            Button {
                                text: "취소"
                                enabled: bridge.busy
                                onClicked: bridge.cancelRun()
                            }

                            Button {
                                text: "실패 재실행"
                                enabled: !bridge.busy
                                onClicked: bridge.rerunFailed(window.currentMode, true)
                            }
                        }
                    }
                }
            }
        }

        Frame {
            Layout.fillHeight: true
            Layout.fillWidth: true
            padding: 18
            background: Rectangle {
                radius: 28
                color: "#ffffff"
                border.color: "#dfdfdf"
            }

            ColumnLayout {
                anchors.fill: parent
                spacing: 14

                RowLayout {
                    Layout.fillWidth: true

                    Label {
                        text: "Preview"
                        font.family: "Bahnschrift"
                        font.pixelSize: 22
                        color: "#24323b"
                        Layout.fillWidth: true
                    }

                    Button {
                        text: "원문"
                        enabled: chapterList.currentIndex >= 0
                        onClicked: bridge.previewSource(chapterList.currentIndex)
                    }

                    Button {
                        text: "번역"
                        enabled: chapterList.currentIndex >= 0
                        onClicked: bridge.previewTranslation(chapterList.currentIndex)
                    }

                    Button {
                        text: "성구집"
                        enabled: chapterList.currentIndex >= 0
                        onClicked: bridge.previewBooklet(chapterList.currentIndex)
                    }

                    Button {
                        text: "책 폴더"
                        onClicked: bridge.openCurrentBookOutput()
                    }
                }

                TextArea {
                    Layout.fillWidth: true
                    Layout.fillHeight: true
                    readOnly: true
                    wrapMode: TextArea.Wrap
                    text: bridge.previewText
                    background: Rectangle {
                        radius: 24
                        color: "#fbfbfa"
                        border.color: "#e4dfd9"
                    }
                    font.family: "Consolas"
                    font.pixelSize: 14
                    padding: 16
                }

                Frame {
                    Layout.fillWidth: true
                    Layout.preferredHeight: 240
                    padding: 16
                    background: Rectangle {
                        radius: 24
                        color: "#f5f7f9"
                        border.color: "#dde4e9"
                    }

                    ColumnLayout {
                        anchors.fill: parent
                        spacing: 10

                        RowLayout {
                            Layout.fillWidth: true

                            Label {
                                text: bridge.statusText
                                color: "#24323b"
                                Layout.fillWidth: true
                            }

                            Label {
                                text: bridge.progressValue + "%"
                                color: "#7b858b"
                            }
                        }

                        ProgressBar {
                            Layout.fillWidth: true
                            from: 0
                            to: 100
                            value: bridge.progressValue
                        }

                        TextArea {
                            Layout.fillWidth: true
                            Layout.fillHeight: true
                            readOnly: true
                            wrapMode: TextArea.Wrap
                            text: bridge.logText
                            background: Rectangle {
                                radius: 18
                                color: "#ffffff"
                                border.color: "#dde4e9"
                            }
                            padding: 12
                            font.family: "Consolas"
                            font.pixelSize: 13
                        }
                    }
                }
            }
        }
    }
}

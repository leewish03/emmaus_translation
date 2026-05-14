const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const cors = require('cors');
const fs = require('fs');
const path = require('path');
// const { OpenAI } = require('openai'); // 실제 배포 시 주석 해제

const app = express();
app.use(cors());
app.use(express.json());

// --- Database Setup (SQLite) ---
const dbFile = path.join(__dirname, 'bhs4_database.sqlite');
const db = new sqlite3.Database(dbFile);

db.serialize(() => {
  db.run(`CREATE TABLE IF NOT EXISTS glossary (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    en_term TEXT UNIQUE NOT NULL,
    ko_term TEXT NOT NULL
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS chapters (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    file_path TEXT NOT NULL,
    original_text TEXT,
    translated_text TEXT,
    status TEXT DEFAULT 'untranslated'
  )`);
});

// --- API Endpoints ---

app.get('/api/chapters', (req, res) => {
  db.all("SELECT id, title, status FROM chapters", [], (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(rows);
  });
});

app.get('/api/chapters/:id', (req, res) => {
  const { id } = req.params;
  db.get("SELECT original_text AS original, translated_text AS translated FROM chapters WHERE id = ?", [id], (err, row) => {
    if (err) return res.status(500).json({ error: err.message });
    if (!row) return res.status(404).json({ error: 'Chapter not found' });
    res.json(row);
  });
});

app.post('/api/save', (req, res) => {
  const { chapterId, translatedText } = req.body;
  db.run("UPDATE chapters SET translated_text = ?, status = 'done' WHERE id = ?", [translatedText, chapterId], function(err) {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ success: true, updated: this.changes });
  });
});

app.get('/api/glossary', (req, res) => {
  db.all("SELECT id, en_term AS en, ko_term AS ko FROM glossary", [], (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(rows);
  });
});

app.post('/api/glossary', (req, res) => {
  const { en, ko } = req.body;
  db.run("INSERT INTO glossary (en_term, ko_term) VALUES (?, ?)", [en, ko], function(err) {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ id: this.lastID, en, ko });
  });
});

app.delete('/api/glossary/:id', (req, res) => {
  const { id } = req.params;
  db.run("DELETE FROM glossary WHERE id = ?", [id], function(err) {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ success: true, deleted: this.changes });
  });
});

// 6. 프로젝트 폴더 가져오기 (Import)
app.post('/api/projects/import', (req, res) => {
  const { folderPath } = req.body;
  // 실제로는 folderPath 내의 .md 파일들을 스캔하여 DB에 삽입하는 로직이 들어갑니다.
  // 여기서는 예시로 하드코딩된 데이터를 DB에 삽입합니다.
  const sampleData = [
    { title: 'Chapter 1: God', file: 'ch1.md', text: '# Chapter 1: God\n\nGod is love.' },
    { title: 'Chapter 2: Jesus', file: 'ch2.md', text: '# Chapter 2: Jesus\n\nJesus wept.' },
  ];
  
  const stmt = db.prepare("INSERT INTO chapters (title, file_path, original_text, status) VALUES (?, ?, ?, 'untranslated')");
  sampleData.forEach(d => stmt.run([d.title, d.file, d.text]));
  stmt.finalize();

  res.json({ success: true, message: `Imported ${sampleData.length} chapters from ${folderPath}` });
});

// 7. 프로젝트 결과 내보내기 (Export)
app.post('/api/projects/export', (req, res) => {
  const { outputFolder } = req.body;
  // DB의 번역 완료된 데이터를 읽어 지정된 폴더에 마크다운 파일로 저장합니다.
  db.all("SELECT title, file_path, translated_text FROM chapters WHERE status = 'done'", [], (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    if (rows.length === 0) return res.json({ success: false, message: 'No translated chapters to export.' });
    
    // 실제 환경에서는 fs.writeFileSync 로 outputFolder 에 파일 저장
    res.json({ success: true, message: `Exported ${rows.length} chapters to ${outputFolder}` });
  });
});

// 8. 성구집 생성 (Build Scripture)
app.post('/api/build_scripture', (req, res) => {
  const { chapterId } = req.body;
  // bible.json을 참조하여 성구집 .md 파일을 생성하는 로직
  res.json({ success: true, message: `성구집 생성이 완료되었습니다 (Chapter ID: ${chapterId})` });
});

// 9. 성경 구절 검색
app.get('/api/bible/:ref', (req, res) => {
  const { ref } = req.params;
  // bible.json 검색 로직 모방
  res.json({ ref: ref, text: '우리가 알거니와 하나님을 사랑하는 자 곧 그의 뜻대로 부르심을 입은 자들에게는 모든 것이 합력하여 선을 이루느니라' });
});

app.post('/api/translate', async (req, res) => {
  const { text, chapterId } = req.body;
  try {
    const glossaryRows = await new Promise((resolve, reject) => {
      db.all("SELECT en_term, ko_term FROM glossary", [], (err, rows) => {
        if (err) reject(err);
        else resolve(rows);
      });
    });

    const glossaryRules = glossaryRows.map(row => `- "${row.en_term}" -> "${row.ko_term}"`).join('\n');
    const systemPrompt = `당신은 기독교 신앙서적 번역가입니다. 원문을 한국어로 마크다운 형식을 유지하며 번역하세요. 다음의 용어집(Glossary) 규칙을 무조건 엄수하여 번역하세요:\n${glossaryRules}`;

    const mockTranslatedText = `# (번역된 제목)\n\n이것은 AI에 의해 번역된 텍스트입니다.\n\n적용된 용어집 규칙 수: ${glossaryRows.length}개`;
    db.run("UPDATE chapters SET status = 'draft' WHERE id = ?", [chapterId]);

    res.json({ translatedText: mockTranslatedText });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Translation failed' });
  }
});

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => {
  console.log('BHS4 Backend Server running on http://localhost:' + PORT);
});

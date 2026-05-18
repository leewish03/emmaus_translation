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

  db.run(`CREATE TABLE IF NOT EXISTS settings_store (
    id INTEGER PRIMARY KEY,
    data TEXT
  )`);

  // 초기 설정값 삽입
  db.get("SELECT COUNT(*) AS count FROM settings_store", [], (err, row) => {
    if (!err && row && row.count === 0) {
      const defaultSettings = {
        translation_prompt: "당신은 기독교 신앙서적 번역가입니다. 원문을 한국어로 마크다운 형식을 유지하며 번역하세요.",
        chat_prompt: "당신은 신학 도우미입니다. 번역에 대한 질문이나 검토 요청에 친절하게 답변해주세요.",
        openai_base_url: "https://api.openai.com/v1",
        translation_model: "gpt-4o",
        translation_temperature: 0.2,
        max_chunk_chars: 6000,
        request_timeout_sec: 180,
        overwrite_default: false
      };
      db.run("INSERT INTO settings_store (id, data) VALUES (1, ?)", [JSON.stringify(defaultSettings)]);
    }
  });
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
  db.get("SELECT original_text AS original, translated_text AS translated, status FROM chapters WHERE id = ?", [id], (err, row) => {
    if (err) return res.status(500).json({ error: err.message });
    if (!row) return res.status(404).json({ error: 'Chapter not found' });
    
    // scriptures 및 ai_metadata 기본값(Mock) 제공하여 프론트엔드가 에러 없이 풍성한 데이터를 렌더링하도록 유도
    res.json({
      original: row.original,
      translated: row.translated || '',
      scriptures: ["요 3:16", "롬 8:28"],
      ai_metadata: {
        review_flags: [
          { type: "신학적 검토", source_snippet: "God sent his only begotten Son", note: "독생자(only begotten Son)의 번역이 삼위일체 신학적으로 바르게 되었는지 검토가 필요합니다." }
        ],
        term_decisions: [
          { source_term: "begotten", target_term: "독생하신", reason: "전통적이고 올바른 개혁주의 성경 신학 용어에 따라 '독생하신'으로 제안합니다." },
          { source_term: "Word", target_term: "말씀", reason: "요한복음의 Logos는 '말씀'으로 고정 번역하는 것이 적절합니다." }
        ]
      }
    });
  });
});

app.post('/api/chapters/:id/status', (req, res) => {
  const { id } = req.params;
  const { status } = req.body;
  db.run("UPDATE chapters SET status = ? WHERE id = ?", [status, id], function(err) {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ success: true, updated: this.changes });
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

// 6. 프로젝트 폴더 가져오기 (Import) - 프론트엔드 다이얼로그 호출 대응
app.post('/api/projects/import_dialog', (req, res) => {
  db.get("SELECT COUNT(*) AS count FROM chapters", [], (err, row) => {
    if (err) return res.status(500).json({ error: err.message });
    if (row.count === 0) {
      const sampleData = [
        { title: '[Vol.1] Chapter 1: The Character of God', file: 'ch1.md', text: '# Chapter 1: The Character of God\n\nGod is love. He that loveth not knoweth not God; for God is love. In this was manifested the love of God toward us, because that God sent his only begotten Son into the world, that we might live through him.' },
        { title: '[Vol.1] Chapter 2: The Deity of Jesus Christ', file: 'ch2.md', text: '# Chapter 2: The Deity of Jesus Christ\n\nIn the beginning was the Word, and the Word was with God, and the Word was God. The same was in the beginning with God. All things were made by him; and without him was not any thing made that was made.' },
      ];
      const stmt = db.prepare("INSERT INTO chapters (title, file_path, original_text, status) VALUES (?, ?, ?, 'untranslated')");
      sampleData.forEach(d => stmt.run([d.title, d.file, d.text]));
      stmt.finalize();
      return res.json({ success: true, path: 'Mock_Import_Directory', message: `${sampleData.length}개의 모의 장(Chapter)을 스캔 및 삽입했습니다.` });
    }
    res.json({ success: true, path: 'Mock_Import_Directory', message: `이미 ${row.count}개의 장이 데이터베이스에 존재합니다.` });
  });
});

app.post('/api/projects/import', (req, res) => {
  res.redirect(307, '/api/projects/import_dialog');
});

// 7. 프로젝트 결과 내보내기 (Export) - 프론트엔드 다이얼로그 호출 대응
app.post('/api/projects/export_dialog', (req, res) => {
  db.all("SELECT title, file_path, translated_text FROM chapters WHERE status = 'done'", [], (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ success: true, path: 'Mock_Export_Directory', message: `${rows.length}개의 완료된 번역 파일을 모의 내보냈습니다.` });
  });
});

app.post('/api/projects/export', (req, res) => {
  res.redirect(307, '/api/projects/export_dialog');
});

// 8. 성구집 생성 (Build Scripture)
app.post('/api/build_scripture', (req, res) => {
  const { chapterId } = req.body;
  res.json({ success: true, message: `성구집 생성이 완료되었습니다 (Chapter ID: ${chapterId})` });
});

// 9. 성경 구절 검색
app.get('/api/bible/lookup', (req, res) => {
  const query = req.query.q || '';
  if (!query) {
    return res.status(400).json({ error: "Empty query" });
  }
  const mockBible = {
    '요 3:16': {
      heading: '요한복음 3장 16절 (개역개정)',
      lines: [['16', '하나님이 세상을 이처럼 사랑하사 독생자를 주셨으니 이는 그를 믿는 자마다 멸망하지 않고 영생을 얻게 하려 하심이라']]
    },
    '롬 8:28': {
      heading: '로마서 8장 28절 (개역개정)',
      lines: [['28', '우리가 알거니와 하나님을 사랑하는 자 곧 그의 뜻대로 부르심을 입은 자들에게는 모든 것이 합력하여 선을 이루느니라']]
    }
  };
  const result = mockBible[query] || {
    heading: `${query} (개역개정 - Mock)`,
    lines: [['1', '이것은 모의(Mock) 성구 본문입니다. 해당 구절의 실제 본문은 데이터베이스를 참조하십시오.']]
  };
  res.json(result);
});

app.get('/api/bible/:ref', (req, res) => {
  const { ref } = req.params;
  res.json({ ref: ref, text: '우리가 알거니와 하나님을 사랑하는 자 곧 그의 뜻대로 부르심을 입은 자들에게는 모든 것이 합력하여 선을 이루느니라' });
});

// 10. 설정 API (Settings GET/POST)
app.get('/api/settings', (req, res) => {
  db.get("SELECT data FROM settings_store WHERE id = 1", [], (err, row) => {
    if (err) return res.status(500).json({ error: err.message });
    if (!row) return res.json({});
    res.json(JSON.parse(row.data));
  });
});

app.post('/api/settings', (req, res) => {
  db.get("SELECT data FROM settings_store WHERE id = 1", [], (err, row) => {
    if (err) return res.status(500).json({ error: err.message });
    let currentSettings = {};
    if (row) {
      currentSettings = JSON.parse(row.data);
    }
    const newSettings = { ...currentSettings, ...req.body };
    db.run("INSERT OR REPLACE INTO settings_store (id, data) VALUES (1, ?)", [JSON.stringify(newSettings)], function(err) {
      if (err) return res.status(500).json({ error: err.message });
      res.json({ success: true });
    });
  });
});

// 11. AI 챗봇 API (Chat POST)
app.post('/api/chat', (req, res) => {
  const { original, translated, history, message } = req.body;
  if (!message) {
    return res.status(400).json({ error: "Empty message" });
  }

  // 모의 응답 작성 - 신학적 분석 응답 모방 및 용어집 추가 기능 대응
  let reply_message = `신학 대화 에이전트의 답변입니다.\n\n질문하신 "${message}"에 대하여 신학적으로 분석한 의견은 다음과 같습니다.\n\n"God sends his only begotten Son"에 사용된 'begotten'은 단순 창조물로서의 출생이 아닌, 성부 하나님의 영원한 독생자(Eternal Generation) 되심을 말합니다.`;
  
  const replacements = [];
  const new_glossary_terms = [];

  if (message.includes("사랑") || message.includes("love")) {
    replacements.push({ target_text: "사랑", replacement_text: "참된 사랑" });
    reply_message += `\n\n[자동 편집 제안] 본문 속의 '사랑'을 '참된 사랑'으로 미세 조정하였습니다.`;
  }
  
  if (message.includes("추가") || message.includes("용어")) {
    new_glossary_terms.push({ en: "Redemption", ko: "구속" });
    reply_message += `\n\n[용어 추가 제안] 'Redemption' -> '구속'을 용어집에 등재하도록 제안합니다.`;
  }

  res.json({
    reply_message,
    replacements,
    new_glossary_terms
  });
});

// 12. 번역 API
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
    
    // 모의 번역 텍스트 생성
    const mockTranslatedText = `# [Vol.1] Chapter 1: 하나님의 성품 (Character of God)\n\n하나님은 사랑이십니다. 사랑하지 아니하는 자는 하나님을 알지 못하나니 이는 하나님은 사랑이심이라. 하나님의 사랑이 우리에게 이렇게 나타난 바 되었으니 하나님이 자기의 독생자를 세상에 보내심은 그로 말미암아 우리를 살리려 하심이라.`;
    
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

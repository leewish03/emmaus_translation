import React, { useState, useEffect } from 'react';
import styled from 'styled-components';
import MDEditor from '@uiw/react-md-editor';

// --- Styled Components ---
const Container = styled.div`
  display: flex;
  height: 100vh;
  width: 100%;
  background-color: #1e1e2e;
  color: #cdd6f4;
  font-family: 'Inter', 'Segoe UI', sans-serif;
  overflow: hidden;
`;

const Sidebar = styled.div`
  flex-shrink: 0;
  background-color: #181825;
  display: flex;
  flex-direction: column;
`;

const SidebarHeader = styled.div`
  padding: 15px 20px;
  font-size: 1.1rem;
  font-weight: bold;
  border-bottom: 1px solid #313244;
  display: flex;
  justify-content: space-between;
  align-items: center;
`;

const IconButton = styled.button`
  background: none;
  border: none;
  color: #a6adc8;
  cursor: pointer;
  font-size: 1.2rem;
  &:hover { color: #cdd6f4; }
`;

const Button = styled.button`
  background-color: ${(props) => {
    if (props.$danger) return '#f38ba8';
    return props.$primary ? '#cba6f7' : '#45475a';
  }};
  color: ${(props) => (props.$primary || props.$danger ? '#11111b' : '#cdd6f4')};
  border: none;
  padding: 8px 12px;
  border-radius: 6px;
  cursor: pointer;
  font-weight: 600;
  transition: all 0.2s;

  &:hover {
    background-color: ${(props) => {
      if (props.$danger) return '#eba0ac';
      return props.$primary ? '#b4befe' : '#585b70';
    }};
    box-shadow: ${(props) => props.$primary ? '0 0 12px rgba(203, 166, 247, 0.4)' : 'none'};
    transform: translateY(-1px);
  }
  
  &:active {
    transform: translateY(0);
  }
  
  &:disabled {
    opacity: 0.5;
    cursor: not-allowed;
    box-shadow: none;
    transform: none;
  }
`;

const ChapterList = styled.ul`
  list-style: none;
  padding: 0;
  margin: 0;
  overflow-y: auto;
  flex-grow: 1;
`;

const ChapterItem = styled.li`
  padding: 12px 20px;
  cursor: pointer;
  background-color: ${(props) => (props.$active ? '#313244' : 'transparent')};
  border-left: 4px solid ${(props) => (props.$active ? '#cba6f7' : 'transparent')};
  
  &:hover {
    background-color: #313244;
  }
`;

const StatusBadge = styled.span`
  font-size: 0.7rem;
  padding: 2px 6px;
  border-radius: 10px;
  margin-left: 8px;
  background-color: ${(props) => {
    if (props.$status === 'done') return '#a6e3a1';
    if (props.$status === 'draft') return '#f9e2af';
    return '#f38ba8';
  }};
  color: #11111b;
`;

const MainWorkspace = styled.div`
  flex-grow: 1;
  display: flex;
  flex-direction: column;
  min-width: 0;
`;

const Topbar = styled.div`
  height: 60px;
  background: rgba(24, 24, 37, 0.85);
  backdrop-filter: blur(8px);
  border-bottom: 1px solid #313244;
  display: flex;
  align-items: center;
  padding: 0 20px;
  gap: 10px;
  z-index: 10;
`;

const EditorContainer = styled.div`
  display: flex;
  flex-grow: 1;
  overflow: hidden;
`;

const Pane = styled.div`
  display: flex;
  flex-direction: column;
`;

const PaneHeader = styled.div`
  padding: 10px 20px;
  background-color: #1e1e2e;
  border-bottom: 1px solid #313244;
  font-weight: bold;
  color: #a6adc8;
`;

const ToolsSidebar = styled.div`
  flex-shrink: 0;
  background-color: #181825;
  display: flex;
  flex-direction: column;
`;

const ToolSection = styled.div`
  padding: 20px;
  border-bottom: 1px solid #313244;
  flex-shrink: 0;
`;

const Input = styled.input`
  width: 100%;
  background-color: #1e1e2e;
  border: 1px solid #313244;
  color: #cdd6f4;
  padding: 8px;
  border-radius: 4px;
  margin-bottom: 10px;
  outline: none;
  
  &:focus {
    border-color: #cba6f7;
  }
`;

const TabBar = styled.div`
  display: flex;
  background-color: #11111b;
  border-bottom: 1px solid #313244;
  margin-bottom: 10px;
  flex-shrink: 0;
  width: 100%;
`;

const TabButton = styled.button`
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 4px;
  background: none;
  border: none;
  padding: 8px 2px;
  color: ${props => props.active ? '#cba6f7' : '#6c7086'};
  border-bottom: 2px solid ${props => props.active ? '#cba6f7' : 'transparent'};
  cursor: pointer;
  font-weight: ${props => props.active ? 'bold' : 'normal'};
  font-size: 0.75rem;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  transition: color 0.2s, border-color 0.2s;
  
  &:hover { 
    color: #cdd6f4; 
    background-color: rgba(255, 255, 255, 0.02);
  }
`;

const GlossaryItem = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 8px 0;
  border-bottom: 1px dashed #313244;
  font-size: 0.9rem;
`;

const DeleteBtn = styled.button`
  background: none;
  border: none;
  color: #f38ba8;
  cursor: pointer;
  font-size: 0.8rem;
  &:hover { text-decoration: underline; }
`;

const Resizer = styled.div`
  width: 4px;
  cursor: col-resize;
  background-color: #313244;
  flex-shrink: 0;
  transition: background-color 0.2s;
  &:hover, &:active {
    background-color: #cba6f7;
  }
`;

const TermDecisionItem = ({ term, onAdd }) => {
  const [source, setSource] = useState(term.source_term);
  const [target, setTarget] = useState(term.target_term);
  
  useEffect(() => {
    setSource(term.source_term);
    setTarget(term.target_term);
  }, [term]);

  return (
    <div style={{ marginBottom: '15px', padding: '10px', backgroundColor: '#181825', borderRadius: '4px', borderLeft: '3px solid #89b4fa' }}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '8px' }}>
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: '8px' }}>
          <span style={{ color: '#6c7086', fontSize: '11px', minWidth: '30px', marginTop: '6px' }}>원문:</span>
          <textarea 
            value={source} 
            onChange={e => setSource(e.target.value)} 
            style={{ 
              flexGrow: 1, padding: '6px', fontSize: '12px', color: '#f38ba8', 
              backgroundColor: '#11111b', border: '1px solid #313244', borderRadius: '4px',
              resize: 'vertical', minHeight: '32px', fontFamily: 'inherit', outline: 'none',
              lineHeight: '1.4'
            }} 
          />
        </div>
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: '8px' }}>
          <span style={{ color: '#6c7086', fontSize: '11px', minWidth: '30px', marginTop: '6px' }}>번역:</span>
          <textarea 
            value={target} 
            onChange={e => setTarget(e.target.value)} 
            style={{ 
              flexGrow: 1, padding: '6px', fontSize: '12px', color: '#a6e3a1', 
              backgroundColor: '#11111b', border: '1px solid #313244', borderRadius: '4px',
              resize: 'vertical', minHeight: '32px', fontFamily: 'inherit', outline: 'none',
              lineHeight: '1.4'
            }} 
          />
        </div>
      </div>
      <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '5px' }}>
        <Button 
          onClick={() => onAdd(source, target)} 
          style={{ padding: '4px 8px', fontSize: '11px', backgroundColor: '#313244', whiteSpace: 'nowrap' }}
        >
          ➕ 수정한 용어 추가
        </Button>
      </div>
      <div style={{ fontSize: '12px', color: '#a6adc8', marginTop: '5px', lineHeight: '1.4', padding: '4px', backgroundColor: '#11111b', borderRadius: '4px' }}>
        {term.reason}
      </div>
    </div>
  );
};

// --- Main Component ---
export default function TranslationStudioWidget() {
  const [chapters, setChapters] = useState([]);
  const [activeChapter, setActiveChapter] = useState(null);
  const [originalText, setOriginalText] = useState('');
  const [translatedText, setTranslatedText] = useState('');
  const [glossary, setGlossary] = useState([]);
  const [newEn, setNewEn] = useState('');
  const [newKo, setNewKo] = useState('');
  const [isTranslating, setIsTranslating] = useState(false);
  const [scriptureQuery, setScriptureQuery] = useState('');
  const [scriptureResult, setScriptureResult] = useState(null);
  const [extractedScriptures, setExtractedScriptures] = useState([]);
  const [aiMetadata, setAiMetadata] = useState(null);
  const [activeRightTab, setActiveRightTab] = useState('chat');
  const [chatMessages, setChatMessages] = useState([]);
  const [chatInput, setChatInput] = useState('');
  const [isChatting, setIsChatting] = useState(false);
  const [translationPrompt, setTranslationPrompt] = useState('');
  const [chatPrompt, setChatPrompt] = useState('');
  
  // Settings State
  const [openaiBaseUrl, setOpenaiBaseUrl] = useState('');
  const [translationModel, setTranslationModel] = useState('gpt-4o');
  const [translationTemperature, setTranslationTemperature] = useState(0.2);
  const [maxChunkChars, setMaxChunkChars] = useState(6000);
  const [requestTimeoutSec, setRequestTimeoutSec] = useState(180);
  const [overwriteDefault, setOverwriteDefault] = useState(false);
  const [isLoadingChapter, setIsLoadingChapter] = useState(false);
  // Resize State
  const [sidebarWidth, setSidebarWidth] = useState(280);
  const [toolsWidth, setToolsWidth] = useState(320);
  const [leftPaneWidth, setLeftPaneWidth] = useState(50); // percentage

  useEffect(() => {
    fetchChapters();
    fetchGlossary();
    fetchSettings();
  }, []);

  const fetchSettings = async () => {
    try {
      const res = await fetch('/api/settings');
      if (res.ok) {
        const data = await res.json();
        setTranslationPrompt(data.translation_prompt || '');
        setChatPrompt(data.chat_prompt || '');
        setOpenaiBaseUrl(data.openai_base_url || '');
        setTranslationModel(data.translation_model || 'gpt-4o');
        setTranslationTemperature(data.translation_temperature ?? 0.2);
        setMaxChunkChars(data.max_chunk_chars ?? 6000);
        setRequestTimeoutSec(data.request_timeout_sec ?? 180);
        setOverwriteDefault(data.overwrite_default ?? false);
      }
    } catch (e) {
      console.warn("API not connected.");
    }
  };

  const fetchChapters = async () => {
    try {
      const res = await fetch('/api/chapters');
      if (res.ok) setChapters(await res.json());
    } catch (e) {
      console.warn("API not connected.");
    }
  };

  const fetchGlossary = async () => {
    try {
      const res = await fetch('/api/glossary');
      if (res.ok) setGlossary(await res.json());
    } catch (e) {
      console.warn("API not connected.");
    }
  };

  const handleImport = async () => {
    try {
      const res = await fetch('/api/projects/import_dialog', { method: 'POST' });
      const data = await res.json();
      if (data.success) {
        alert(data.message);
        fetchChapters();
      }
    } catch (e) { alert("Import 실패!"); }
  };

  const handleExport = async () => {
    try {
      const res = await fetch('/api/projects/export_dialog', { method: 'POST' });
      const data = await res.json();
      if (data.success) {
        alert(data.message);
      }
    } catch (e) { alert("Export 실패!"); }
  };

  const handleSelectChapter = async (chap) => {
    setActiveChapter(chap);
    setIsLoadingChapter(true);
    try {
      const res = await fetch('/api/chapters/' + chap.id);
      if (res.ok) {
        const data = await res.json();
        setOriginalText(data.original);
        setTranslatedText(data.translated || '');
        setExtractedScriptures(data.scriptures || []);
        setAiMetadata(data.ai_metadata || null);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setIsLoadingChapter(false);
    }
  };

  const handleTranslate = async () => {
    if (!activeChapter) return;
    setIsTranslating(true);
    try {
      const res = await fetch('/api/translate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: originalText, chapterId: activeChapter.id })
      });
      if (res.ok) {
        const data = await res.json();
        setTranslatedText(data.translatedText);
        setChapters(chapters.map(c => c.id === activeChapter.id ? { ...c, status: 'draft' } : c));
      }
    } catch (e) { alert("번역 API 호출 실패"); }
    finally { setIsTranslating(false); }
  };

  const handleSave = async () => {
    if (!activeChapter) return;
    try {
      const res = await fetch('/api/save', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ chapterId: activeChapter.id, translatedText })
      });
      if (res.ok) {
        alert('저장되었습니다.');
        setChapters(chapters.map(c => c.id === activeChapter.id ? { ...c, status: 'done' } : c));
      }
    } catch (e) { alert("저장 실패"); }
  };

  const handleBuildScripture = async () => {
    if (!activeChapter) return;
    try {
      const res = await fetch('/api/build_scripture', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ chapterId: activeChapter.id })
      });
      if (res.ok) {
        const data = await res.json();
        alert(data.message);
      }
    } catch (e) { alert("성구집 생성 실패"); }
  };

  const handleStatusChange = async (newStatus) => {
    if (!activeChapter) return;
    try {
      const res = await fetch(`/api/chapters/${activeChapter.id}/status`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus })
      });
      if (res.ok) {
        setChapters(chapters.map(c => c.id === activeChapter.id ? { ...c, status: newStatus } : c));
        setActiveChapter({ ...activeChapter, status: newStatus });
      }
    } catch (e) {
      alert("상태 변경 실패");
    }
  };

  const handleSaveSettings = async () => {
    try {
      const res = await fetch('/api/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          translation_prompt: translationPrompt,
          chat_prompt: chatPrompt,
          openai_base_url: openaiBaseUrl,
          translation_model: translationModel,
          translation_temperature: parseFloat(translationTemperature),
          max_chunk_chars: parseInt(maxChunkChars),
          request_timeout_sec: parseInt(requestTimeoutSec),
          overwrite_default: overwriteDefault
        })
      });
      if (res.ok) {
        alert('설정이 성공적으로 저장되었습니다.');
      }
    } catch (e) {
      alert('설정 저장 실패');
    }
  };

  const handleAddGlossaryEntry = async (en, ko, clearInputs = false) => {
    if (!en || !ko) return;
    try {
      const res = await fetch('/api/glossary', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ en, ko })
      });
      if (res.ok) {
        const newItem = await res.json();
        setGlossary([...glossary, newItem]);
        if (clearInputs) {
          setNewEn(''); setNewKo('');
        }
        return true;
      }
    } catch (e) { console.error("Error adding glossary:", e); return false; }
  };

  const handleAddGlossary = async () => {
    await handleAddGlossaryEntry(newEn, newKo, true);
  };

  const handleDeleteGlossary = async (id) => {
    if (!window.confirm("삭제하시겠습니까?")) return;
    try {
      const res = await fetch('/api/glossary/' + id, { method: 'DELETE' });
      if (res.ok) {
        setGlossary(glossary.filter(g => g.id !== id));
      }
    } catch (e) { alert("삭제 실패"); }
  };

  const handleLookupScripture = async (queryStrOrEvent) => {
    if (queryStrOrEvent?.preventDefault) {
      queryStrOrEvent.preventDefault();
    }
    const q = typeof queryStrOrEvent === 'string' ? queryStrOrEvent : scriptureQuery;
    if (!q) return;
    
    if (typeof queryStrOrEvent === 'string') {
      setScriptureQuery(q);
    }
    
    try {
      const res = await fetch('/api/bible/lookup?q=' + encodeURIComponent(q));
      if (res.ok) {
        setScriptureResult(await res.json());
      } else {
        const errorData = await res.json();
        setScriptureResult({ error: errorData.error || "해당 성구를 찾을 수 없습니다." });
      }
    } catch (e) {
      setScriptureResult({ error: "성구 검색 실패" });
    }
  };

  const handleSendMessage = async (e) => {
    if (e) e.preventDefault();
    if (!chatInput.trim() || !activeChapter || isChatting) return;
    
    const userMessage = chatInput.trim();
    setChatInput('');
    const newHistory = [...chatMessages, { role: 'user', content: userMessage }];
    setChatMessages(newHistory);
    setIsChatting(true);

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          original: originalText,
          translated: translatedText,
          history: chatMessages,
          message: userMessage
        })
      });
      
      if (res.ok) {
        const data = await res.json();
        const reply = data.reply_message || "응답이 없습니다.";
        setChatMessages([...newHistory, { role: 'assistant', content: reply }]);
        
        if (data.replacements && data.replacements.length > 0) {
          let currentText = translatedText;
          data.replacements.forEach(rep => {
            currentText = currentText.replace(rep.target_text, rep.replacement_text);
          });
          setTranslatedText(currentText);
        }
        
        if (data.new_glossary_terms && data.new_glossary_terms.length > 0) {
          data.new_glossary_terms.forEach(term => {
             handleAddGlossaryEntry(term.en, term.ko, false);
          });
        }
      } else {
        setChatMessages([...newHistory, { role: 'assistant', content: '❌ 에러가 발생했습니다.' }]);
      }
    } catch (err) {
      setChatMessages([...newHistory, { role: 'assistant', content: '❌ 통신에 실패했습니다.' }]);
    } finally {
      setIsChatting(false);
    }
  };

  // --- Keyboard & Input Handlers ---
  const handleChatKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  // --- Resize Handlers ---
  const startResizeSidebar = (e) => {
    e.preventDefault();
    const startX = e.clientX;
    const startWidth = sidebarWidth;
    const onMouseMove = (moveEvent) => {
      setSidebarWidth(Math.max(150, Math.min(600, startWidth + (moveEvent.clientX - startX))));
    };
    const onMouseUp = () => {
      document.removeEventListener('mousemove', onMouseMove);
      document.removeEventListener('mouseup', onMouseUp);
    };
    document.addEventListener('mousemove', onMouseMove);
    document.addEventListener('mouseup', onMouseUp);
  };

  const startResizeTools = (e) => {
    e.preventDefault();
    const startX = e.clientX;
    const startWidth = toolsWidth;
    const onMouseMove = (moveEvent) => {
      setToolsWidth(Math.max(150, Math.min(600, startWidth - (moveEvent.clientX - startX))));
    };
    const onMouseUp = () => {
      document.removeEventListener('mousemove', onMouseMove);
      document.removeEventListener('mouseup', onMouseUp);
    };
    document.addEventListener('mousemove', onMouseMove);
    document.addEventListener('mouseup', onMouseUp);
  };

  const startResizeEditor = (e) => {
    e.preventDefault();
    const startX = e.clientX;
    const startWidth = leftPaneWidth;
    const containerWidth = e.target.parentElement.getBoundingClientRect().width;
    
    const onMouseMove = (moveEvent) => {
      const deltaPercent = ((moveEvent.clientX - startX) / containerWidth) * 100;
      setLeftPaneWidth(Math.max(10, Math.min(90, startWidth + deltaPercent)));
    };
    const onMouseUp = () => {
      document.removeEventListener('mousemove', onMouseMove);
      document.removeEventListener('mouseup', onMouseUp);
    };
    document.addEventListener('mousemove', onMouseMove);
    document.addEventListener('mouseup', onMouseUp);
  };

  return (
    <Container>
      <Sidebar style={{ width: sidebarWidth }}>
        <SidebarHeader>
          <span>BHS4 Studio</span>
          <div>
            <IconButton onClick={handleImport} title="가져오기(Import)">📂</IconButton>
            <IconButton onClick={handleExport} title="내보내기(Export)" style={{ marginLeft: '10px' }}>💾</IconButton>
          </div>
        </SidebarHeader>
        <ChapterList>
          {chapters.map(chap => (
            <ChapterItem key={chap.id} $active={activeChapter?.id === chap.id} onClick={() => handleSelectChapter(chap)}>
              {chap.title}
              <StatusBadge $status={chap.status}>
                {chap.status === 'done' ? '완료' : chap.status === 'draft' ? '초안' : '미번역'}
              </StatusBadge>
            </ChapterItem>
          ))}
          {chapters.length === 0 && <div style={{ padding: '20px', color: '#6c7086' }}>상단의 📂 버튼을 눌러 프로젝트를 가져오세요.</div>}
        </ChapterList>
      </Sidebar>

      <Resizer onMouseDown={startResizeSidebar} />

      <MainWorkspace>
        <Topbar>
          <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
            {/* AI 번역 그룹 */}
            <div style={{ display: 'flex', gap: '8px', alignItems: 'center', borderRight: '1px solid #313244', paddingRight: '15px' }}>
              <span style={{ fontSize: '11px', color: '#6c7086', fontWeight: 'bold' }}>AI 작업</span>
              <Button $primary onClick={handleTranslate} disabled={isTranslating || !activeChapter}>
                {isTranslating ? '⏳ 번역 중...' : '🤖 AI 초벌 번역'}
              </Button>
            </div>

            {/* 파일 관리 그룹 */}
            <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
              <span style={{ fontSize: '11px', color: '#6c7086', fontWeight: 'bold' }}>파일 관리</span>
              <Button onClick={handleSave} disabled={!activeChapter}>💾 번역본 저장</Button>
              <Button onClick={handleBuildScripture} disabled={!activeChapter}>📖 성구집 파일 생성</Button>
            </div>
          </div>

          <div style={{ flexGrow: 1 }} />
          
          {/* 상태 관리 그룹 */}
          {activeChapter && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <span style={{ fontSize: '12px', color: '#a6adc8', fontWeight: 'bold' }}>현재 상태:</span>
              <select 
                value={activeChapter.status} 
                onChange={(e) => handleStatusChange(e.target.value)}
                style={{ 
                  padding: '6px 12px', 
                  borderRadius: '6px', 
                  backgroundColor: '#313244', 
                  color: '#cdd6f4', 
                  border: '1px solid #45475a', 
                  outline: 'none',
                  cursor: 'pointer',
                  fontWeight: 'bold'
                }}
              >
                <option value="untranslated">🔴 미번역</option>
                <option value="draft">🟡 초안 (검수 중)</option>
                <option value="done">🟢 완료</option>
              </select>
            </div>
          )}
        </Topbar>
        <EditorContainer>
          {!activeChapter ? (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', width: '100%', height: '100%', backgroundColor: '#1e1e2e', color: '#6c7086' }}>
              <div style={{ fontSize: '5rem', marginBottom: '20px', opacity: 0.5, filter: 'drop-shadow(0 0 10px rgba(203,166,247,0.2))' }}>🚀</div>
              <h2 style={{ color: '#cdd6f4', marginBottom: '10px', fontWeight: 'bold' }}>번역 스튜디오에 오신 것을 환영합니다</h2>
              <p style={{ fontSize: '14px', color: '#a6adc8' }}>좌측 프로젝트 목록에서 번역할 챕터를 선택하면 마크다운 에디터가 열립니다.</p>
            </div>
          ) : isLoadingChapter ? (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', width: '100%', height: '100%', backgroundColor: '#1e1e2e', color: '#6c7086' }}>
              <div style={{ fontSize: '4rem', marginBottom: '20px' }}>⏳</div>
              <h2 style={{ color: '#cdd6f4', marginBottom: '10px', fontWeight: 'bold' }}>챕터 데이터를 불러오는 중입니다...</h2>
              <p style={{ fontSize: '14px', color: '#a6adc8' }}>원본, 번역본 및 AI 메타데이터를 동기화하고 있습니다.</p>
            </div>
          ) : (
            <>
              <Pane style={{ width: `${leftPaneWidth}%` }}>
                <PaneHeader>Original (English)</PaneHeader>
                <div data-color-mode="dark" style={{ flexGrow: 1, padding: '20px', overflow: 'auto', backgroundColor: '#11111b' }}>
                  <MDEditor.Markdown source={originalText || '원본 텍스트가 없습니다.'} style={{ backgroundColor: 'transparent' }} />
                </div>
              </Pane>
              
              <Resizer onMouseDown={startResizeEditor} />
              
              <Pane style={{ width: `${100 - leftPaneWidth}%` }}>
                <PaneHeader>Translation (Editable Markdown)</PaneHeader>
                <div data-color-mode="dark" style={{ flexGrow: 1, overflow: 'auto', display: 'flex', flexDirection: 'column' }}>
                  <MDEditor value={translatedText} onChange={setTranslatedText} height="100%" visibleDragbar={false} style={{ flexGrow: 1, borderRadius: 0, border: 'none' }} />
                </div>
              </Pane>
            </>
          )}
        </EditorContainer>
      </MainWorkspace>

      <Resizer onMouseDown={startResizeTools} />

      <ToolsSidebar style={{ width: toolsWidth, display: 'flex', flexDirection: 'column' }}>
        <TabBar>
          <TabButton active={activeRightTab === 'chat'} onClick={() => setActiveRightTab('chat')}>
            <span style={{ fontSize: '1.2rem' }}>💬</span>
            <span>챗봇</span>
          </TabButton>
          <TabButton active={activeRightTab === 'glossary'} onClick={() => setActiveRightTab('glossary')}>
            <span style={{ fontSize: '1.2rem' }}>📚</span>
            <span>용어집</span>
          </TabButton>
          <TabButton active={activeRightTab === 'scripture'} onClick={() => setActiveRightTab('scripture')}>
            <span style={{ fontSize: '1.2rem' }}>✝️</span>
            <span>성구 도우미</span>
          </TabButton>
          <TabButton active={activeRightTab === 'review'} onClick={() => setActiveRightTab('review')}>
            <span style={{ fontSize: '1.2rem' }}>🚩</span>
            <span>검수 플래그</span>
          </TabButton>
          <TabButton active={activeRightTab === 'terms'} onClick={() => setActiveRightTab('terms')}>
            <span style={{ fontSize: '1.2rem' }}>📝</span>
            <span>용어 노트</span>
          </TabButton>
          <TabButton active={activeRightTab === 'prompts'} onClick={() => setActiveRightTab('prompts')}>
            <span style={{ fontSize: '1.2rem' }}>⚙️</span>
            <span>설정</span>
          </TabButton>
        </TabBar>

        <div style={{ flexGrow: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column' }}>
          {activeRightTab === 'chat' && (
            <ToolSection style={{ flexGrow: 1, display: 'flex', flexDirection: 'column', padding: '0', overflow: 'hidden' }}>
              <div style={{ padding: '15px 20px', borderBottom: '1px solid #313244', flexShrink: 0, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <p style={{ fontSize: '12px', color: '#a6adc8', margin: 0 }}>챗봇에게 번역 수정을 지시하거나 질문해보세요.</p>
                <Button onClick={() => setChatMessages([])} style={{ padding: '4px 8px', fontSize: '10px' }} title="대화 기록을 지우면 토큰을 아낄 수 있습니다.">🧹 기록 초기화</Button>
              </div>
              <div style={{ flexGrow: 1, overflowY: 'auto', padding: '20px', display: 'flex', flexDirection: 'column', gap: '15px' }}>
                {chatMessages.length === 0 && (
                  <div style={{ textAlign: 'center', color: '#6c7086', fontSize: '13px', marginTop: '20px' }}>
                    "이 문장을 더 자연스럽게 바꿔줘"와 같이 대화를 시작해보세요.
                  </div>
                )}
                {chatMessages.map((msg, idx) => (
                  <div key={idx} style={{ 
                    alignSelf: msg.role === 'user' ? 'flex-end' : 'flex-start',
                    backgroundColor: msg.role === 'user' ? '#cba6f7' : '#313244',
                    color: msg.role === 'user' ? '#11111b' : '#cdd6f4',
                    padding: '10px 14px',
                    borderRadius: '8px',
                    maxWidth: '85%',
                    fontSize: '13px',
                    lineHeight: '1.4',
                    whiteSpace: 'pre-wrap',
                    wordBreak: 'break-word'
                  }}>
                    {msg.content}
                  </div>
                ))}
                {isChatting && (
                  <div style={{ alignSelf: 'flex-start', backgroundColor: '#313244', padding: '10px 14px', borderRadius: '8px', fontSize: '13px', color: '#a6adc8' }}>
                    입력 중...
                  </div>
                )}
              </div>
              <form onSubmit={handleSendMessage} style={{ padding: '15px', borderTop: '1px solid #313244', display: 'flex', gap: '8px', backgroundColor: '#181825', flexShrink: 0, alignItems: 'flex-end' }}>
                <textarea 
                  value={chatInput} 
                  onChange={e => setChatInput(e.target.value)} 
                  onKeyDown={handleChatKeyDown}
                  placeholder="번역 수정을 지시하세요... (Shift+Enter로 줄바꿈)" 
                  disabled={isChatting || !activeChapter}
                  style={{ 
                    flexGrow: 1, padding: '10px 12px', fontSize: '13px', color: '#cdd6f4',
                    backgroundColor: '#11111b', border: '1px solid #313244', borderRadius: '6px',
                    resize: 'none', minHeight: '42px', maxHeight: '120px', outline: 'none',
                    lineHeight: '1.4', fontFamily: 'inherit'
                  }}
                />
                <Button type="submit" $primary disabled={isChatting || !chatInput.trim() || !activeChapter} style={{ height: '42px', padding: '0 15px' }}>
                  {isChatting ? '⏳' : '전송'}
                </Button>
              </form>
            </ToolSection>
          )}

          {activeRightTab === 'glossary' && (
            <ToolSection style={{ flexGrow: 1, display: 'flex', flexDirection: 'column' }}>
              <p style={{ fontSize: '12px', color: '#a6adc8', marginBottom: '15px' }}>AI 번역 시 최우선 규칙으로 적용됩니다.</p>
              <div style={{ display: 'flex', gap: '5px', marginBottom: '15px' }}>
                <Input placeholder="English" value={newEn} onChange={(e) => setNewEn(e.target.value)} />
                <Input placeholder="Korean" value={newKo} onChange={(e) => setNewKo(e.target.value)} />
                <Button onClick={handleAddGlossary}>추가</Button>
              </div>
              
              <div style={{ overflowY: 'auto', flexGrow: 1 }}>
                {glossary.map(item => (
                  <GlossaryItem key={item.id}>
                    <div>
                      <span style={{ color: '#f38ba8', fontWeight: 'bold' }}>{item.en}</span>
                      <span style={{ margin: '0 8px' }}>➡️</span>
                      <span style={{ color: '#a6e3a1' }}>{item.ko}</span>
                    </div>
                    <DeleteBtn onClick={() => handleDeleteGlossary(item.id)}>삭제</DeleteBtn>
                  </GlossaryItem>
                ))}
              </div>
            </ToolSection>
          )}

          {activeRightTab === 'scripture' && (
            <ToolSection style={{ flexGrow: 1, display: 'flex', flexDirection: 'column' }}>
              {extractedScriptures.length > 0 && (
                <div style={{ marginBottom: '10px' }}>
                  <div style={{ fontSize: '12px', color: '#a6adc8', marginBottom: '5px' }}>📖 본문 추출 성구:</div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '5px' }}>
                    {extractedScriptures.map((s, idx) => (
                      <Button key={idx} onClick={() => handleLookupScripture(s)} style={{ padding: '3px 8px', fontSize: '12px', backgroundColor: '#313244', color: '#a6e3a1', border: '1px solid #45475a' }}>
                        {s}
                      </Button>
                    ))}
                  </div>
                </div>
              )}
              <p style={{ fontSize: '12px', color: '#a6adc8', marginBottom: '10px' }}>말씀(약어) 직접 입력 및 검색</p>
              <form onSubmit={handleLookupScripture} style={{ display: 'flex', gap: '5px', marginBottom: '10px', flexShrink: 0 }}>
                <Input placeholder="예: 롬 8:28" value={scriptureQuery} onChange={(e) => setScriptureQuery(e.target.value)} />
                <Button type="submit">검색</Button>
              </form>
              <div style={{ flexGrow: 1, padding: '15px', backgroundColor: '#11111b', borderRadius: '6px', fontSize: '14px', lineHeight: '1.5', overflowY: 'auto' }}>
                {scriptureResult?.error ? (
                  <span style={{ color: '#f38ba8' }}>{scriptureResult.error}</span>
                ) : scriptureResult ? (
                  <>
                    <div style={{ color: '#cba6f7', fontWeight: 'bold', marginBottom: '8px' }}>{scriptureResult.heading}</div>
                    {scriptureResult.lines.map((line, idx) => (
                      <div key={idx} style={{ marginBottom: '4px' }}>
                        <sup style={{ color: '#a6adc8', marginRight: '4px' }}>{line[0]}</sup>
                        {line[1]}
                      </div>
                    ))}
                  </>
                ) : (
                  <span style={{ color: '#6c7086' }}>성구를 검색해 보세요.</span>
                )}
              </div>
            </ToolSection>
          )}

          {activeRightTab === 'review' && (
            <ToolSection style={{ flexGrow: 1, overflowY: 'auto' }}>
              <p style={{ fontSize: '12px', color: '#a6adc8', marginBottom: '15px' }}>AI가 번역 중 남긴 코멘트 및 주의사항입니다.</p>
              {aiMetadata?.review_flags && aiMetadata.review_flags.length > 0 ? (
                aiMetadata.review_flags.map((flag, idx) => (
                  <div key={idx} style={{ marginBottom: '15px', padding: '10px', backgroundColor: '#181825', borderRadius: '4px', borderLeft: '3px solid #f38ba8' }}>
                    <div style={{ fontSize: '12px', color: '#f38ba8', fontWeight: 'bold', marginBottom: '5px' }}>[{flag.type}]</div>
                    <div style={{ fontSize: '13px', color: '#cdd6f4', marginBottom: '5px', backgroundColor: '#11111b', padding: '4px', borderRadius: '4px' }}>{flag.source_snippet}</div>
                    <div style={{ fontSize: '13px', color: '#a6adc8' }}>{flag.note}</div>
                  </div>
                ))
              ) : (
                <div style={{ color: '#6c7086', fontSize: '13px' }}>검수 플래그가 없습니다.</div>
              )}
            </ToolSection>
          )}

          {activeRightTab === 'terms' && (
            <ToolSection style={{ flexGrow: 1, overflowY: 'auto' }}>
              <p style={{ fontSize: '12px', color: '#a6adc8', marginBottom: '15px' }}>이번 챕터에서 AI가 결정한 주요 용어 번역 목록입니다. 텍스트를 클릭해 직접 수정한 뒤 추가할 수 있습니다.</p>
              {aiMetadata?.term_decisions && aiMetadata.term_decisions.length > 0 ? (
                aiMetadata.term_decisions.map((term, idx) => (
                  <TermDecisionItem 
                    key={idx} 
                    term={term} 
                    onAdd={(source, target) => {
                      handleAddGlossaryEntry(source, target).then(success => {
                        if (success) alert(`"${source}"이(가) 용어집에 추가되었습니다!`);
                      });
                    }} 
                  />
                ))
              ) : (
                <div style={{ color: '#6c7086', fontSize: '13px' }}>용어 결정 데이터가 없습니다.</div>
              )}
            </ToolSection>
          )}

          {activeRightTab === 'prompts' && (
            <ToolSection style={{ flexGrow: 1, display: 'flex', flexDirection: 'column', overflowY: 'auto' }}>
              <p style={{ fontSize: '12px', color: '#a6adc8', marginBottom: '15px' }}>
                AI 모델 파라미터 및 프롬프트를 설정합니다.
              </p>

              <div style={{ marginBottom: '20px', padding: '15px', backgroundColor: '#181825', borderRadius: '6px' }}>
                <div style={{ fontSize: '14px', fontWeight: 'bold', color: '#f38ba8', marginBottom: '10px' }}>🤖 Model Settings</div>
                
                <div style={{ marginBottom: '10px' }}>
                  <label style={{ display: 'block', fontSize: '12px', color: '#bac2de', marginBottom: '4px' }}>Base URL</label>
                  <Input value={openaiBaseUrl} onChange={e => setOpenaiBaseUrl(e.target.value)} style={{ width: '100%' }} />
                </div>
                
                <div style={{ marginBottom: '10px' }}>
                  <label style={{ display: 'block', fontSize: '12px', color: '#bac2de', marginBottom: '4px' }}>Translation Model</label>
                  <select 
                    value={translationModel} 
                    onChange={e => setTranslationModel(e.target.value)}
                    style={{ 
                      width: '100%', padding: '8px', borderRadius: '4px', border: '1px solid #313244', 
                      backgroundColor: '#11111b', color: '#cdd6f4', fontSize: '13px', outline: 'none'
                    }}
                  >
                    <optgroup label="GPT-5.5 Series">
                      <option value="gpt-5.5">gpt-5.5 (Flagship)</option>
                      <option value="gpt-5.5-instant">gpt-5.5-instant (Fast)</option>
                      <option value="gpt-5.5-turbo">gpt-5.5-turbo</option>
                    </optgroup>
                    <optgroup label="GPT-5.4 Series">
                      <option value="gpt-5.4">gpt-5.4</option>
                      <option value="gpt-5.4-turbo">gpt-5.4-turbo</option>
                      <option value="gpt-5.4-mini">gpt-5.4-mini</option>
                    </optgroup>
                    <optgroup label="Other OpenAI Models">
                      <option value="gpt-4o">gpt-4o</option>
                      <option value="gpt-4o-mini">gpt-4o-mini</option>
                      <option value="o1">o1 (Reasoning)</option>
                      <option value="o3-mini">o3-mini</option>
                      <option value="gpt-realtime-2">gpt-realtime-2</option>
                    </optgroup>
                  </select>
                </div>
                
                <div style={{ marginBottom: '10px' }}>
                  <label style={{ display: 'block', fontSize: '12px', color: '#bac2de', marginBottom: '4px' }}>Temperature: {translationTemperature}</label>
                  <input 
                    type="range" min="0" max="2" step="0.1" 
                    value={translationTemperature} 
                    onChange={e => setTranslationTemperature(e.target.value)}
                    style={{ width: '100%' }}
                  />
                </div>
              </div>

              <div style={{ marginBottom: '20px', padding: '15px', backgroundColor: '#181825', borderRadius: '6px' }}>
                <div style={{ fontSize: '14px', fontWeight: 'bold', color: '#f9e2af', marginBottom: '10px' }}>⚙️ Engine Settings</div>
                
                <div style={{ display: 'flex', gap: '10px' }}>
                  <div style={{ flex: 1 }}>
                    <label style={{ display: 'block', fontSize: '12px', color: '#bac2de', marginBottom: '4px' }}>Max Chunk (Chars)</label>
                    <Input type="number" value={maxChunkChars} onChange={e => setMaxChunkChars(e.target.value)} style={{ width: '100%' }} />
                  </div>
                  <div style={{ flex: 1 }}>
                    <label style={{ display: 'block', fontSize: '12px', color: '#bac2de', marginBottom: '4px' }}>Timeout (Sec)</label>
                    <Input type="number" value={requestTimeoutSec} onChange={e => setRequestTimeoutSec(e.target.value)} style={{ width: '100%' }} />
                  </div>
                </div>
              </div>

              <div style={{ marginBottom: '20px', padding: '15px', backgroundColor: '#181825', borderRadius: '6px' }}>
                <div style={{ fontSize: '14px', fontWeight: 'bold', color: '#89b4fa', marginBottom: '10px' }}>📝 Prompt Settings</div>
                <div style={{ marginBottom: '5px', fontSize: '12px', color: '#bac2de' }}>번역 AI 프롬프트</div>
                <textarea 
                  value={translationPrompt}
                  onChange={(e) => setTranslationPrompt(e.target.value)}
                  style={{
                    width: '100%', height: '100px', backgroundColor: '#11111b', color: '#cdd6f4',
                    border: '1px solid #313244', borderRadius: '4px', padding: '10px', fontSize: '12px',
                    marginBottom: '15px', resize: 'vertical', fontFamily: 'inherit', boxSizing: 'border-box'
                  }}
                />

                <div style={{ marginBottom: '5px', fontSize: '12px', color: '#bac2de' }}>챗봇 AI 프롬프트</div>
                <textarea 
                  value={chatPrompt}
                  onChange={(e) => setChatPrompt(e.target.value)}
                  style={{
                    width: '100%', height: '100px', backgroundColor: '#11111b', color: '#cdd6f4',
                    border: '1px solid #313244', borderRadius: '4px', padding: '10px', fontSize: '12px',
                    marginBottom: '15px', resize: 'vertical', fontFamily: 'inherit', boxSizing: 'border-box'
                  }}
                />
              </div>
              
              <Button $primary onClick={handleSaveSettings}>💾 설정 저장</Button>
            </ToolSection>
          )}
        </div>
      </ToolsSidebar>
    </Container>
  );
}

import React, { useState, useEffect } from 'react';
import styled from 'styled-components';
import MDEditor from '@uiw/react-md-editor';

// --- Styled Components & Theme ---
const Container = styled.div`
  display: flex;
  height: 100vh;
  width: 100%;
  background-color: #121221;
  color: #cdd6f4;
  font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
  overflow: hidden;

  /* MDEditor Overrides to match Mocha Dark Contrast theme perfectly */
  .w-md-editor {
    background-color: #11111b !important;
    border: 1px solid #313244 !important;
    color: #cdd6f4 !important;
    box-shadow: none !important;
  }
  .w-md-editor-toolbar {
    background-color: #181825 !important;
    border-bottom: 1px solid #313244 !important;
  }
  .w-md-editor-toolbar button {
    color: #a6adc8 !important;
    transition: all 0.2s;
  }
  .w-md-editor-toolbar button:hover {
    color: #cdd6f4 !important;
    background-color: #313244 !important;
  }
  .w-md-editor-content {
    background-color: #11111b !important;
  }
  .w-md-editor-text-pre, .w-md-editor-text-input {
    font-size: 13px !important;
    line-height: 1.65 !important;
    color: #cdd6f4 !important;
    font-family: 'Fira Code', 'Courier New', Courier, monospace !important;
  }
  .wmde-markdown {
    background-color: transparent !important;
    color: #cdd6f4 !important;
    line-height: 1.7 !important;
  }
  .w-md-editor-preview {
    border-left: 1px solid #313244 !important;
    box-shadow: none !important;
  }
`;

const Sidebar = styled.div`
  flex-shrink: 0;
  background-color: #181825;
  display: flex;
  flex-direction: column;
  border-right: 1px solid #313244;
  box-shadow: 4px 0 16px rgba(0, 0, 0, 0.2);
  z-index: 10;
  transition: width 0.1s ease;
`;

const SidebarHeader = styled.div`
  padding: 16px 24px;
  font-size: 1.15rem;
  font-weight: 700;
  color: #e2c7ff;
  border-bottom: 1px solid #313244;
  display: flex;
  justify-content: space-between;
  align-items: center;
  background: rgba(24, 24, 37, 0.4);
  backdrop-filter: blur(8px);
`;

const IconButton = styled.button`
  background: rgba(49, 50, 68, 0.5);
  border: 1px solid rgba(255, 255, 255, 0.05);
  color: #a6adc8;
  cursor: pointer;
  width: 32px;
  height: 32px;
  border-radius: 8px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 1.05rem;
  transition: all 0.25s cubic-bezier(0.4, 0, 0.2, 1);

  &:hover {
    color: #cdd6f4;
    background: #45475a;
    border-color: #cba6f7;
    transform: translateY(-1px);
    box-shadow: 0 4px 12px rgba(203, 166, 247, 0.15);
  }
  
  &:active {
    transform: translateY(0);
  }
`;

const Button = styled.button`
  background-color: ${(props) => {
    if (props.$danger) return '#f38ba8';
    return props.$primary ? '#cba6f7' : '#313244';
  }};
  color: ${(props) => (props.$primary || props.$danger ? '#11111b' : '#cdd6f4')};
  border: 1px solid ${(props) => {
    if (props.$danger) return 'transparent';
    return props.$primary ? 'transparent' : '#45475a';
  }};
  padding: 10px 16px;
  border-radius: 8px;
  cursor: pointer;
  font-weight: 600;
  font-size: 0.85rem;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  transition: all 0.25s cubic-bezier(0.4, 0, 0.2, 1);

  &:hover:not(:disabled) {
    background-color: ${(props) => {
      if (props.$danger) return '#eba0ac';
      return props.$primary ? '#b4befe' : '#45475a';
    }};
    box-shadow: ${(props) => {
      if (props.$danger) return '0 0 16px rgba(243, 139, 168, 0.35)';
      return props.$primary ? '0 0 16px rgba(203, 166, 247, 0.35)' : '0 4px 12px rgba(0, 0, 0, 0.2)';
    }};
    border-color: ${(props) => (props.$primary || props.$danger ? 'transparent' : '#cba6f7')};
    transform: translateY(-2px);
  }
  
  &:active:not(:disabled) {
    transform: translateY(0);
  }
  
  &:disabled {
    opacity: 0.4;
    cursor: not-allowed;
    box-shadow: none;
    transform: none;
  }
`;

const ChapterList = styled.ul`
  list-style: none;
  padding: 12px 8px;
  margin: 0;
  overflow-y: auto;
  flex-grow: 1;

  &::-webkit-scrollbar {
    width: 6px;
  }
  &::-webkit-scrollbar-track {
    background: transparent;
  }
  &::-webkit-scrollbar-thumb {
    background: #313244;
    border-radius: 3px;
  }
  &::-webkit-scrollbar-thumb:hover {
    background: #45475a;
  }
`;

const ChapterItem = styled.li`
  padding: 12px 16px;
  margin-bottom: 4px;
  border-radius: 8px;
  cursor: pointer;
  display: flex;
  justify-content: space-between;
  align-items: center;
  background-color: ${(props) => (props.$active ? '#313244' : 'transparent')};
  border-left: 4px solid ${(props) => (props.$active ? '#cba6f7' : 'transparent')};
  color: ${(props) => (props.$active ? '#cba6f7' : '#a6adc8')};
  font-weight: ${(props) => (props.$active ? '600' : '400')};
  transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1);
  
  &:hover {
    background-color: ${(props) => (props.$active ? '#313244' : '#1e1e2e')};
    color: #cdd6f4;
    transform: ${(props) => (props.$active ? 'none' : 'translateX(2px)')};
  }
`;

const StatusBadge = styled.span`
  font-size: 0.7rem;
  padding: 3px 8px;
  border-radius: 12px;
  font-weight: 700;
  letter-spacing: 0.02em;
  background-color: ${(props) => {
    if (props.$status === 'done') return '#a6e3a1';
    if (props.$status === 'draft') return '#f9e2af';
    return '#f38ba8';
  }};
  color: #11111b;
  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.15);
`;

const MainWorkspace = styled.div`
  flex-grow: 1;
  display: flex;
  flex-direction: column;
  min-width: 0;
  background-color: #121221;
`;

const Topbar = styled.div`
  height: 64px;
  background: rgba(24, 24, 37, 0.85);
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
  border-bottom: 1px solid #313244;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 24px;
  gap: 16px;
  z-index: 10;
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.15);
`;

const EditorContainer = styled.div`
  display: flex;
  flex-grow: 1;
  overflow: hidden;
  background-color: #11111b;
`;

const Pane = styled.div`
  display: flex;
  flex-direction: column;
  height: 100%;
  overflow: hidden;
`;

const PaneHeader = styled.div`
  padding: 14px 24px;
  background-color: #181825;
  border-bottom: 1px solid #313244;
  font-weight: 600;
  font-size: 0.85rem;
  color: #a6adc8;
  letter-spacing: 0.05em;
  text-transform: uppercase;
  display: flex;
  align-items: center;
  justify-content: space-between;
`;

const ToolsSidebar = styled.div`
  flex-shrink: 0;
  background-color: #181825;
  display: flex;
  flex-direction: column;
  border-left: 1px solid #313244;
  box-shadow: -4px 0 16px rgba(0, 0, 0, 0.2);
  z-index: 10;
  transition: width 0.1s ease;
`;

const ToolSection = styled.div`
  padding: 24px;
  border-bottom: 1px solid #313244;
  flex-shrink: 0;
`;

const Input = styled.input`
  width: 100%;
  background-color: #11111b;
  border: 1px solid #313244;
  color: #cdd6f4;
  padding: 10px 14px;
  border-radius: 8px;
  font-size: 0.85rem;
  outline: none;
  transition: all 0.2s ease;
  box-sizing: border-box;
  
  &:focus {
    border-color: #cba6f7;
    box-shadow: 0 0 8px rgba(203, 166, 247, 0.2);
    background-color: #1e1e2e;
  }
`;

const TabBar = styled.div`
  display: flex;
  background-color: #11111b;
  border-bottom: 1px solid #313244;
  padding: 6px;
  gap: 4px;
  flex-shrink: 0;
  width: 100%;
  box-sizing: border-box;
`;

const TabButton = styled.button`
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 6px;
  background: ${(props) => (props.active ? '#313244' : 'transparent')};
  border: none;
  padding: 10px 4px;
  border-radius: 8px;
  color: ${(props) => (props.active ? '#cba6f7' : '#6c7086')};
  cursor: pointer;
  font-weight: ${(props) => (props.active ? '700' : '500')};
  font-size: 0.72rem;
  white-space: nowrap;
  transition: all 0.25s cubic-bezier(0.4, 0, 0.2, 1);
  
  &:hover { 
    color: #cdd6f4; 
    background-color: ${(props) => (props.active ? '#313244' : 'rgba(255, 255, 255, 0.03)')};
  }
`;

const GlossaryItem = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px 14px;
  margin-bottom: 6px;
  border-radius: 8px;
  background-color: #11111b;
  border: 1px solid #313244;
  font-size: 0.88rem;
  transition: border-color 0.2s;

  &:hover {
    border-color: #45475a;
  }
`;

const DeleteBtn = styled.button`
  background: none;
  border: none;
  color: #f38ba8;
  cursor: pointer;
  font-size: 0.8rem;
  font-weight: 600;
  padding: 4px 8px;
  border-radius: 4px;
  transition: all 0.2s;

  &:hover { 
    background-color: rgba(243, 139, 168, 0.15);
    text-decoration: none; 
  }
`;

const Resizer = styled.div`
  width: 5px;
  cursor: col-resize;
  background-color: #313244;
  flex-shrink: 0;
  z-index: 5;
  position: relative;
  transition: background-color 0.25s, width 0.25s;

  &::after {
    content: '';
    position: absolute;
    top: 50%;
    left: 50%;
    transform: translate(-50%, -50%);
    width: 1px;
    height: 30px;
    background-color: rgba(255, 255, 255, 0.15);
    transition: background-color 0.25s;
  }

  &:hover, &:active {
    background-color: #cba6f7;
    box-shadow: 0 0 10px rgba(203, 166, 247, 0.5);
    &::after {
      background-color: #11111b;
    }
  }
`;

// --- UI Sub-Components ---
const DecisionCard = styled.div`
  margin-bottom: 16px;
  padding: 16px;
  background-color: #11111b;
  border-radius: 10px;
  border: 1px solid #313244;
  border-left: 4px solid #89b4fa;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
  transition: all 0.2s ease;
  
  &:hover {
    border-color: #45475a;
    box-shadow: 0 6px 16px rgba(0, 0, 0, 0.2);
  }
`;

const DecisionRow = styled.div`
  display: flex;
  align-items: flex-start;
  gap: 10px;
  margin-bottom: 10px;
`;

const DecisionLabel = styled.span`
  color: #6c7086;
  font-size: 11px;
  font-weight: 700;
  text-transform: uppercase;
  min-width: 35px;
  margin-top: 8px;
`;

const DecisionTextarea = styled.textarea`
  flex-grow: 1;
  padding: 8px 10px;
  font-size: 12px;
  color: ${props => props.$type === 'source' ? '#f38ba8' : '#a6e3a1'};
  background-color: #181825;
  border: 1px solid #313244;
  border-radius: 6px;
  resize: vertical;
  min-height: 36px;
  font-family: inherit;
  outline: none;
  line-height: 1.4;
  transition: border-color 0.2s;
  
  &:focus {
    border-color: #cba6f7;
  }
`;

const DecisionReason = styled.div`
  font-size: 12px;
  color: #a6adc8;
  margin-top: 10px;
  line-height: 1.45;
  padding: 10px 12px;
  background-color: #181825;
  border-radius: 6px;
  border: 1px solid rgba(255, 255, 255, 0.02);
`;

const ChatContainer = styled.div`
  flex-grow: 1;
  display: flex;
  flex-direction: column;
  height: 100%;
  overflow: hidden;
  background-color: #11111b;
`;

const ChatHeader = styled.div`
  padding: 16px 20px;
  border-bottom: 1px solid #313244;
  flex-shrink: 0;
  display: flex;
  justify-content: space-between;
  align-items: center;
  background-color: #181825;
`;

const ChatMessageList = styled.div`
  flex-grow: 1;
  overflow-y: auto;
  padding: 20px;
  display: flex;
  flex-direction: column;
  gap: 16px;

  &::-webkit-scrollbar {
    width: 6px;
  }
  &::-webkit-scrollbar-track {
    background: transparent;
  }
  &::-webkit-scrollbar-thumb {
    background: #313244;
    border-radius: 3px;
  }
`;

const ChatBubble = styled.div`
  align-self: ${props => props.$user ? 'flex-end' : 'flex-start'};
  background-color: ${props => props.$user ? '#cba6f7' : '#181825'};
  color: ${props => props.$user ? '#11111b' : '#cdd6f4'};
  border-left: ${props => props.$user ? 'none' : '4px solid #a8c8ff'};
  padding: 12px 16px;
  border-radius: ${props => props.$user ? '12px 12px 0 12px' : '0 12px 12px 12px'};
  max-width: 85%;
  font-size: 0.85rem;
  line-height: 1.5;
  white-space: pre-wrap;
  word-break: break-word;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
  transition: all 0.2s ease;
  
  &:hover {
    box-shadow: 0 6px 16px rgba(0, 0, 0, 0.15);
  }
`;

const ChatInputForm = styled.form`
  padding: 16px 20px;
  border-top: 1px solid #313244;
  display: flex;
  gap: 10px;
  background-color: #181825;
  flex-shrink: 0;
  align-items: flex-end;
`;

const ChatTextarea = styled.textarea`
  flex-grow: 1;
  padding: 12px 16px;
  font-size: 0.85rem;
  color: #cdd6f4;
  background-color: #11111b;
  border: 1px solid #313244;
  border-radius: 8px;
  resize: none;
  min-height: 40px;
  max-height: 120px;
  outline: none;
  line-height: 1.45;
  font-family: inherit;
  transition: all 0.2s ease;
  box-sizing: border-box;
  
  &:focus {
    border-color: #cba6f7;
    box-shadow: 0 0 8px rgba(203, 166, 247, 0.2);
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
    <DecisionCard>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '8px' }}>
        <DecisionRow>
          <DecisionLabel>원문</DecisionLabel>
          <DecisionTextarea 
            $type="source"
            value={source} 
            onChange={e => setSource(e.target.value)} 
          />
        </DecisionRow>
        <DecisionRow>
          <DecisionLabel>번역</DecisionLabel>
          <DecisionTextarea 
            $type="target"
            value={target} 
            onChange={e => setTarget(e.target.value)} 
          />
        </DecisionRow>
      </div>
      <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '5px' }}>
        <Button 
          onClick={() => onAdd(source, target)} 
          style={{ padding: '6px 12px', fontSize: '11px', backgroundColor: '#313244', whiteSpace: 'nowrap' }}
        >
          ➕ 수정한 용어 추가
        </Button>
      </div>
      <DecisionReason>
        {term.reason}
      </DecisionReason>
    </DecisionCard>
  );
};

const ScriptureBanner = styled.div`
  background: linear-gradient(135deg, rgba(203, 166, 247, 0.08) 0%, rgba(137, 180, 250, 0.08) 100%);
  border: 1px solid rgba(203, 166, 247, 0.2);
  border-radius: 12px;
  padding: 16px 20px;
  margin-bottom: 20px;
  display: flex;
  flex-direction: column;
  gap: 12px;
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.15);
  animation: fadeIn 0.4s ease-out;

  @keyframes fadeIn {
    from { opacity: 0; transform: translateY(-10px); }
    to { opacity: 1; transform: translateY(0); }
  }
`;

const BannerHeader = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
`;

const BannerTitle = styled.div`
  font-size: 0.85rem;
  font-weight: 700;
  color: #cba6f7;
  display: flex;
  align-items: center;
  gap: 8px;
  letter-spacing: 0.03em;
`;

const ScriptureBadgeContainer = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
`;

const ScriptureBadge = styled.button`
  background: linear-gradient(135deg, #313244 0%, #1e1e2e 100%);
  color: #a6e3a1;
  border: 1px solid rgba(166, 227, 161, 0.25);
  padding: 6px 14px;
  border-radius: 20px;
  font-size: 0.8rem;
  font-weight: 600;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  transition: all 0.25s cubic-bezier(0.4, 0, 0.2, 1);
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.2);

  &:hover {
    transform: translateY(-2px) scale(1.03);
    border-color: #a6e3a1;
    color: #11111b;
    background: linear-gradient(135deg, #a6e3a1 0%, #89b4fa 100%);
    box-shadow: 0 6px 20px rgba(166, 227, 161, 0.35);
  }

  &:active {
    transform: translateY(0) scale(1);
  }
`;

const FloatingToast = styled.div`
  position: fixed;
  bottom: 24px;
  left: 24px;
  background: linear-gradient(135deg, #1e1e2e 0%, #11111b 100%);
  border: 1px solid #cba6f7;
  border-left: 5px solid #cba6f7;
  border-radius: 12px;
  padding: 16px 20px;
  color: #cdd6f4;
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.5), 0 0 20px rgba(203, 166, 247, 0.15);
  z-index: 9999;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  max-width: 380px;
  animation: slideIn 0.35s cubic-bezier(0.34, 1.56, 0.64, 1);

  @keyframes slideIn {
    from { transform: translateX(-100%) translateY(20px); opacity: 0; }
    to { transform: translateX(0) translateY(0); opacity: 1; }
  }
`;

const ToastButton = styled.button`
  background: #cba6f7;
  color: #11111b;
  border: none;
  padding: 6px 12px;
  border-radius: 6px;
  font-size: 0.75rem;
  font-weight: 700;
  cursor: pointer;
  transition: all 0.2s;

  &:hover {
    background: #b4befe;
    box-shadow: 0 0 12px rgba(203, 166, 247, 0.4);
  }
`;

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
  const [showScriptureToast, setShowScriptureToast] = useState(false);
  const [toastMessage, setToastMessage] = useState('');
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
        if (data) {
          setTranslationPrompt(data.translation_prompt || '');
          setChatPrompt(data.chat_prompt || '');
          setOpenaiBaseUrl(data.openai_base_url || '');
          setTranslationModel(data.translation_model || 'gpt-4o');
          setTranslationTemperature(data.translation_temperature ?? 0.2);
          setMaxChunkChars(data.max_chunk_chars ?? 6000);
          setRequestTimeoutSec(data.request_timeout_sec ?? 180);
          setOverwriteDefault(data.overwrite_default ?? false);
        }
      }
    } catch (e) {
      console.warn("API not connected.");
    }
  };

  const fetchChapters = async () => {
    try {
      const res = await fetch('/api/chapters');
      if (res.ok) {
        const data = await res.json();
        setChapters(Array.isArray(data) ? data : []);
      }
    } catch (e) {
      console.warn("API not connected.");
    }
  };

  const fetchGlossary = async () => {
    try {
      const res = await fetch('/api/glossary');
      if (res.ok) {
        const data = await res.json();
        setGlossary(Array.isArray(data) ? data : []);
      }
    } catch (e) {
      console.warn("API not connected.");
    }
  };

  const handleImport = async () => {
    try {
      const res = await fetch('/api/projects/import_dialog', { method: 'POST' });
      if (res.ok) {
        const data = await res.json();
        if (data && data.success) {
          alert(data.message);
          fetchChapters();
        } else {
          alert(data?.message || "Import 실패!");
        }
      } else {
        alert("Import API 응답 실패!");
      }
    } catch (e) { alert("Import 실패!"); }
  };

  const handleExport = async () => {
    try {
      const res = await fetch('/api/projects/export_dialog', { method: 'POST' });
      if (res.ok) {
        const data = await res.json();
        if (data && data.success) {
          alert(data.message);
        } else {
          alert(data?.message || "Export 실패!");
        }
      } else {
        alert("Export API 응답 실패!");
      }
    } catch (e) { alert("Export 실패!"); }
  };

  const handleSelectChapter = async (chap) => {
    if (!chap) return;
    setActiveChapter(chap);
    setIsLoadingChapter(true);
    try {
      const res = await fetch('/api/chapters/' + chap.id);
      if (res.ok) {
        const data = await res.json();
        if (data) {
          setOriginalText(data.original || '');
          setTranslatedText(data.translated || '');
          const scrips = Array.isArray(data.scriptures) ? data.scriptures : [];
          setExtractedScriptures(scrips);
          setAiMetadata(data.ai_metadata || null);
          
          if (scrips.length > 0) {
            setToastMessage(`이 챕터에서 ${scrips.length}개의 관련 성구를 감지했습니다!`);
            setShowScriptureToast(true);
            setTimeout(() => {
              setShowScriptureToast(false);
            }, 6000);
          } else {
            setShowScriptureToast(false);
          }
        }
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
        if (data && data.translatedText) {
          setTranslatedText(data.translatedText);
          setChapters(chapters.map(c => c.id === activeChapter.id ? { ...c, status: 'draft' } : c));
        } else {
          alert("번역 결과가 올바르지 않습니다.");
        }
      } else {
        alert("번역 서버 에러가 발생했습니다.");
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
        const data = await res.json();
        if (data && data.success) {
          alert('저장되었습니다.');
          setChapters(chapters.map(c => c.id === activeChapter.id ? { ...c, status: 'done' } : c));
        } else {
          alert(data?.message || '저장에 실패했습니다.');
        }
      } else {
        alert('저장 서버 에러가 발생했습니다.');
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
        if (data && data.success) {
          alert(data.message);
        } else {
          alert(data?.message || '성구집 생성에 실패했습니다.');
        }
      } else {
        alert('성구집 생성 서버 에러가 발생했습니다.');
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
        const data = await res.json();
        if (data && data.success) {
          setChapters(chapters.map(c => c.id === activeChapter.id ? { ...c, status: newStatus } : c));
          setActiveChapter({ ...activeChapter, status: newStatus });
        } else {
          alert('상태 변경 실패');
        }
      } else {
        alert('상태 변경 서버 에러');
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
        const data = await res.json();
        if (data && data.success) {
          alert('설정이 성공적으로 저장되었습니다.');
        } else {
          alert('설정 저장 실패');
        }
      } else {
        alert('설정 저장 서버 에러');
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
        if (newItem && newItem.id) {
          setGlossary(prevGlossary => {
            if (prevGlossary.some(g => g.id === newItem.id || g.en === newItem.en)) {
              return prevGlossary;
            }
            return [...prevGlossary, newItem];
          });
          if (clearInputs) {
            setNewEn(''); setNewKo('');
          }
          return true;
        }
      }
    } catch (e) { console.error("Error adding glossary:", e); return false; }
    return false;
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

  const handleScriptureQuickClick = (s) => {
    setActiveRightTab('scripture');
    handleLookupScripture(s);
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
        const data = await res.json();
        setScriptureResult(data);
      } else {
        const errorData = await res.json();
        setScriptureResult({ error: errorData?.error || "해당 성구를 찾을 수 없습니다." });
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
        if (data) {
          const reply = data.reply_message || "응답이 없습니다.";
          setChatMessages([...newHistory, { role: 'assistant', content: reply }]);
          
          if (data.replacements && Array.isArray(data.replacements)) {
            let currentText = translatedText;
            data.replacements.forEach(rep => {
              if (rep && rep.target_text && rep.replacement_text) {
                currentText = currentText.replace(rep.target_text, rep.replacement_text);
              }
            });
            setTranslatedText(currentText);
          }
          
          if (data.new_glossary_terms && Array.isArray(data.new_glossary_terms)) {
            data.new_glossary_terms.forEach(term => {
              if (term && term.en && term.ko) {
                handleAddGlossaryEntry(term.en, term.ko, false);
              }
            });
          }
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
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ fontSize: '1.2rem' }}>📖</span>
            <span style={{ fontWeight: 'bold' }}>BHS4 Studio</span>
          </div>
          <div>
            <IconButton onClick={handleImport} title="가져오기(Import)">📂</IconButton>
            <IconButton onClick={handleExport} title="내보내기(Export)" style={{ marginLeft: '6px' }}>💾</IconButton>
          </div>
        </SidebarHeader>
        <ChapterList>
          {chapters.map(chap => (
            <ChapterItem key={chap.id} $active={activeChapter?.id === chap.id} onClick={() => handleSelectChapter(chap)}>
              <span>{chap.title}</span>
              <StatusBadge $status={chap.status}>
                {chap.status === 'done' ? '완료' : chap.status === 'draft' ? '초안' : '미번역'}
              </StatusBadge>
            </ChapterItem>
          ))}
          {chapters.length === 0 && (
            <div style={{ padding: '24px', color: '#6c7086', textAlign: 'center', fontSize: '0.85rem' }}>
              상단의 📂 버튼을 눌러 프로젝트를 가져오세요.
            </div>
          )}
        </ChapterList>
      </Sidebar>

      <Resizer onMouseDown={startResizeSidebar} />

      <MainWorkspace>
        <Topbar>
          <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
            {/* AI 번역 그룹 */}
            <div style={{ display: 'flex', gap: '10px', alignItems: 'center', borderRight: '1px solid #313244', paddingRight: '15px' }}>
              <span style={{ fontSize: '11px', color: '#6c7086', fontWeight: 'bold', textTransform: 'uppercase', letterSpacing: '0.05em' }}>AI 번역</span>
              <Button $primary onClick={handleTranslate} disabled={isTranslating || !activeChapter}>
                {isTranslating ? '⏳ 번역 중...' : '🤖 AI 초벌 번역'}
              </Button>
            </div>

            {/* 파일 관리 그룹 */}
            <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
              <span style={{ fontSize: '11px', color: '#6c7086', fontWeight: 'bold', textTransform: 'uppercase', letterSpacing: '0.05em' }}>파일</span>
              <Button onClick={handleSave} disabled={!activeChapter}>💾 번역본 저장</Button>
              <Button onClick={handleBuildScripture} disabled={!activeChapter}>📖 성구집 파일 생성</Button>
            </div>
          </div>

          {/* 상태 관리 그룹 */}
          {activeChapter && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <span style={{ fontSize: '12px', color: '#a6adc8', fontWeight: 'bold' }}>현재 상태:</span>
              <select 
                value={activeChapter.status} 
                onChange={(e) => handleStatusChange(e.target.value)}
                style={{ 
                  padding: '8px 12px', 
                  borderRadius: '8px', 
                  backgroundColor: '#181825', 
                  color: '#cdd6f4', 
                  border: '1px solid #313244', 
                  outline: 'none',
                  cursor: 'pointer',
                  fontWeight: '600',
                  fontSize: '0.85rem',
                  transition: 'all 0.2s'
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
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', width: '100%', height: '100%', backgroundColor: '#11111b', color: '#6c7086' }}>
              <div style={{ fontSize: '4.5rem', marginBottom: '24px', opacity: 0.7, filter: 'drop-shadow(0 0 20px rgba(203,166,247,0.25))' }}>🚀</div>
              <h2 style={{ color: '#cdd6f4', marginBottom: '10px', fontWeight: 'bold', fontSize: '1.4rem' }}>번역 스튜디오에 오신 것을 환영합니다</h2>
              <p style={{ fontSize: '13px', color: '#a6adc8', maxWidth: '400px', textAlign: 'center', lineHeight: '1.5' }}>
                좌측 프로젝트 목록에서 번역할 챕터를 선택하면 실시간 마크다운 에디터와 다양한 AI 보조 도구들이 로드됩니다.
              </p>
            </div>
          ) : isLoadingChapter ? (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', width: '100%', height: '100%', backgroundColor: '#11111b', color: '#6c7086' }}>
              <div style={{ fontSize: '3.5rem', marginBottom: '24px', animation: 'spin 2s linear infinite' }}>⏳</div>
              <h2 style={{ color: '#cdd6f4', marginBottom: '10px', fontWeight: 'bold', fontSize: '1.25rem' }}>챕터 데이터를 불러오는 중입니다...</h2>
              <p style={{ fontSize: '13px', color: '#a6adc8' }}>원문 및 AI 분석 리소스를 동기화하고 있습니다.</p>
            </div>
          ) : (
            <>
              <Pane style={{ width: `${leftPaneWidth}%` }}>
                <PaneHeader>Original (English)</PaneHeader>
                <div data-color-mode="dark" style={{ flexGrow: 1, padding: '24px', overflow: 'auto', backgroundColor: '#11111b' }}>
                  {extractedScriptures.length > 0 && (
                    <ScriptureBanner>
                      <BannerHeader>
                        <BannerTitle>
                          <span>📖</span> 본문 관련 성구 ({extractedScriptures.length}개)
                        </BannerTitle>
                      </BannerHeader>
                      <ScriptureBadgeContainer>
                        {extractedScriptures.map((s, idx) => (
                          <ScriptureBadge key={idx} onClick={() => handleScriptureQuickClick(s)}>
                            <span>✝️</span> {s}
                          </ScriptureBadge>
                        ))}
                      </ScriptureBadgeContainer>
                    </ScriptureBanner>
                  )}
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
            <span style={{ fontSize: '1.15rem' }}>💬</span>
            <span>챗봇</span>
          </TabButton>
          <TabButton active={activeRightTab === 'glossary'} onClick={() => setActiveRightTab('glossary')}>
            <span style={{ fontSize: '1.15rem' }}>📚</span>
            <span>용어집</span>
          </TabButton>
          <TabButton active={activeRightTab === 'scripture'} onClick={() => setActiveRightTab('scripture')}>
            <span style={{ fontSize: '1.15rem' }}>✝️</span>
            <span>성구</span>
          </TabButton>
          <TabButton active={activeRightTab === 'review'} onClick={() => setActiveRightTab('review')}>
            <span style={{ fontSize: '1.15rem' }}>🚩</span>
            <span>검수</span>
          </TabButton>
          <TabButton active={activeRightTab === 'terms'} onClick={() => setActiveRightTab('terms')}>
            <span style={{ fontSize: '1.15rem' }}>📝</span>
            <span>용어 노트</span>
          </TabButton>
          <TabButton active={activeRightTab === 'prompts'} onClick={() => setActiveRightTab('prompts')}>
            <span style={{ fontSize: '1.15rem' }}>⚙️</span>
            <span>설정</span>
          </TabButton>
        </TabBar>

        <div style={{ flexGrow: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', backgroundColor: '#11111b' }}>
          {activeRightTab === 'chat' && (
            <ChatContainer>
              <ChatHeader>
                <span style={{ fontSize: '12px', color: '#a6adc8' }}>챗봇에게 수정을 지시하거나 질문해보세요.</span>
                <Button onClick={() => setChatMessages([])} style={{ padding: '6px 10px', fontSize: '10px', backgroundColor: '#313244' }} title="대화 기록을 지우면 토큰을 아낄 수 있습니다.">🧹 초기화</Button>
              </ChatHeader>
              <ChatMessageList>
                {chatMessages.length === 0 && (
                  <div style={{ textAlign: 'center', color: '#6c7086', fontSize: '0.85rem', marginTop: '40px', padding: '0 20px', lineHeight: '1.6' }}>
                    "이 문장을 더 우아하고 문맥에 맞게 다듬어줘" 처럼 대화를 시작해 보세요.
                  </div>
                )}
                {chatMessages.map((msg, idx) => (
                  <ChatBubble key={idx} $user={msg.role === 'user'}>
                    {msg.content}
                  </ChatBubble>
                ))}
                {isChatting && (
                  <div style={{ alignSelf: 'flex-start', backgroundColor: '#181825', borderLeft: '4px solid #a8c8ff', padding: '12px 16px', borderRadius: '0 12px 12px 12px', fontSize: '0.85rem', color: '#a6adc8' }}>
                    🤖 답변을 작성하는 중입니다...
                  </div>
                )}
              </ChatMessageList>
              <ChatInputForm onSubmit={handleSendMessage}>
                <ChatTextarea 
                  value={chatInput} 
                  onChange={e => setChatInput(e.target.value)} 
                  onKeyDown={handleChatKeyDown}
                  placeholder="번역 변경이나 신학적 검수를 요청하세요... (Shift+Enter 줄바꿈)" 
                  disabled={isChatting || !activeChapter}
                />
                <Button type="submit" $primary disabled={isChatting || !chatInput.trim() || !activeChapter} style={{ height: '40px', padding: '0 16px' }}>
                  {isChatting ? '⏳' : '보내기'}
                </Button>
              </ChatInputForm>
            </ChatContainer>
          )}

          {activeRightTab === 'glossary' && (
            <ToolSection style={{ flexGrow: 1, display: 'flex', flexDirection: 'column' }}>
              <p style={{ fontSize: '12px', color: '#a6adc8', marginBottom: '16px', lineHeight: '1.4' }}>AI 번역 시 최우선 고정 룰로 강제 매핑할 용어집 리스트입니다.</p>
              <div style={{ display: 'flex', gap: '6px', marginBottom: '16px' }}>
                <Input placeholder="English" value={newEn} onChange={(e) => setNewEn(e.target.value)} />
                <Input placeholder="Korean" value={newKo} onChange={(e) => setNewKo(e.target.value)} />
                <Button onClick={handleAddGlossary} $primary style={{ padding: '0 16px', whiteSpace: 'nowrap' }}>추가</Button>
              </div>
              
              <div style={{ overflowY: 'auto', flexGrow: 1 }}>
                {glossary.map(item => (
                  <GlossaryItem key={item.id}>
                    <div>
                      <span style={{ color: '#f38ba8', fontWeight: 'bold' }}>{item.en}</span>
                      <span style={{ margin: '0 6px', color: '#6c7086' }}>→</span>
                      <span style={{ color: '#a6e3a1', fontWeight: '500' }}>{item.ko}</span>
                    </div>
                    <DeleteBtn onClick={() => handleDeleteGlossary(item.id)}>삭제</DeleteBtn>
                  </GlossaryItem>
                ))}
                {glossary.length === 0 && (
                  <div style={{ textAlign: 'center', color: '#6c7086', padding: '40px 0', fontSize: '0.85rem' }}>등록된 고정 용어가 없습니다.</div>
                )}
              </div>
            </ToolSection>
          )}

          {activeRightTab === 'scripture' && (
            <ToolSection style={{ flexGrow: 1, display: 'flex', flexDirection: 'column' }}>
              {extractedScriptures.length > 0 && (
                <div style={{ marginBottom: '16px' }}>
                  <div style={{ fontSize: '12px', color: '#a6adc8', marginBottom: '8px', fontWeight: '600' }}>📖 본문 추출 성구 목록</div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                    {extractedScriptures.map((s, idx) => (
                      <Button key={idx} onClick={() => handleLookupScripture(s)} style={{ padding: '6px 12px', fontSize: '11px', backgroundColor: '#313244', color: '#a6e3a1', borderColor: 'rgba(255,255,255,0.05)' }}>
                        {s}
                      </Button>
                    ))}
                  </div>
                </div>
              )}
              <p style={{ fontSize: '12px', color: '#a6adc8', marginBottom: '8px' }}>말씀 구절 조회 (약어 지원)</p>
              <form onSubmit={handleLookupScripture} style={{ display: 'flex', gap: '6px', marginBottom: '16px', flexShrink: 0 }}>
                <Input placeholder="예: 창 1:1, 롬 8:28" value={scriptureQuery} onChange={(e) => setScriptureQuery(e.target.value)} />
                <Button type="submit" style={{ padding: '0 16px' }}>검색</Button>
              </form>
              <div style={{ flexGrow: 1, padding: '16px', backgroundColor: '#181825', border: '1px solid #313244', borderRadius: '8px', fontSize: '13px', lineHeight: '1.6', overflowY: 'auto' }}>
                {scriptureResult?.error ? (
                  <span style={{ color: '#f38ba8' }}>{scriptureResult.error}</span>
                ) : scriptureResult ? (
                  <>
                    <div style={{ color: '#cba6f7', fontWeight: 'bold', marginBottom: '10px', fontSize: '0.9rem', borderBottom: '1px solid #313244', paddingBottom: '6px' }}>{scriptureResult.heading}</div>
                    {scriptureResult.lines.map((line, idx) => (
                      <div key={idx} style={{ marginBottom: '6px' }}>
                        <sup style={{ color: '#a6adc8', marginRight: '6px', fontSize: '10px' }}>{line[0]}</sup>
                        <span style={{ color: '#cdd6f4' }}>{line[1]}</span>
                      </div>
                    ))}
                  </>
                ) : (
                  <span style={{ color: '#6c7086' }}>성구 구절을 조회하면 이 곳에 출력됩니다.</span>
                )}
              </div>
            </ToolSection>
          )}

          {activeRightTab === 'review' && (
            <ToolSection style={{ flexGrow: 1, overflowY: 'auto' }}>
              <p style={{ fontSize: '12px', color: '#a6adc8', marginBottom: '16px', lineHeight: '1.4' }}>AI 초벌 번역 중 감지된 신학적 주의 사항이나 미완성 검수 플래그 목록입니다.</p>
              {aiMetadata?.review_flags && aiMetadata.review_flags.length > 0 ? (
                aiMetadata.review_flags.map((flag, idx) => (
                  <div key={idx} style={{ marginBottom: '16px', padding: '16px', backgroundColor: '#181825', borderRadius: '8px', borderLeft: '4px solid #f38ba8', border: '1px solid #313244', borderLeftColor: '#f38ba8', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }}>
                    <div style={{ fontSize: '11px', color: '#f38ba8', fontWeight: 'bold', textTransform: 'uppercase', marginBottom: '6px' }}>[{flag.type}]</div>
                    <div style={{ fontSize: '12px', color: '#cdd6f4', marginBottom: '8px', backgroundColor: '#11111b', padding: '8px', borderRadius: '6px', border: '1px solid rgba(255,255,255,0.02)', fontFamily: 'Fira Code, monospace' }}>{flag.source_snippet}</div>
                    <div style={{ fontSize: '13px', color: '#a6adc8', lineHeight: '1.45' }}>{flag.note}</div>
                  </div>
                ))
              ) : (
                <div style={{ color: '#6c7086', fontSize: '13px', textAlign: 'center', padding: '40px 0' }}>검수해야 할 플래그가 없습니다. 아주 깨끗합니다!</div>
              )}
            </ToolSection>
          )}

          {activeRightTab === 'terms' && (
            <ToolSection style={{ flexGrow: 1, overflowY: 'auto' }}>
              <p style={{ fontSize: '12px', color: '#a6adc8', marginBottom: '16px', lineHeight: '1.4' }}>
                이번 챕터 초벌 번역 시 AI가 지능적으로 선정한 핵심 신학적 용어 해석 노트입니다. 텍스트를 검수한 뒤 우측 버튼을 눌러 고정 용어로 등재하세요.
              </p>
              {aiMetadata?.term_decisions && aiMetadata.term_decisions.length > 0 ? (
                aiMetadata.term_decisions.map((term, idx) => (
                  <TermDecisionItem 
                    key={idx} 
                    term={term} 
                    onAdd={(source, target) => {
                      handleAddGlossaryEntry(source, target).then(success => {
                        if (success) alert(`"${source}"이(가) 용어집에 등재되었습니다!`);
                      });
                    }} 
                  />
                ))
              ) : (
                <div style={{ color: '#6c7086', fontSize: '13px', textAlign: 'center', padding: '40px 0' }}>용어 분석 데이터가 비어 있습니다.</div>
              )}
            </ToolSection>
          )}

          {activeRightTab === 'prompts' && (
            <ToolSection style={{ flexGrow: 1, display: 'flex', flexDirection: 'column', overflowY: 'auto' }}>
              <p style={{ fontSize: '12px', color: '#a6adc8', marginBottom: '16px' }}>
                번역과 대화를 지원하는 거대언어모델(LLM) 파라미터 설정을 미세 조정합니다.
              </p>

              <div style={{ marginBottom: '16px', padding: '16px', backgroundColor: '#181825', borderRadius: '8px', border: '1px solid #313244' }}>
                <div style={{ fontSize: '13px', fontWeight: 'bold', color: '#f38ba8', marginBottom: '12px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>🤖 Model Configuration</div>
                
                <div style={{ marginBottom: '12px' }}>
                  <label style={{ display: 'block', fontSize: '11px', color: '#bac2de', marginBottom: '6px', fontWeight: '600' }}>API Base URL</label>
                  <Input value={openaiBaseUrl} onChange={e => setOpenaiBaseUrl(e.target.value)} />
                </div>
                
                <div style={{ marginBottom: '12px' }}>
                  <label style={{ display: 'block', fontSize: '11px', color: '#bac2de', marginBottom: '6px', fontWeight: '600' }}>Translation Model</label>
                  <select 
                    value={translationModel} 
                    onChange={e => setTranslationModel(e.target.value)}
                    style={{ 
                      width: '100%', padding: '10px', borderRadius: '6px', border: '1px solid #313244', 
                      backgroundColor: '#11111b', color: '#cdd6f4', fontSize: '13px', outline: 'none',
                      transition: 'border-color 0.2s'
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
                
                <div style={{ marginBottom: '6px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                    <label style={{ fontSize: '11px', color: '#bac2de', fontWeight: '600' }}>Temperature</label>
                    <span style={{ fontSize: '11px', color: '#cba6f7', fontWeight: 'bold' }}>{translationTemperature}</span>
                  </div>
                  <input 
                    type="range" min="0" max="2" step="0.1" 
                    value={translationTemperature} 
                    onChange={e => setTranslationTemperature(parseFloat(e.target.value))}
                    style={{ width: '100%', accentColor: '#cba6f7' }}
                  />
                </div>
              </div>

              <div style={{ marginBottom: '16px', padding: '16px', backgroundColor: '#181825', borderRadius: '8px', border: '1px solid #313244' }}>
                <div style={{ fontSize: '13px', fontWeight: 'bold', color: '#f9e2af', marginBottom: '12px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>⚙️ Engine Parameters</div>
                
                <div style={{ display: 'flex', gap: '10px' }}>
                  <div style={{ flex: 1 }}>
                    <label style={{ display: 'block', fontSize: '11px', color: '#bac2de', marginBottom: '6px', fontWeight: '600' }}>Max Chunk (Chars)</label>
                    <Input type="number" value={maxChunkChars} onChange={e => setMaxChunkChars(parseInt(e.target.value))} />
                  </div>
                  <div style={{ flex: 1 }}>
                    <label style={{ display: 'block', fontSize: '11px', color: '#bac2de', marginBottom: '6px', fontWeight: '600' }}>Timeout (Sec)</label>
                    <Input type="number" value={requestTimeoutSec} onChange={e => setRequestTimeoutSec(parseInt(e.target.value))} />
                  </div>
                </div>
              </div>

              <div style={{ marginBottom: '16px', padding: '16px', backgroundColor: '#181825', borderRadius: '8px', border: '1px solid #313244' }}>
                <div style={{ fontSize: '13px', fontWeight: 'bold', color: '#89b4fa', marginBottom: '12px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>📝 System Prompts</div>
                
                <div style={{ marginBottom: '12px' }}>
                  <label style={{ display: 'block', fontSize: '11px', color: '#bac2de', marginBottom: '6px', fontWeight: '600' }}>번역 에이전트 프롬프트</label>
                  <textarea 
                    value={translationPrompt}
                    onChange={(e) => setTranslationPrompt(e.target.value)}
                    style={{
                      width: '100%', height: '100px', backgroundColor: '#11111b', color: '#cdd6f4',
                      border: '1px solid #313244', borderRadius: '6px', padding: '10px', fontSize: '12px',
                      resize: 'vertical', fontFamily: 'inherit', boxSizing: 'border-box', outline: 'none'
                    }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '11px', color: '#bac2de', marginBottom: '6px', fontWeight: '600' }}>대화 에이전트 프롬프트</label>
                  <textarea 
                    value={chatPrompt}
                    onChange={(e) => setChatPrompt(e.target.value)}
                    style={{
                      width: '100%', height: '100px', backgroundColor: '#11111b', color: '#cdd6f4',
                      border: '1px solid #313244', borderRadius: '6px', padding: '10px', fontSize: '12px',
                      resize: 'vertical', fontFamily: 'inherit', boxSizing: 'border-box', outline: 'none'
                    }}
                  />
                </div>
              </div>
              
              <Button $primary onClick={handleSaveSettings} style={{ marginBottom: '16px' }}>💾 설정 옵션 저장</Button>
            </ToolSection>
          )}
        </div>
      </ToolsSidebar>

      {showScriptureToast && (
        <FloatingToast>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <span style={{ fontSize: '1.25rem' }}>✨</span>
            <div>
              <div style={{ fontWeight: 'bold', fontSize: '0.85rem', color: '#cba6f7', marginBottom: '2px' }}>성구 감지 알림</div>
              <div style={{ fontSize: '0.78rem', color: '#bac2de' }}>{toastMessage}</div>
            </div>
          </div>
          <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
            <ToastButton onClick={() => { setActiveRightTab('scripture'); setShowScriptureToast(false); if (extractedScriptures.length > 0) handleLookupScripture(extractedScriptures[0]); }}>보기</ToastButton>
            <button 
              onClick={() => setShowScriptureToast(false)} 
              style={{ background: 'none', border: 'none', color: '#6c7086', cursor: 'pointer', fontSize: '0.8rem', padding: '4px', display: 'flex', alignItems: 'center' }}
            >
              ✕
            </button>
          </div>
        </FloatingToast>
      )}
    </Container>
  );
}

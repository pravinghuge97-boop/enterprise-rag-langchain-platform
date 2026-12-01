import { useState, useRef, useEffect, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import AppLayout from '../components/AppLayout';
import ShareChatModal from '../components/ShareChatModal';
import ConfirmModal from '../components/ConfirmModal';
import { Button } from '../components/ui/Button';
import * as api from '../api';
import './ChatPage.css';
import { 
  Send, Sparkles, FileText, ChevronDown, ChevronUp, 
  Download, Share2, Trash2, Bot, User, Copy, Check, 
  ExternalLink, MessageSquare 
} from "lucide-react";
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { oneDark } from 'react-syntax-highlighter/dist/esm/styles/prism';



function useTypewriter(text, speed = 16, active = true) {
  const [displayed, setDisplayed] = useState('');
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (!active || !text) {
      setDisplayed(text || '');
      setDone(true);
      return;
    }
    setDisplayed('');
    setDone(false);
    let i = 0;
    const timer = setInterval(() => {
      i++;
      setDisplayed(text.slice(0, i));
      if (i >= text.length) {
        clearInterval(timer);
        setDone(true);
      }
    }, speed);
    return () => clearInterval(timer);
  }, [text, speed, active]);

  return { displayed, done };
}

function AiMessage({ msg, isLatest }) {
  const textContent = msg.text || msg.content || '';
  const { displayed, done } = useTypewriter(textContent, 14, isLatest);
  const [showSources, setShowSources] = useState(false);
  const [copied, setCopied] = useState(false);

  const copyMessage = () => {
    navigator.clipboard.writeText(textContent);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const displayText = isLatest ? (displayed + (!done ? ' ▋' : '')) : textContent;

  return (
    <div className="chat-msg chat-msg-ai">
      <div className="chat-msg-avatar ai">
        <Bot size={18} />
      </div>
      <div className="chat-msg-content">
        <div className="chat-msg-sender-name">Assistant</div>
        <div className="chat-bubble chat-bubble-ai">
          <div className="chat-markdown" style={{ color: '#f8fafc', minHeight: '24px' }}>
            <ReactMarkdown
              remarkPlugins={[remarkGfm]}
              components={{
                code({ node, inline, className, children, ...props }) {
                  const match = /language-(\w+)/.exec(className || '');
                  return !inline && match ? (
                    <SyntaxHighlighter
                      style={oneDark}
                      language={match[1]}
                      PreTag="div"
                      {...props}
                    >
                      {String(children).replace(/\n$/, '')}
                    </SyntaxHighlighter>
                  ) : (
                    <code className={className} {...props}>
                      {children}
                    </code>
                  );
                }
              }}
            >
              {displayText || '*(No response content)*'}
            </ReactMarkdown>
          </div>

          <button
            className="chat-copy-btn"
            onClick={copyMessage}
            title="Copy message"
          >
            {copied ? <Check size={16} /> : <Copy size={16} />}
          </button>
        </div>

        {/* Sources */}
        {msg.sources?.length > 0 && (!isLatest || done) && (
          <div className="chat-sources">
            <button
              className={`chat-sources-toggle ${showSources ? 'active' : ''}`}
              onClick={() => setShowSources(s => !s)}
            >
              <FileText size={14} />
              {msg.sources.length} source{msg.sources.length > 1 ? 's' : ''}
              {showSources ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
            </button>

            {showSources && (
              <div className="chat-sources-list">
                {msg.sources.map((s, i) => (
                  <div key={i} className="chat-source-card">
                    <div className="chat-source-header">
                      <div className="chat-source-file">
                        <FileText size={14} />
                        <span>{s.file}</span>
                      </div>
                      <div className="chat-source-score">
                        <div className="score-bar-bg">
                          <div className="score-bar-fill" style={{ width: `${s.score * 100}%` }} />
                        </div>
                        <span>{(s.score * 100).toFixed(0)}%</span>
                      </div>
                    </div>
                    <pre className="chat-source-chunk">{s.chunk}</pre>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        <div className="chat-msg-meta">{msg.time}</div>
      </div>
    </div>
  );
}

export default function ChatPage() {
  const { pipelineId, sessionId: routeSessionId } = useParams();
  const navigate = useNavigate();
  const { 
    getPipeline, 
    getCollection, 
    loading: appLoading,
    sessions: globalSessions,
    activeSessionIds,
    createNewSession,
    setActiveSession,
    updateSessionMessages
  } = useApp();

  const isSharedMode = !!routeSessionId;
  const [sharedChatData, setSharedChatData] = useState(null);
  const [sharedPermission, setSharedPermission] = useState('view');
  const [sharedLoading, setSharedLoading] = useState(isSharedMode);
  
  const [shareModalOpen, setShareModalOpen] = useState(false);
  const [alertModal, setAlertModal] = useState({ open: false, title: '', message: '' });

  useEffect(() => {
    if (isSharedMode) {
      setSharedLoading(true);
      api.getSharedChat(routeSessionId)
        .then(res => {
          setSharedChatData(res.chat);
          setSharedPermission(res.permission);
        })
        .catch(err => {
          console.error(err);
          setSharedChatData(null);
        })
        .finally(() => setSharedLoading(false));
    }
  }, [isSharedMode, routeSessionId]);

  let pipeline = null;
  let collection = null;
  
  if (isSharedMode) {
    if (sharedChatData) {
      pipeline = getPipeline(sharedChatData.pipelineId);
      collection = pipeline ? getCollection(pipeline.collectionId) : null;
    }
  } else {
    pipeline = getPipeline(pipelineId);
    collection = pipeline ? getCollection(pipeline.collectionId) : null;
  }

  const sessions = isSharedMode ? (sharedChatData ? [sharedChatData] : []) : (globalSessions[pipelineId] || []);
  const activeSessionId = isSharedMode ? (sharedChatData?.id) : (activeSessionIds[pipelineId] || '');

  const [input, setInput] = useState('');
  const [thinking, setThinking] = useState(false);
  const [availableProviders, setAvailableProviders] = useState([]);
  const [availableTools, setAvailableTools] = useState([]);
  const [selectedModel, setSelectedModel] = useState('');
  const [selectedTool, setSelectedTool] = useState('');
  const bottomRef = useRef(null);
  const textareaRef = useRef(null);

  // Fetch available models and tools dynamically on mount
  useEffect(() => {
    api.fetchAvailableModels()
      .then(data => {
        if (data?.providers) {
          setAvailableProviders(data.providers);
          if (!selectedModel) {
            setSelectedModel(data.default_model || 'groq/llama-3.3-70b-versatile');
          }
        }
      })
      .catch(err => {
        console.warn("Failed to load model catalog:", err);
      });

    api.fetchAvailableTools()
      .then(data => {
        if (data?.tools) {
          setAvailableTools(data.tools);
        }
      })
      .catch(err => {
        console.warn("Failed to load tools:", err);
      });
  }, []);

  const activeSession = isSharedMode ? sharedChatData : (sessions.find(s => s.id === activeSessionId) || sessions[0] || null);
  const messages = activeSession ? activeSession.messages : [];

  const lastAiIdx = useMemo(() => {
    for (let i = messages.length - 1; i >= 0; i--) {
      if (messages[i].role === 'ai') {
        return i;
      }
    }
    return -1;
  }, [messages]);

  const exportChatToPDF = () => {
    if (!messages.length) {
      setAlertModal({ open: true, title: 'Nothing to Export', message: 'There are no messages in this chat to export.' });
      return;
    }
    const chatTitle = collection?.name || pipeline?.name || "RAG Chat";
    let htmlContent = `
      <html>
        <head>
          <title>${chatTitle}</title>
          <style>
            body { font-family: 'Inter', sans-serif; padding: 40px; line-height: 1.6; color: #1e293b; }
            h1 { color: #4f46e5; text-align: center; }
            .message { margin: 20px 0; padding: 20px; border-radius: 12px; }
            .user { background: #e0e7ff; margin-left: 20%; border: 1px solid #c7d2fe; }
            .ai { background: #f8fafc; margin-right: 20%; border: 1px solid #e2e8f0; }
            .meta { font-size: 0.85em; color: #64748b; margin-top: 10px; text-align: right; }
          </style>
        </head>
        <body>
          <h1>${chatTitle}</h1>
          <p style="text-align:center; color:#64748b; margin-bottom: 40px;">Exported on ${new Date().toLocaleString()}</p>
    `;
    messages.forEach(msg => {
      const roleClass = msg.role === 'user' ? 'user' : 'ai';
      const roleLabel = msg.role === 'user' ? 'You' : 'Assistant';
      htmlContent += `
        <div class="message ${roleClass}">
          <strong>${roleLabel}</strong><br><br>
          ${msg.text.replace(/\n/g, '<br>')}
          <div class="meta">${msg.time}</div>
        </div>
      `;
    });
    htmlContent += `</body></html>`;
    const printWindow = window.open('', '_blank');
    printWindow.document.write(htmlContent);
    printWindow.document.close();
    setTimeout(() => {
      printWindow.focus();
      printWindow.print();
    }, 500);
  };

  useEffect(() => {
    if (!isSharedMode) {
      if (pipeline && sessions.length === 0 && !appLoading) {
        createNewSession(pipelineId, null, pipeline.llmModel, collection?.name || 'your documents', collection?.files?.length || 0);
      } else if (pipeline && !activeSessionId && sessions.length > 0) {
        setActiveSession(pipelineId, sessions[0].id);
      }
    }
  }, [pipeline, sessions, activeSessionId, pipelineId, collection, isSharedMode, appLoading, createNewSession, setActiveSession]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, thinking]);

  useEffect(() => {
    const ta = textareaRef.current;
    if (ta) {
      ta.style.height = 'auto';
      ta.style.height = `${Math.min(ta.scrollHeight, 160)}px`;
    }
  }, [input]);

  const sendMessage = async (text) => {
    const q = (text || input).trim();
    if (!q || thinking) return;

    if (isSharedMode && sharedPermission !== 'edit') {
      return; 
    }

    setInput('');
    let currentSessionId = activeSessionId || (sessions[0] ? sessions[0].id : '');
    if (!currentSessionId && !isSharedMode) {
      currentSessionId = createNewSession(pipelineId, q, pipeline.llmModel, collection?.name || 'your documents', collection?.files?.length || 0);
    }

    const userMsg = {
      id: Date.now().toString(),
      role: 'user',
      text: q,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    if (isSharedMode) {
      setSharedChatData(prev => ({...prev, messages: [...prev.messages, userMsg]}));
    } else {
      updateSessionMessages(pipelineId, currentSessionId, prev => [...prev, userMsg], q);
    }
    
    setThinking(true);

    try {
      const colId = collection?.id || (isSharedMode ? 'shared_placeholder' : '');
      const modelToUse = selectedModel || pipeline?.llmModel || 'groq/llama-3.3-70b-versatile';
      const rag = await api.sendChat(colId, q, modelToUse, currentSessionId, selectedTool || null);
      
      const aiMsg = {
        id: (Date.now() + 1).toString(),
        role: 'ai',
        text: rag.answer,
        sources: rag.sources || [],
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
      
      if (isSharedMode) {
        setSharedChatData(prev => {
          const updated = {...prev, messages: [...prev.messages, aiMsg]};
          api.saveChatHistory(updated).catch(console.error); 
          return updated;
        });
      } else {
        updateSessionMessages(pipelineId, currentSessionId, prev => [...prev, aiMsg]);
      }
    } catch (err) {
      console.error(err);
      const errMsg = {
        id: (Date.now() + 1).toString(),
        role: 'ai',
        text: `Sorry, something went wrong: ${err.message}`,
        sources: [],
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
      if (isSharedMode) {
        setSharedChatData(prev => ({...prev, messages: [...prev.messages, errMsg]}));
      } else {
        updateSessionMessages(pipelineId, currentSessionId, prev => [...prev, errMsg]);
      }
    } finally {
      setThinking(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  if (appLoading || sharedLoading) {
    return (
      <AppLayout>
        <div className="not-found">
          <div className="not-found-content">
            <div className="spinner" />
            <h2>Loading...</h2>
          </div>
        </div>
      </AppLayout>
    );
  }

  if (isSharedMode && !sharedChatData) {
    return (
      <AppLayout>
        <div className="not-found">
          <div className="not-found-content">
            <div className="emoji">🔒</div>
            <h2>Access Denied</h2>
            <p>This chat is no longer available or you do not have permission to view it.</p>
            <Button variant="primary" onClick={() => navigate('/dashboard')}>
              Go to Dashboard
            </Button>
          </div>
        </div>
      </AppLayout>
    );
  }

  if (!isSharedMode && !pipeline) {
    return (
      <AppLayout>
        <div className="not-found">
          <div className="not-found-content">
            <div className="emoji">😕</div>
            <h2>Pipeline not found</h2>
            <p>This pipeline may have been deleted or is still being prepared.</p>
            <Button variant="primary" onClick={() => navigate('/pipeline')}>
              Create New Pipeline
            </Button>
          </div>
        </div>
      </AppLayout>
    );
  }

  const isViewOnly = isSharedMode && sharedPermission === 'view';

  const headerActions = (
    <div className="flex items-center gap-2">
      {/* Trending Enterprise Tools Selector */}
      <div className="tool-selector-container" style={{ display: 'flex', alignItems: 'center' }}>
        <select
          value={selectedTool}
          onChange={(e) => setSelectedTool(e.target.value)}
          title="Select an AI Tool / Agent capability"
          style={{
            background: selectedTool ? '#312e81' : 'var(--color-bg-secondary, #1e293b)',
            color: selectedTool ? '#c7d2fe' : 'var(--color-text-primary, #f8fafc)',
            border: selectedTool ? '1px solid #6366f1' : '1px solid var(--color-border, #334155)',
            borderRadius: '8px',
            padding: '6px 10px',
            fontSize: '0.85rem',
            fontWeight: '600',
            cursor: 'pointer',
            outline: 'none',
            maxWidth: '220px'
          }}
        >
          <option value="">⚙️ Mode: Standard Q&A</option>
          {availableTools.map(t => (
            <option key={t.id} value={t.id}>
              {t.name}
            </option>
          ))}
        </select>
      </div>

      {/* Dynamic Model Selector Dropdown */}
      <div className="model-selector-container" style={{ display: 'flex', alignItems: 'center', marginRight: '6px' }}>
        <select
          value={selectedModel}
          onChange={(e) => setSelectedModel(e.target.value)}
          title="Select active AI Model"
          style={{
            background: 'var(--color-bg-secondary, #1e293b)',
            color: 'var(--color-text-primary, #f8fafc)',
            border: '1px solid var(--color-border, #334155)',
            borderRadius: '8px',
            padding: '6px 10px',
            fontSize: '0.85rem',
            fontWeight: '500',
            cursor: 'pointer',
            outline: 'none',
            maxWidth: '240px'
          }}
        >
          {availableProviders.length === 0 ? (
            <option value="groq/llama-3.3-70b-versatile">Llama 3.3 70B (Groq)</option>
          ) : (
            availableProviders.map(p => (
              <optgroup 
                key={p.id} 
                label={`${p.name} ${p.enabled ? '🟢 (Active)' : '🔒 (Key Required)'}`}
              >
                {p.models.map(m => (
                  <option 
                    key={m.id} 
                    value={m.id} 
                    disabled={!p.enabled}
                  >
                    {m.name} {!p.enabled ? '(Disabled)' : ''}
                  </option>
                ))}
              </optgroup>
            ))
          )}
        </select>
      </div>

      <Button 
        variant="outline" 
        size="icon"
        icon={Share2}
        onClick={() => setShareModalOpen(true)}
        title="Share Chat"
      />
      
      <Button 
        variant="outline" 
        size="icon"
        icon={Download}
        onClick={exportChatToPDF}
        title="Export PDF"
      />

      {!isSharedMode && (
        <Button 
          variant="destructive" 
          size="icon"
          icon={Trash2}
          onClick={() => {
            if (activeSessionId) {
              updateSessionMessages(pipelineId, activeSessionId, prev => [prev[0]]);
            }
          }}
          title="Clear Chat History"
        />
      )}
    </div>
  );

  return (
    <AppLayout 
      title={activeSession?.name || collection?.name || 'Document Chat'} 
      actions={headerActions}
    >
      <div className="chat-container">
        {isSharedMode && (
          <div className="shared-banner">
            <ExternalLink size={16} />
            This is a shared chat ({isViewOnly ? 'Read-only' : 'Edit Access'})
          </div>
        )}

        {/* Mode / Trending Tools Badges Bar */}
        <div style={{
          padding: '8px 16px',
          background: 'rgba(15, 23, 42, 0.75)',
          borderBottom: '1px solid rgba(51, 65, 85, 0.5)',
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          overflowX: 'auto',
          whiteSpace: 'nowrap',
          zIndex: 10
        }}>
          <span style={{ fontSize: '0.75rem', fontWeight: '700', color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
            🛠️ AI Tools:
          </span>

          <button
            onClick={() => setSelectedTool('')}
            style={{
              padding: '4px 12px',
              borderRadius: '20px',
              fontSize: '0.78rem',
              fontWeight: '600',
              cursor: 'pointer',
              border: selectedTool === '' ? '1px solid #6366f1' : '1px solid #334155',
              background: selectedTool === '' ? '#4f46e5' : '#1e293b',
              color: '#ffffff',
              transition: 'all 0.2s'
            }}
          >
            Standard Q&A
          </button>

          {availableTools.map(tool => {
            const isSelected = selectedTool === tool.id;
            return (
              <button
                key={tool.id}
                onClick={() => setSelectedTool(isSelected ? '' : tool.id)}
                title={tool.description}
                style={{
                  padding: '4px 12px',
                  borderRadius: '20px',
                  fontSize: '0.78rem',
                  fontWeight: '600',
                  cursor: 'pointer',
                  border: isSelected ? '1px solid #38bdf8' : '1px solid #334155',
                  background: isSelected ? '#0284c7' : '#1e293b',
                  color: isSelected ? '#ffffff' : '#cbd5e1',
                  transition: 'all 0.2s',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '4px'
                }}
              >
                {tool.name}
              </button>
            );
          })}
        </div>

        <div className="chat-messages" id="chat-messages-area">
          {messages.length === 1 && (
            <div className="chat-empty-state">
              <div className="chat-empty-icon">
                <Sparkles size={32} />
              </div>
              <h2>How can I help you today?</h2>
              <p>Ask anything about your documents to get started.</p>
            </div>
          )}

          {messages.map((msg, i) => {
            const userContent = msg.text || msg.content || '';
            return msg.role === 'user' ? (
              <div key={msg.id} className="chat-msg chat-msg-user">
                <div className="chat-msg-avatar user">
                  <User size={18} />
                </div>
                <div className="chat-msg-content">
                  <div className="chat-msg-sender-name">You</div>
                  <div className="chat-bubble chat-bubble-user" style={{ color: '#ffffff' }}>
                    {userContent}
                  </div>
                  <div className="chat-msg-meta">{msg.time || msg.timestamp}</div>
                </div>
              </div>
            ) : (
              <AiMessage key={msg.id} msg={msg} isLatest={i === lastAiIdx} />
            );
          })}

          {thinking && (
            <div className="chat-msg chat-msg-ai">
              <div className="chat-msg-avatar ai">
                <Bot size={18} />
              </div>
              <div className="chat-msg-content">
                <div className="chat-msg-sender-name">Assistant</div>
                <div className="chat-bubble chat-bubble-ai chat-thinking">
                  <div className="typing-indicator">
                    <span></span><span></span><span></span>
                  </div>
                  <span>Thinking...</span>
                </div>
              </div>
            </div>
          )}

          <div ref={bottomRef} />
        </div>

        <div className="chat-input-bar">
          <div className="chat-input-wrap">
            <textarea
              ref={textareaRef}
              className="chat-input"
              placeholder={isViewOnly ? "This chat is read-only..." : "Ask anything about your documents..."}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              rows={1}
              disabled={thinking || isViewOnly}
            />
            <button
              className="chat-send-btn"
              onClick={() => sendMessage()}
              disabled={!input.trim() || thinking || isViewOnly}
            >
              {thinking ? <span className="spinner" /> : <Send size={18} />}
            </button>
          </div>
        </div>
      </div>

      {shareModalOpen && (
        <ShareChatModal 
          open={shareModalOpen}
          onClose={() => setShareModalOpen(false)}
          sessionId={activeSession?.id || activeSessionId}
          chatName={activeSession?.name || pipeline?.name || 'Chat Session'}
        />
      )}
      
      {alertModal.open && (
        <ConfirmModal
          open={alertModal.open}
          title={alertModal.title}
          message={alertModal.message}
          onCancel={() => setAlertModal({ open: false, title: '', message: '' })}
          onConfirm={() => setAlertModal({ open: false, title: '', message: '' })}
          confirmLabel="OK"
        />
      )}
    </AppLayout>
  );
}
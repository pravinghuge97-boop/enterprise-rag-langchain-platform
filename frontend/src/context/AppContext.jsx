import { createContext, useContext, useState, useEffect } from 'react'
import * as api from '../api'
import { useAuth } from './AuthContext'

const AppContext = createContext(null)

export function AppProvider({ children }) {
  const { user } = useAuth()
  const [collections, setCollections] = useState([])
  const [pipelines, setPipelines] = useState([])
  const [activePipeline, setActivePipeline] = useState(null)
  const [loading, setLoading] = useState(true)

  // Sessions state: { [pipelineId]: [session1, session2, ...] }
  const [sessions, setSessions] = useState({})
  const [sharedChats, setSharedChats] = useState([])
  const [sharedCollections, setSharedCollections] = useState([])
  const [notifications, setNotifications] = useState([])

  // Active session ids state: { [pipelineId]: activeSessionId }
  const [activeSessionIds, setActiveSessionIds] = useState(() => {
    const allActives = {}
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i)
        if (key && key.startsWith('rag_active_session_')) {
          const pipeId = key.replace('rag_active_session_', '')
          allActives[pipeId] = localStorage.getItem(key) || ''
        }
      }
    } catch (e) {
      console.error(e)
    }
    return allActives
  })

  // Helper to create a new session
  const createNewSession = (pipelineId, initialText = null, llmModel = 'llama-3.3-70b', collectionName = 'your documents', fileCount = 0) => {
    const newId = `session-${Date.now()}`
    
    setSessions(prev => {
      const pipeSessions = prev[pipelineId] || []
      const newSess = {
        id: newId,
        pipelineId: pipelineId,
        name: initialText ? (initialText.slice(0, 22) + (initialText.length > 22 ? '...' : '')) : `Chat ${pipeSessions.length + 1}`,
        messages: [
          {
            id: 'welcome',
            role: 'ai',
            text: `Hello! 👋 I'm your Assistant How can i help today?\nI can answer questions using **${collectionName}** (${fileCount} files).`,
            sources: [],
            time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          }
        ]
      };
      
      const updatedSessions = [newSess, ...pipeSessions]
      
      // Save to backend asynchronously
      api.saveChatHistory(newSess).catch(e => console.error("Failed to save session", e));
      
      return { ...prev, [pipelineId]: updatedSessions }
    })

    setActiveSessionIds(prev => {
      const next = { ...prev, [pipelineId]: newId }
      localStorage.setItem(`rag_active_session_${pipelineId}`, newId)
      return next
    })

    return newId
  }

  // Helper to delete a session
  const deleteSession = (pipelineId, sessionId) => {
    setSessions(prev => {
      const pipeSessions = prev[pipelineId] || []
      const updatedSessions = pipeSessions.filter(s => s.id !== sessionId)
      return { ...prev, [pipelineId]: updatedSessions }
    })

    api.deleteChatHistory(sessionId).catch(e => console.error("Failed to delete session", e));

    if (activeSessionIds[pipelineId] === sessionId) {
      setActiveSessionIds(prev => {
        const pipeSessions = sessions[pipelineId] || []
        const nextActiveId = pipeSessions.filter(s => s.id !== sessionId).length > 0 
          ? pipeSessions.filter(s => s.id !== sessionId)[0].id 
          : ''
        const next = { ...prev, [pipelineId]: nextActiveId }
        if (nextActiveId) {
          localStorage.setItem(`rag_active_session_${pipelineId}`, nextActiveId)
        } else {
          localStorage.removeItem(`rag_active_session_${pipelineId}`)
        }
        return next
      })
    }
  }

  // Helper to update session messages (e.g. adding messages)
  const updateSessionMessages = (pipelineId, sessionId, messagesUpdater, renameQuery = null) => {
    setSessions(prev => {
      const pipeSessions = prev[pipelineId] || []
      let updatedSess = null;
      const updatedSessions = pipeSessions.map(s => {
        if (s.id === sessionId) {
          const nextMessages = typeof messagesUpdater === 'function' ? messagesUpdater(s.messages) : messagesUpdater
          
          let nextName = s.name
          if (renameQuery) {
            const isDefaultName = s.name.startsWith('Chat ') && s.messages.length <= 2
            if (isDefaultName) {
              nextName = renameQuery.slice(0, 22) + (renameQuery.length > 22 ? '...' : '')
            }
          }

          updatedSess = {
            ...s,
            name: nextName,
            messages: nextMessages
          }
          return updatedSess
        }
        return s
      })

      if (updatedSess) {
        api.saveChatHistory(updatedSess).catch(e => console.error("Failed to update session", e));
      }

      return { ...prev, [pipelineId]: updatedSessions }
    })
  }

  // Helper to set active session
  const setActiveSession = (pipelineId, sessionId) => {
    setActiveSessionIds(prev => {
      const next = { ...prev, [pipelineId]: sessionId }
      localStorage.setItem(`rag_active_session_${pipelineId}`, sessionId)
      return next
    })
  }

  useEffect(() => {
    if (!user) {
      setCollections([])
      setPipelines([])
      setSessions({})
      setSharedChats([])
      setSharedCollections([])
      setNotifications([])
      setLoading(false)
      return
    }

    let active = true
    async function loadInitialData() {
      setLoading(true)
      try {
        const [cols, pipes, chats, shared, sharedCols, notifs] = await Promise.all([
          api.fetchCollections(),
          api.getPipelines(),
          api.getChatHistory(),
          api.getSharedChats(),
          api.getSharedCollections(),
          api.getNotifications()
        ])
        
        if (!active) return
        
        setCollections(cols)
        setPipelines(pipes)
        
        const sessionsMap = {}
        chats.forEach(chat => {
          if (!sessionsMap[chat.pipelineId]) {
            sessionsMap[chat.pipelineId] = []
          }
          sessionsMap[chat.pipelineId].push(chat)
        })
        setSessions(sessionsMap)
        
        setSharedChats(shared)
        setSharedCollections(sharedCols || [])
        setNotifications(notifs || [])
        
      } catch (err) {
        console.error('Failed to load initial data', err)
      } finally {
        if (active) setLoading(false)
      }
    }

    loadInitialData()
    return () => { active = false }
  }, [user])

  const refreshCollections = async () => {
    const [cols, sharedCols] = await Promise.all([
      api.fetchCollections().catch(() => []),
      api.getSharedCollections().catch(() => [])
    ])
    setCollections(cols)
    setSharedCollections(sharedCols)
  }
  
  const refreshSharedChats = async () => {
    const shared = await api.getSharedChats()
    setSharedChats(shared)
  }
  
  const refreshSharedCollections = async () => {
    const shared = await api.getSharedCollections()
    setSharedCollections(shared || [])
  }
  
  const refreshNotifications = async () => {
    const notifs = await api.getNotifications()
    setNotifications(notifs)
  }

  // 30-second polling for notifications
  useEffect(() => {
    if (!user) return
    const interval = setInterval(() => {
      refreshNotifications().catch(() => {})
      refreshCollections().catch(() => {})
    }, 30000)
    return () => clearInterval(interval)
  }, [user])

  const markNotifRead = async (notifId) => {
    await api.markNotificationRead(notifId)
    setNotifications(prev => prev.map(n => n.id === notifId ? { ...n, read: true } : n))
  }

  const markAllNotifsRead = async () => {
    await api.markAllNotificationsRead()
    setNotifications(prev => prev.map(n => ({ ...n, read: true })))
  }

  const deleteNotif = async (notifId) => {
    await api.deleteNotification(notifId)
    setNotifications(prev => prev.filter(n => n.id !== notifId))
  }

  const deleteAllNotifs = async () => {
    await api.deleteAllNotifications()
    setNotifications([])
  }

  const addCollection = async (name, description) => {
    const col = await api.createCollection(name, description)
    await refreshCollections()
    return col
  }

  const updateCollection = async (collectionId, data) => {
    const col = await api.updateCollection(collectionId, data)
    await refreshCollections()
    return col
  }

  const addFileToCollection = async (collectionId, fileObj) => {
  }

  const addFolderToCollection = async (collectionId, folderName, files) => {
  }

  const deleteCollection = async (collectionId) => {
    await api.deleteCollection(collectionId)
    await refreshCollections()
  }

  const getCollection = (id) => collections.find(c => c.id === id) || sharedCollections.find(c => c.id === id)
  const getPipeline   = (id) => pipelines.find(p => p.id === id)

  const createPipelineConfig = (config) => {
    const p = {
      id: `pipe-temp`,
      name: config.name || 'Untitled Pipeline',
      collectionId: config.collectionId,
      collectionName: config.collectionName,
      sourceType: config.sourceType,
      chunkSize: config.chunkSize || 1000,
      chunkOverlap: config.chunkOverlap || 200,
      embeddingModel: config.embeddingModel || 'all-MiniLM-L6-v2',
      vectorDb: config.vectorDb || 'ChromaDB',
      llmModel: config.llmModel || 'openai/gpt-oss-120b',
      status: 'idle',
      steps: [],
    }
    setActivePipeline(p)
    return p
  }

  const updatePipelineStatus = (pipelineId, status, extra = {}) => {
    setActivePipeline(prev => prev ? { ...prev, status, ...extra } : prev)
  }

  const refreshPipelines = async () => {
    const pipes = await api.getPipelines()
    setPipelines(pipes)
  }

  const deletePipeline = async (pipelineId) => {
    await api.deletePipeline(pipelineId)
    setPipelines(prev => prev.filter(p => p.id !== pipelineId))
    setSessions(prev => {
      const next = { ...prev }
      delete next[pipelineId]
      return next
    })
    setActiveSessionIds(prev => {
      const next = { ...prev }
      delete next[pipelineId]
      return next
    })
    if (activePipeline?.id === pipelineId) {
      setActivePipeline(null)
    }
    localStorage.removeItem(`rag_active_session_${pipelineId}`)
  }

  const updatePipeline = async (pipelineId, data) => {
    const res = await api.updatePipeline(pipelineId, data)
    if (!res.pipeline) throw new Error('Pipeline update failed')
    setPipelines(prev => prev.map(p => p.id === pipelineId ? res.pipeline : p))
    if (activePipeline?.id === pipelineId) {
      setActivePipeline(prev => prev ? { ...prev, ...res.pipeline } : prev)
    }
    return res.pipeline
  }

  const cleanAllData = async () => {
    await api.cleanAll()
    setCollections([])
    setPipelines([])
    setSessions({})
    setSharedChats([])
    setSharedCollections([])
    setNotifications([])
    setActiveSessionIds({})
    setActivePipeline(null)
    const keysToRemove = []
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i)
      if (key && (key.startsWith('rag_active_session_'))) {
        keysToRemove.push(key)
      }
    }
    keysToRemove.forEach(k => localStorage.removeItem(k))
  }

  return (
    <AppContext.Provider value={{
      collections, pipelines, activePipeline, loading,
      sharedChats, sharedCollections, notifications,
      refreshSharedChats, refreshSharedCollections, refreshNotifications,
      markNotifRead, markAllNotifsRead, deleteNotif, deleteAllNotifs,
      addCollection, addFileToCollection, addFolderToCollection, deleteCollection, updateCollection,
      createPipeline: createPipelineConfig, updatePipelineStatus, updatePipeline,
      refreshCollections, refreshPipelines, deletePipeline, cleanAllData,
      getCollection, getPipeline, setActivePipeline,
      sessions, activeSessionIds, createNewSession, deleteSession, updateSessionMessages, setActiveSession
    }}>
      {children}
    </AppContext.Provider>
  )
}

export const useApp = () => useContext(AppContext)


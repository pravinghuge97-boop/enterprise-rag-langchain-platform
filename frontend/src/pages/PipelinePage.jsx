import { useState, useRef, useEffect } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useApp } from '../context/AppContext'
import AppLayout from '../components/AppLayout'
import ConfirmModal from '../components/ConfirmModal'
import { API_BASE, authHeaders, fetchAvailableModels } from '../api'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Settings, Database, Cpu, Brain, Layers, GitBranch, Play,
  Trash2, Edit2, ChevronRight, ChevronLeft, Check, X,
  Loader2, Terminal, MessageSquare, ArrowRight, Eye, Folder, Link as LinkIcon, FileText
} from 'lucide-react'
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../components/ui/Card'
import { Button } from '../components/ui/Button'
import { Badge } from '../components/ui/Badge'
import { Input, Label } from '../components/ui/Input'
import { Modal } from '../components/ui/Modal'
import { ProgressBar } from '../components/ui/ProgressBar'

const EMBEDDING_MODELS = ['all-MiniLM-L6-v2', 'all-mpnet-base-v2', 'paraphrase-MiniLM-L3-v2']
const LLM_MODELS       = ['openai/gpt-oss-120b', 'llama3-8b-8192', 'mixtral-8x7b-32768', 'gemma-7b-it']
const VECTOR_DBS       = ['ChromaDB', 'FAISS', 'Qdrant', 'Pinecone']

const PIPELINE_STEPS_DEF = [
  { id: 1, icon: Folder, title: 'Load Documents', desc: 'Select source collection files' },
  { id: 2, icon: Layers, title: 'Chunk Text', desc: 'Split documents into overlapping chunks' },
  { id: 3, icon: Cpu, title: 'Create Embeddings', desc: 'Generate vector embeddings' },
  { id: 4, icon: Database, title: 'Store in Vector DB', desc: 'Persist embeddings in collection' },
  { id: 5, icon: GitBranch, title: 'Similarity Search', desc: 'Query with cosine similarity' },
  { id: 6, icon: Brain, title: 'Generate LLM Response', desc: 'Send context to LLM' }
]

const STATUS = { idle: 'idle', running: 'running', done: 'done', error: 'error' }

export default function PipelinePage() {
  const [searchParams] = useSearchParams()
  const preselectedColId = searchParams.get('collection')
  const navigate = useNavigate()
  const { collections, sharedCollections = [], pipelines, createPipeline, updatePipelineStatus, refreshPipelines, deletePipeline, updatePipeline } = useApp()

  const allCollections = [...collections, ...sharedCollections]

  // Config State
  const [pipelineName,    setPipelineName]    = useState('My RAG Pipeline')
  const [selectedColId,   setSelectedColId]   = useState(preselectedColId || (allCollections[0]?.id || ''))
  const [sourceType]      = useState('folder')
  const [chunkSize,       setChunkSize]       = useState(1000)
  const [chunkOverlap,    setChunkOverlap]    = useState(200)
  const [embeddingModel,  setEmbeddingModel]  = useState(EMBEDDING_MODELS[0])
  const [vectorDb,        setVectorDb]        = useState(VECTOR_DBS[0])
  const [llmModel,        setLlmModel]        = useState('groq/llama-3.3-70b-versatile')
  const [availableProviders, setAvailableProviders] = useState([])
  const [topK,            setTopK]            = useState(5)

  useEffect(() => {
    fetchAvailableModels()
      .then(data => {
        if (data?.providers) {
          setAvailableProviders(data.providers)
          if (data.default_model) {
            setLlmModel(data.default_model)
          }
        }
      })
      .catch(console.error)
  }, [])

  // Run State
  const [pipeline,     setPipeline]     = useState(null)
  const [stepStatuses, setStepStatuses] = useState({})
  const [currentStep,  setCurrentStep]  = useState(0)
  const [running,      setRunning]      = useState(false)
  const [completed,    setCompleted]    = useState(false)
  const [errorState,   setErrorState]   = useState(false)
  const [logs,         setLogs]         = useState([])

  const selectedCol = allCollections.find(c => c.id === selectedColId)
  const addLog = (msg) => setLogs(prev => [...prev, { time: new Date().toLocaleTimeString(), msg }])

  const [deleteModal, setDeleteModal] = useState({ open: false, pipeline: null })
  const [editModal, setEditModal] = useState({ open: false, pipeline: null, name: '' })
  const [errorModal, setErrorModal] = useState({ open: false, pipeline: null })
  const [showPipelinesDrawer, setShowPipelinesDrawer] = useState(false)
  const [alertModal, setAlertModal] = useState({ open: false, title: '', message: '' })

  const carouselRef = useRef(null)
  const scrollCarousel = (dir) => {
    const el = carouselRef.current
    if (!el) return
    el.scrollBy({ left: dir * 180, behavior: 'smooth' })
  }

  const openEditPipelineModal = (pipe) => setEditModal({ open: true, pipeline: pipe, name: pipe.name || '' })
  const closeEditPipelineModal = () => setEditModal({ open: false, pipeline: null, name: '' })

  const confirmEditPipeline = async () => {
    if (!editModal.pipeline) return
    const trimmedName = editModal.name.trim()
    if (!trimmedName || trimmedName === editModal.pipeline.name) {
      closeEditPipelineModal()
      return
    }
    try {
      await updatePipeline(editModal.pipeline.id, { name: trimmedName })
      closeEditPipelineModal()
    } catch (err) {
      console.error(err)
      setAlertModal({ open: true, title: 'Update Failed', message: 'Failed to update pipeline name.' })
    }
  }

  const openDeletePipelineModal = (pipe) => setDeleteModal({ open: true, pipeline: pipe })
  const closeDeletePipelineModal = () => setDeleteModal({ open: false, pipeline: null })

  const confirmDeletePipeline = async () => {
    if (!deleteModal.pipeline) return
    try {
      await deletePipeline(deleteModal.pipeline.id)
      closeDeletePipelineModal()
    } catch (err) {
      console.error(err)
      setAlertModal({ open: true, title: 'Delete Failed', message: 'Failed to delete pipeline.' })
    }
  }

  const openErrorModal = (pipe) => setErrorModal({ open: true, pipeline: pipe })
  const closeErrorModal = () => setErrorModal({ open: false, pipeline: null })

  const runPipeline = async () => {
    if (!selectedColId) return
    setRunning(true)
    setCompleted(false)
    setErrorState(false)
    setStepStatuses({})
    setCurrentStep(0)
    setLogs([])

    const config = {
      name: pipelineName,
      collectionId: selectedColId,
      collectionName: selectedCol?.name,
      sourceType,
      chunkSize, chunkOverlap,
      embeddingModel, vectorDb, llmModel, topK
    }

    const p = createPipeline(config)
    setPipeline(p)

    try {
      const res = await fetch(`${API_BASE}/pipeline/run`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...authHeaders() },
        body: JSON.stringify(config)
      })
      if (!res.ok) throw new Error('Failed to start pipeline')
      
      const { jobId } = await res.json()
      await refreshPipelines()
      
      const token = localStorage.getItem('rag_token')
      const eventSource = new EventSource(`${API_BASE}/pipeline/stream/${jobId}?token=${encodeURIComponent(token || '')}`)
      
      eventSource.addEventListener('step', (e) => {
        const d = JSON.parse(e.data)
        setCurrentStep(d.step)
        setStepStatuses(prev => ({ ...prev, [d.step]: d.status }))
        addLog(d.log)
      })
      
      eventSource.addEventListener('log', (e) => {
        let logMsg = e.data
        try { logMsg = JSON.parse(e.data) } catch (err) {}
        addLog(logMsg)
      })
      
      eventSource.addEventListener('complete', async (e) => {
        const d = JSON.parse(e.data)
        updatePipelineStatus(p.id, 'done', {
          totalDocs: selectedCol?.files?.length || 0,
          totalChunks: d.chunks || 0,
        })
        await refreshPipelines()
        addLog('Pipeline completed successfully! Ready for chat.')
        setRunning(false)
        setCompleted(true)
        setPipeline(prev => ({ ...prev, status: 'done', id: d.pipelineId }))
        eventSource.close()
      })
      
      eventSource.addEventListener('error', async (e) => {
        if (e.data === undefined) {
          eventSource.close();
          return;
        }
        let errMsg = e.data
        try { errMsg = JSON.parse(e.data) } catch (err) {}
        addLog(`Error: ${errMsg}`)
        await refreshPipelines()
        setRunning(false)
        setErrorState(true)
        eventSource.close()
      })
      
    } catch (err) {
      console.error(err)
      addLog(`Error starting pipeline: ${err.message}`)
      setRunning(false)
      setErrorState(true)
    }
  }

  const getStepStatus = (id) => stepStatuses[id] || STATUS.idle
  const progressPct = completed ? 100 : Math.round((Object.values(stepStatuses).filter(s => s === STATUS.done).length / 6) * 100)

  const CollectionIcon = ({ type }) => {
    if (type === 'url') return <LinkIcon size={16} className="text-emerald-400" />
    if (type === 'pdf') return <FileText size={16} className="text-rose-400" />
    return <Folder size={16} className="text-indigo-400" />
  }

  return (
    <AppLayout title="Pipeline Builder">
      <div className="max-w-7xl mx-auto pb-10">
        {!running && !completed && !errorState ? (
          <motion.div 
            initial={{ opacity: 0, y: 8 }} 
            animate={{ opacity: 1, y: 0 }} 
            className="grid grid-cols-1 lg:grid-cols-3 gap-6"
          >
            {/* Left 2-Cols: Configuration Form */}
            <div className="lg:col-span-2 space-y-6">
              
              <Card variant="default">
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle>
                      <Settings size={18} className="text-indigo-400" />
                      <span>Configure RAG Pipeline</span>
                    </CardTitle>
                    <Button variant="outline" size="sm" icon={Layers} onClick={() => setShowPipelinesDrawer(true)}>
                      View Pipelines ({pipelines.length})
                    </Button>
                  </div>
                  <CardDescription>
                    Select source collections and tweak embedding & vector retrieval parameters
                  </CardDescription>
                </CardHeader>

                <CardContent className="space-y-5">
                  {/* Pipeline Name */}
                  <div>
                    <Label>Pipeline Name</Label>
                    <Input
                      value={pipelineName}
                      onChange={e => setPipelineName(e.target.value)}
                      placeholder="My Premium RAG Pipeline"
                    />
                  </div>

                  {/* Source Collection Selector */}
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <Label className="mb-0">Source Collection</Label>
                      {selectedCol && (
                        <span className="text-xs text-indigo-400 font-medium">
                          Selected: {selectedCol.name} ({selectedCol.files?.length || 0} files)
                        </span>
                      )}
                    </div>

                    <div className="relative flex items-center gap-2">
                      <button 
                        onClick={() => scrollCarousel(-1)} 
                        className="p-1.5 rounded-lg border border-zinc-800 bg-zinc-900 text-zinc-400 hover:text-white shrink-0"
                      >
                        <ChevronLeft size={18} />
                      </button>

                      <div ref={carouselRef} className="flex gap-3 overflow-x-auto no-scrollbar py-1 w-full scroll-smooth">
                        {allCollections.map(c => {
                          const active = selectedColId === c.id
                          return (
                            <div
                              key={c.id}
                              onClick={() => setSelectedColId(c.id)}
                              className={`flex flex-col justify-between min-w-[150px] p-3 rounded-xl border transition-all cursor-pointer ${active ? 'bg-indigo-500/10 border-indigo-500 text-white shadow-lg shadow-indigo-500/10' : 'bg-zinc-950/60 border-zinc-800/80 text-zinc-400 hover:border-zinc-700'}`}
                            >
                              <div className="flex items-center justify-between mb-2">
                                <CollectionIcon type={c.type} />
                                {active && <Check size={14} className="text-indigo-400" />}
                              </div>
                              <div>
                                <h5 className="text-xs font-semibold text-zinc-100 truncate">{c.name}</h5>
                                <span className="text-[10px] text-zinc-500">{c.files?.length || 0} files</span>
                              </div>
                            </div>
                          )
                        })}
                      </div>

                      <button 
                        onClick={() => scrollCarousel(1)} 
                        className="p-1.5 rounded-lg border border-zinc-800 bg-zinc-900 text-zinc-400 hover:text-white shrink-0"
                      >
                        <ChevronRight size={18} />
                      </button>
                    </div>
                  </div>

                  {/* Range Parameters Grid */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
                    <div className="p-3.5 rounded-xl border border-zinc-800/80 bg-zinc-950/40 space-y-2">
                      <div className="flex items-center justify-between">
                        <Label className="mb-0">Chunk Size</Label>
                        <Badge variant="cyan">{chunkSize}</Badge>
                      </div>
                      <input 
                        type="range" 
                        min="200" 
                        max="2000" 
                        step="100" 
                        value={chunkSize} 
                        onChange={e => setChunkSize(+e.target.value)} 
                        className="w-full accent-indigo-500 bg-zinc-800 h-1.5 rounded-lg cursor-pointer" 
                      />
                    </div>

                    <div className="p-3.5 rounded-xl border border-zinc-800/80 bg-zinc-950/40 space-y-2">
                      <div className="flex items-center justify-between">
                        <Label className="mb-0">Chunk Overlap</Label>
                        <Badge variant="warning">{chunkOverlap}</Badge>
                      </div>
                      <input 
                        type="range" 
                        min="0" 
                        max="500" 
                        step="50" 
                        value={chunkOverlap} 
                        onChange={e => setChunkOverlap(+e.target.value)} 
                        className="w-full accent-indigo-500 bg-zinc-800 h-1.5 rounded-lg cursor-pointer" 
                      />
                    </div>

                    <div className="p-3.5 rounded-xl border border-zinc-800/80 bg-zinc-950/40 space-y-2">
                      <div className="flex items-center justify-between">
                        <Label className="mb-0">Top-K Docs</Label>
                        <Badge variant="purple">{topK}</Badge>
                      </div>
                      <input 
                        type="range" 
                        min="1" 
                        max="10" 
                        step="1" 
                        value={topK} 
                        onChange={e => setTopK(+e.target.value)} 
                        className="w-full accent-indigo-500 bg-zinc-800 h-1.5 rounded-lg cursor-pointer" 
                      />
                    </div>
                  </div>

                  {/* Dropdowns Grid */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
                    <div>
                      <Label>Embedding Model</Label>
                      <div className="relative">
                        <Cpu className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500" size={16} />
                        <select 
                          value={embeddingModel} 
                          onChange={e => setEmbeddingModel(e.target.value)}
                          className="w-full pl-9 pr-3 py-2 bg-zinc-900 border border-zinc-800 rounded-lg text-xs font-medium text-zinc-100 focus:border-indigo-500 focus:outline-none"
                        >
                          {EMBEDDING_MODELS.map(m => <option key={m} value={m}>{m}</option>)}
                        </select>
                      </div>
                    </div>

                    <div>
                      <Label>Vector Database</Label>
                      <div className="relative">
                        <Database className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500" size={16} />
                        <select 
                          value={vectorDb} 
                          onChange={e => setVectorDb(e.target.value)}
                          className="w-full pl-9 pr-3 py-2 bg-zinc-900 border border-zinc-800 rounded-lg text-xs font-medium text-zinc-100 focus:border-indigo-500 focus:outline-none"
                        >
                          {VECTOR_DBS.map(m => <option key={m} value={m}>{m}</option>)}
                        </select>
                      </div>
                    </div>

                    <div>
                      <Label>LLM Model</Label>
                      <div className="relative">
                        <Brain className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500" size={16} />
                        <select 
                          value={llmModel} 
                          onChange={e => setLlmModel(e.target.value)}
                          className="w-full pl-9 pr-3 py-2 bg-zinc-900 border border-zinc-800 rounded-lg text-xs font-medium text-zinc-100 focus:border-indigo-500 focus:outline-none"
                        >
                          {availableProviders.length === 0 ? (
                            LLM_MODELS.map(m => <option key={m} value={m}>{m}</option>)
                          ) : (
                            availableProviders.map(p => (
                              <optgroup 
                                key={p.id} 
                                label={`${p.name} ${p.enabled ? '🟢 (Active)' : '🔒 (Key Required)'}`}
                              >
                                {p.models.map(m => (
                                  <option key={m.id} value={m.id} disabled={!p.enabled}>
                                    {m.name} {!p.enabled ? '(Disabled)' : ''}
                                  </option>
                                ))}
                              </optgroup>
                            ))
                          )}
                        </select>
                      </div>
                    </div>
                  </div>

                  <div className="pt-4 border-t border-zinc-800/80">
                    <Button 
                      variant="primary" 
                      size="lg" 
                      className="w-full" 
                      icon={Play}
                      onClick={runPipeline}
                      disabled={!selectedColId}
                    >
                      Start Execution Pipeline
                    </Button>
                  </div>
                </CardContent>
              </Card>

            </div>

            {/* Right 1-Col: Live Architecture Preview */}
            <div className="space-y-6">
              <Card variant="default">
                <CardHeader>
                  <CardTitle>
                    <GitBranch size={18} className="text-cyan-400" />
                    <span>Pipeline Nodes</span>
                  </CardTitle>
                  <CardDescription>Visual execution step flow</CardDescription>
                </CardHeader>

                <CardContent className="space-y-3">
                  {PIPELINE_STEPS_DEF.map((s, i) => {
                    const NodeIcon = s.icon
                    return (
                      <div key={s.id} className="relative">
                        <div className="flex items-center gap-3 p-3 rounded-xl border border-zinc-800/80 bg-zinc-900/40">
                          <div className="flex items-center justify-center h-8 w-8 rounded-lg bg-zinc-800 text-indigo-400 font-semibold text-xs shrink-0">
                            {s.id}
                          </div>
                          <div>
                            <h5 className="text-xs font-semibold text-zinc-200 flex items-center gap-1.5">
                              <NodeIcon size={14} className="text-zinc-400" />
                              {s.title}
                            </h5>
                            <p className="text-[11px] text-zinc-500">{s.desc}</p>
                          </div>
                        </div>
                        {i < PIPELINE_STEPS_DEF.length - 1 && (
                          <div className="w-0.5 h-3 bg-zinc-800 mx-auto my-0.5" />
                        )}
                      </div>
                    )
                  })}
                </CardContent>
              </Card>
            </div>
          </motion.div>
        ) : (
          /* Execution & Live Stream View */
          <motion.div initial={{ opacity: 0, scale: 0.99 }} animate={{ opacity: 1, scale: 1 }} className="space-y-6">
            
            <Card variant="default">
              <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <CardTitle className="text-lg">
                    {pipelineName}
                  </CardTitle>
                  <div className="flex items-center gap-2 mt-1.5 text-xs text-zinc-400">
                    <Badge variant="outline">{selectedCol?.name}</Badge>
                    <span>•</span>
                    <span>{embeddingModel}</span>
                    <span>•</span>
                    <span>{llmModel}</span>
                  </div>
                </div>

                {completed && (
                  <Button 
                    variant="primary" 
                    icon={MessageSquare} 
                    iconRight={ArrowRight}
                    onClick={() => navigate(`/chat/${pipeline?.id}`)}
                  >
                    Open Chat Session
                  </Button>
                )}
              </CardHeader>

              <CardContent className="space-y-6">
                {/* Progress Bar Container */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-zinc-300">
                      {running ? `Processing Stage ${currentStep} of 6` : errorState ? 'Execution Interrupted' : 'Execution Completed'}
                    </span>
                    <span className="font-bold text-indigo-400">{progressPct}%</span>
                  </div>
                  <ProgressBar value={progressPct} variant={errorState ? 'danger' : 'primary'} />
                </div>

                {/* Steps Checklist & Log Viewer */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  
                  {/* Step Checklist */}
                  <div className="space-y-2.5">
                    <h4 className="text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-2">Stage Telemetry</h4>
                    {PIPELINE_STEPS_DEF.map(s => {
                      const status = getStepStatus(s.id)
                      const StepIcon = s.icon
                      return (
                        <div 
                          key={s.id} 
                          className={`flex items-center justify-between p-3 rounded-xl border transition-all ${status === STATUS.running ? 'border-amber-500/30 bg-amber-500/5' : status === STATUS.done ? 'border-emerald-500/30 bg-emerald-500/5' : status === STATUS.error ? 'border-rose-500/30 bg-rose-500/5' : 'border-zinc-800 bg-zinc-950/40'}`}
                        >
                          <div className="flex items-center gap-3">
                            <div className="shrink-0">
                              {status === STATUS.idle && <div className="h-4 w-4 rounded-full border border-zinc-700 bg-zinc-900" />}
                              {status === STATUS.running && <Loader2 size={18} className="animate-spin text-amber-400" />}
                              {status === STATUS.done && <Check size={18} className="text-emerald-400" />}
                              {status === STATUS.error && <X size={18} className="text-rose-400" />}
                            </div>
                            <div>
                              <h5 className="text-xs font-semibold text-zinc-200 flex items-center gap-1.5">
                                <StepIcon size={14} className="text-zinc-400" />
                                {s.title}
                              </h5>
                              <p className="text-[11px] text-zinc-500">{s.desc}</p>
                            </div>
                          </div>

                          <Badge variant={status === STATUS.done ? 'success' : status === STATUS.running ? 'warning' : status === STATUS.error ? 'destructive' : 'outline'}>
                            {status}
                          </Badge>
                        </div>
                      )
                    })}
                  </div>

                  {/* Execution Terminal */}
                  <div className="flex flex-col rounded-xl border border-zinc-800 bg-zinc-950 overflow-hidden">
                    <div className="flex items-center justify-between px-4 py-2.5 border-b border-zinc-800/80 bg-zinc-900/60 text-xs font-mono text-zinc-400">
                      <div className="flex items-center gap-2">
                        <Terminal size={14} className="text-emerald-400" />
                        <span>Execution Stream Log</span>
                      </div>
                      <span className="text-[10px] text-zinc-600">utf-8</span>
                    </div>

                    <div className="p-4 space-y-1.5 font-mono text-xs overflow-y-auto max-h-[320px] text-zinc-300">
                      {logs.map((l, i) => (
                        <div key={i} className="flex gap-2">
                          <span className="text-zinc-500 shrink-0">[{l.time}]</span>
                          <span className="text-zinc-200">{l.msg}</span>
                        </div>
                      ))}
                      {running && (
                        <div className="flex items-center gap-1 text-indigo-400 pt-1">
                          <span className="animate-pulse">_</span>
                        </div>
                      )}
                    </div>
                  </div>

                </div>

                {completed && (
                  <div className="p-5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 flex flex-col sm:flex-row items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <div className="p-2.5 rounded-full bg-emerald-500/20 text-emerald-400">
                        <Check size={24} />
                      </div>
                      <div>
                        <h4 className="text-sm font-bold text-white">Pipeline Execution Succeeded!</h4>
                        <p className="text-xs text-zinc-300">Documents embedded and indexed in ChromaDB vector store.</p>
                      </div>
                    </div>
                    <Button 
                      variant="primary" 
                      icon={MessageSquare} 
                      iconRight={ArrowRight}
                      onClick={() => navigate(`/chat/${pipeline?.id}`)}
                    >
                      Start Chatting
                    </Button>
                  </div>
                )}

              </CardContent>
            </Card>

          </motion.div>
        )}
      </div>

      {/* Drawer: Saved Pipelines */}
      <AnimatePresence>
        {showPipelinesDrawer && (
          <div className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-sm" onClick={() => setShowPipelinesDrawer(false)}>
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 220 }}
              className="w-full max-w-md bg-zinc-900 border-l border-zinc-800 p-6 flex flex-col justify-between h-full shadow-2xl"
              onClick={e => e.stopPropagation()}
            >
              <div>
                <div className="flex items-center justify-between pb-4 border-b border-zinc-800 mb-4">
                  <h3 className="text-base font-semibold text-white flex items-center gap-2">
                    <Layers size={18} className="text-indigo-400" />
                    <span>Pipeline Registry</span>
                  </h3>
                  <button onClick={() => setShowPipelinesDrawer(false)} className="p-1 text-zinc-400 hover:text-white">
                    <X size={18} />
                  </button>
                </div>

                <div className="space-y-3 overflow-y-auto max-h-[calc(100vh-140px)] pr-1">
                  {pipelines.length === 0 ? (
                    <div className="text-center py-10 text-xs text-zinc-500">
                      No pipelines registered yet.
                    </div>
                  ) : (
                    pipelines.map(pipe => (
                      <div key={pipe.id} className="p-3.5 rounded-xl border border-zinc-800 bg-zinc-950/60 space-y-2">
                        <div className="flex items-center justify-between">
                          <h4 className="text-xs font-bold text-zinc-100">{pipe.name}</h4>
                          <Badge variant={pipe.status === 'done' ? 'success' : 'warning'}>{pipe.status}</Badge>
                        </div>
                        <div className="text-[11px] text-zinc-400 space-y-0.5">
                          <div>Collection: {pipe.collectionName}</div>
                          <div>LLM: {pipe.llmModel}</div>
                        </div>

                        <div className="flex items-center justify-end gap-1.5 pt-2 border-t border-zinc-800/60">
                          {pipe.status === 'error' && (
                            <Button variant="ghost" size="sm" icon={Eye} onClick={() => { setShowPipelinesDrawer(false); openErrorModal(pipe) }}>
                              Logs
                            </Button>
                          )}
                          <Button variant="ghost" size="sm" icon={MessageSquare} onClick={() => { setShowPipelinesDrawer(false); navigate(`/chat/${pipe.id}`) }}>
                            Chat
                          </Button>
                          <Button variant="ghost" size="sm" icon={Edit2} onClick={() => { setShowPipelinesDrawer(false); openEditPipelineModal(pipe) }}>
                            Edit
                          </Button>
                          <Button variant="destructive" size="sm" icon={Trash2} onClick={() => { setShowPipelinesDrawer(false); openDeletePipelineModal(pipe) }}>
                            Delete
                          </Button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Edit Pipeline Name Modal */}
      <Modal
        open={editModal.open}
        onClose={closeEditPipelineModal}
        title="Edit Pipeline Name"
        icon={Edit2}
        footer={
          <>
            <Button variant="ghost" onClick={closeEditPipelineModal}>Cancel</Button>
            <Button variant="primary" onClick={confirmEditPipeline}>Save</Button>
          </>
        }
      >
        <div>
          <Label>Pipeline Name</Label>
          <Input 
            value={editModal.name} 
            onChange={e => setEditModal(prev => ({ ...prev, name: e.target.value }))} 
            autoFocus 
          />
        </div>
      </Modal>

      {/* View Error Modal */}
      <Modal
        open={errorModal.open}
        onClose={closeErrorModal}
        title="Error Logs"
        icon={X}
        maxWidth="max-w-xl"
        footer={<Button variant="primary" onClick={closeErrorModal}>Close</Button>}
      >
        <pre className="p-3 rounded-lg bg-zinc-950 border border-zinc-800 text-xs font-mono text-rose-400 overflow-x-auto max-h-64">
          {errorModal.pipeline?.error || 'No detailed error logs recorded.'}
        </pre>
      </Modal>

      {/* Confirm Delete Pipeline Modal */}
      <ConfirmModal
        open={deleteModal.open}
        title="Delete Pipeline"
        message={deleteModal.pipeline ? `Are you sure you want to delete pipeline "${deleteModal.pipeline.name}"?` : ''}
        confirmLabel="Delete"
        cancelLabel="Cancel"
        variant="danger"
        onConfirm={confirmDeletePipeline}
        onCancel={closeDeletePipelineModal}
      />

      {/* Alert Modal */}
      <ConfirmModal
        open={alertModal.open}
        title={alertModal.title}
        message={alertModal.message}
        confirmLabel="OK"
        variant="warning"
        showCancel={false}
        onConfirm={() => setAlertModal({ ...alertModal, open: false })}
      />
    </AppLayout>
  )
}

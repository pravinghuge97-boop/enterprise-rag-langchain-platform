import { useNavigate } from 'react-router-dom'
import { useState, useEffect, useRef } from 'react'
import { useApp } from '../context/AppContext'
import { useAuth } from '../context/AuthContext'
import AppLayout from '../components/AppLayout'
import * as api from '../api'
import { 
  FolderOpen, 
  FileText, 
  GitBranch, 
  Database, 
  Zap, 
  Brain, 
  Search, 
  MessageSquare, 
  BarChart3, 
  Clock, 
  ChevronRight,
  TrendingUp,
  Activity,
  CheckCircle2,
  AlertCircle,
  Plus,
  ArrowUpRight
} from 'lucide-react'
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../components/ui/Card'
import { Button } from '../components/ui/Button'
import { Badge } from '../components/ui/Badge'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '../components/ui/Tabs'
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '../components/ui/Table'
import { Skeleton } from '../components/ui/Skeleton'

const STATS_CONFIG = [
  { icon: FolderOpen, label: 'Collections', color: 'text-indigo-400', bg: 'bg-indigo-500/10', border: 'border-indigo-500/20', key: 'collections', trend: '+12%' },
  { icon: FileText, label: 'Total Files', color: 'text-cyan-400', bg: 'bg-cyan-500/10', border: 'border-cyan-500/20', key: 'files', trend: '+5%' },
  { icon: GitBranch, label: 'Pipelines Run', color: 'text-emerald-400', bg: 'bg-emerald-500/10', border: 'border-emerald-500/20', key: 'pipelines', trend: '+28%' },
  { icon: Database, label: 'Total Chunks', color: 'text-amber-400', bg: 'bg-amber-500/10', border: 'border-amber-500/20', key: 'chunks', trend: '+18%' },
]

const PIPELINE_STEPS = [
  { id: 1, icon: FileText, title: 'Load Docs', desc: 'PDF, TXT, Web URL', badge: 'Input' },
  { id: 2, icon: Zap, title: 'Chunk Text', desc: 'Overlapping Splitter', badge: 'Preprocess' },
  { id: 3, icon: Brain, title: 'Embeddings', desc: 'Vectorization Model', badge: 'AI Model' },
  { id: 4, icon: Database, title: 'Vector Store', desc: 'ChromaDB Index', badge: 'Storage' },
  { id: 5, icon: Search, title: 'Search', desc: 'Cosine Similarity', badge: 'Retrieval' },
  { id: 6, icon: MessageSquare, title: 'Response', desc: 'LLM Generation', badge: 'Output' },
]

function AnimatedNumber({ value, duration = 1200 }) {
  const [count, setCount] = useState(0)
  const prevValueRef = useRef(0)

  useEffect(() => {
    const startValue = prevValueRef.current
    const endValue = value
    const startTime = performance.now()

    const updateCount = (currentTime) => {
      const elapsedTime = currentTime - startTime
      const progress = Math.min(elapsedTime / duration, 1)
      const easeOutQuart = 1 - Math.pow(1 - progress, 4)
      
      const currentVal = startValue + (endValue - startValue) * easeOutQuart
      setCount(Math.floor(currentVal))

      if (progress < 1) {
        requestAnimationFrame(updateCount)
      } else {
        setCount(endValue)
        prevValueRef.current = endValue
      }
    }

    if (startValue !== endValue) {
      requestAnimationFrame(updateCount)
    }
  }, [value, duration])

  return <span>{count.toLocaleString()}</span>
}

export default function DashboardPage() {
  const { collections, pipelines, loading: appLoading } = useApp()
  const { user } = useAuth()
  const navigate = useNavigate()
  
  const [statsValues, setStatsValues] = useState({ collections: 0, files: 0, pipelines: 0, chunks: 0 })
  const [loadingStats, setLoadingStats] = useState(true)
  const [analytics, setAnalytics] = useState(null)
  const [loadingAnalytics, setLoadingAnalytics] = useState(true)
  const [usersAnalytics, setUsersAnalytics] = useState([])
  const [loadingUsersAnalytics, setLoadingUsersAnalytics] = useState(true)
  const [activeTab, setActiveTab] = useState('overview')

  useEffect(() => {
    setLoadingStats(true)
    api.fetchDashboardStats()
      .then(data => { setStatsValues(data); setLoadingStats(false); })
      .catch(err => { console.error(err); setLoadingStats(false); })

    setLoadingAnalytics(true)
    api.fetchAnalytics()
      .then(data => { setAnalytics(data); setLoadingAnalytics(false); })
      .catch(err => { console.error(err); setLoadingAnalytics(false); })

    if (user?.role === 'admin') {
      setLoadingUsersAnalytics(true)
      api.fetchAnalyticsByUser()
        .then(data => { setUsersAnalytics(data); setLoadingUsersAnalytics(false); })
        .catch(err => { console.error(err); setLoadingUsersAnalytics(false); })
    }
  }, [user])

  const isAdmin = user?.role === 'admin'

  return (
    <AppLayout title="Dashboard">
      <div className="space-y-6 max-w-7xl mx-auto pb-10 animate-in fade-in duration-300">
        
        {/* Banner Section */}
        <div className="relative overflow-hidden rounded-2xl border border-indigo-500/20 bg-gradient-to-r from-zinc-900 via-indigo-950/30 to-zinc-900 p-6 sm:p-8 shadow-2xl backdrop-blur-xl">
          <div className="absolute -right-20 -top-20 h-64 w-64 rounded-full bg-indigo-500/10 blur-3xl pointer-events-none" />
          <div className="absolute right-40 -bottom-20 h-64 w-64 rounded-full bg-cyan-500/10 blur-3xl pointer-events-none" />
          
          <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div>
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-indigo-500/10 text-indigo-300 border border-indigo-500/20 mb-3">
                <Activity size={14} className="animate-pulse" />
                <span>Active Workspace</span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
                Welcome back, <span className="gradient-text">{user?.username || 'User'}</span>
              </h1>
              <p className="mt-1 text-sm text-zinc-400 max-w-2xl">
                Monitor your RAG platform performance, manage document collections, and execute intelligent vector retrieval pipelines.
              </p>
            </div>
            
            <div className="flex items-center gap-3">
              <Button variant="outline" size="sm" icon={FolderOpen} onClick={() => navigate('/collections')}>
                Collections
              </Button>
              <Button variant="primary" size="sm" icon={Plus} onClick={() => navigate('/pipeline')}>
                New Pipeline
              </Button>
            </div>
          </div>
        </div>

        {/* Workflow Visualizer Step-Stepper */}
        <Card variant="default">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>
                  <Activity size={18} className="text-indigo-400" />
                  <span>RAG End-to-End Workflow</span>
                </CardTitle>
                <CardDescription>
                  High-performance ingestion and Retrieval-Augmented Generation pipeline execution
                </CardDescription>
              </div>
              <Badge variant="default" className="hidden sm:inline-flex">6 Active Stages</Badge>
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 pt-2">
              {PIPELINE_STEPS.map((step, idx) => {
                const StepIcon = step.icon
                return (
                  <div 
                    key={step.id} 
                    className="relative flex flex-col justify-between p-3.5 rounded-xl border border-zinc-800/80 bg-zinc-900/60 hover:border-indigo-500/30 hover:bg-zinc-800/40 transition-all duration-200 group"
                  >
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center justify-center h-8 w-8 rounded-lg bg-indigo-500/10 text-indigo-400 group-hover:scale-105 transition-transform">
                        <StepIcon size={16} />
                      </div>
                      <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">0{step.id}</span>
                    </div>
                    <div>
                      <h4 className="text-xs font-semibold text-zinc-100 group-hover:text-indigo-300 transition-colors">{step.title}</h4>
                      <p className="text-[11px] text-zinc-400 mt-0.5 leading-tight">{step.desc}</p>
                    </div>
                  </div>
                )
              })}
            </div>
          </CardContent>
        </Card>

        {/* Metric Cards Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {STATS_CONFIG.map((s) => {
            const IconComponent = s.icon
            const val = statsValues[s.key] || 0
            return (
              <Card key={s.key} variant="default" hover className="relative overflow-hidden">
                <CardContent className="p-5">
                  <div className="flex items-center justify-between">
                    <div className={`p-2.5 rounded-xl ${s.bg} ${s.color} border ${s.border}`}>
                      <IconComponent size={20} />
                    </div>
                    <div className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-md">
                      <TrendingUp size={12} />
                      <span>{s.trend}</span>
                    </div>
                  </div>
                  <div className="mt-4">
                    <div className="text-2xl font-bold tracking-tight text-white">
                      {loadingStats ? (
                        <Skeleton className="h-8 w-20" />
                      ) : (
                        <AnimatedNumber value={val} />
                      )}
                    </div>
                    <p className="text-xs font-medium text-zinc-400 mt-1">{s.label}</p>
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>

        {/* Usage Analytics Section */}
        <Card variant="default">
          <CardHeader>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <CardTitle>
                  <BarChart3 size={18} className="text-cyan-400" />
                  <span>{isAdmin ? 'System Usage Analytics' : 'My RAG Usage'}</span>
                </CardTitle>
                <CardDescription>
                  Query confidence scores, latency telemetry, and system usage metrics
                </CardDescription>
              </div>

              {isAdmin && (
                <Tabs value={activeTab} onValueChange={setActiveTab}>
                  <TabsList>
                    <TabsTrigger value="overview">Overview</TabsTrigger>
                    <TabsTrigger value="by-user">Per User</TabsTrigger>
                  </TabsList>
                </Tabs>
              )}
            </div>
          </CardHeader>

          <CardContent>
            {activeTab === 'overview' || !isAdmin ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="p-4 rounded-xl border border-zinc-800/80 bg-zinc-900/50 flex items-start gap-3">
                  <div className="p-2 rounded-lg bg-indigo-500/10 text-indigo-400 shrink-0">
                    <MessageSquare size={18} />
                  </div>
                  <div>
                    <span className="text-xs text-zinc-400 font-medium block">Total Queries</span>
                    <span className="text-xl font-bold text-white mt-1 block">
                      {loadingAnalytics ? <Skeleton className="h-6 w-16" /> : <AnimatedNumber value={analytics?.total_queries ?? 0} />}
                    </span>
                  </div>
                </div>

                <div className="p-4 rounded-xl border border-zinc-800/80 bg-zinc-900/50 flex items-start gap-3">
                  <div className="p-2 rounded-lg bg-emerald-500/10 text-emerald-400 shrink-0">
                    <CheckCircle2 size={18} />
                  </div>
                  <div>
                    <span className="text-xs text-zinc-400 font-medium block">Avg Confidence</span>
                    <span className="text-xl font-bold text-white mt-1 block">
                      {loadingAnalytics ? <Skeleton className="h-6 w-16" /> : `${(analytics?.avg_confidence * 100 || 0).toFixed(1)}%`}
                    </span>
                  </div>
                </div>

                <div className="p-4 rounded-xl border border-zinc-800/80 bg-zinc-900/50 flex items-start gap-3">
                  <div className="p-2 rounded-lg bg-cyan-500/10 text-cyan-400 shrink-0">
                    <Clock size={18} />
                  </div>
                  <div>
                    <span className="text-xs text-zinc-400 font-medium block">Avg Response Time</span>
                    <span className="text-xl font-bold text-white mt-1 block">
                      {loadingAnalytics ? <Skeleton className="h-6 w-16" /> : `${(analytics?.avg_response_time || 0).toFixed(0)}ms`}
                    </span>
                  </div>
                </div>

                <div className="p-4 rounded-xl border border-zinc-800/80 bg-zinc-900/50 flex items-start gap-3">
                  <div className="p-2 rounded-lg bg-amber-500/10 text-amber-400 shrink-0">
                    <AlertCircle size={18} />
                  </div>
                  <div>
                    <span className="text-xs text-zinc-400 font-medium block">Low Confidence</span>
                    <span className="text-xl font-bold text-white mt-1 block">
                      {loadingAnalytics ? <Skeleton className="h-6 w-16" /> : <AnimatedNumber value={analytics?.low_confidence_queries ?? 0} />}
                    </span>
                  </div>
                </div>
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>User</TableHead>
                    <TableHead>Email</TableHead>
                    <TableHead className="text-right">Queries</TableHead>
                    <TableHead className="text-right">Avg Confidence</TableHead>
                    <TableHead className="text-right">Avg Latency</TableHead>
                    <TableHead className="text-right">Low Conf</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {loadingUsersAnalytics ? (
                    Array.from({ length: 3 }).map((_, i) => (
                      <TableRow key={i}>
                        <TableCell><Skeleton className="h-4 w-24" /></TableCell>
                        <TableCell><Skeleton className="h-4 w-32" /></TableCell>
                        <TableCell className="text-right"><Skeleton className="h-4 w-12 ml-auto" /></TableCell>
                        <TableCell className="text-right"><Skeleton className="h-4 w-16 ml-auto" /></TableCell>
                        <TableCell className="text-right"><Skeleton className="h-4 w-16 ml-auto" /></TableCell>
                        <TableCell className="text-right"><Skeleton className="h-4 w-12 ml-auto" /></TableCell>
                      </TableRow>
                    ))
                  ) : usersAnalytics.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={6} className="text-center py-6 text-zinc-400">
                        No user analytics found.
                      </TableCell>
                    </TableRow>
                  ) : (
                    usersAnalytics.map((u, i) => (
                      <TableRow key={i}>
                        <TableCell className="font-semibold text-zinc-200">{u.username}</TableCell>
                        <TableCell className="text-zinc-400">{u.email}</TableCell>
                        <TableCell className="text-right font-bold text-white">{u.total_queries}</TableCell>
                        <TableCell className="text-right">
                          <Badge variant="cyan">{(u.avg_confidence * 100).toFixed(1)}%</Badge>
                        </TableCell>
                        <TableCell className="text-right text-zinc-300">{u.avg_response_time.toFixed(0)}ms</TableCell>
                        <TableCell className="text-right text-amber-400 font-semibold">{u.low_confidence_queries}</TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>

        {/* 2-Column Section: Recent Collections & Recent Pipelines */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          
          {/* Recent Collections */}
          <Card variant="default">
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>
                  <FolderOpen size={18} className="text-indigo-400" />
                  <span>Recent Collections</span>
                </CardTitle>
              </div>
              <Button variant="ghost" size="sm" iconRight={ChevronRight} onClick={() => navigate('/collections')}>
                View all
              </Button>
            </CardHeader>
            <CardContent>
              {appLoading ? (
                <div className="space-y-3">
                  <Skeleton className="h-14 w-full rounded-xl" />
                  <Skeleton className="h-14 w-full rounded-xl" />
                </div>
              ) : collections.length === 0 ? (
                <div className="text-center py-8 border border-dashed border-zinc-800 rounded-xl bg-zinc-900/30">
                  <FolderOpen size={36} className="mx-auto text-zinc-500 mb-2" />
                  <p className="text-xs text-zinc-400">No collections created yet.</p>
                  <Button variant="primary" size="sm" className="mt-3" onClick={() => navigate('/collections')}>
                    Create Collection
                  </Button>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {collections.slice(0, 3).map(c => (
                    <div 
                      key={c.id} 
                      onClick={() => navigate(`/collections/${c.id}`)}
                      className="flex items-center justify-between p-3.5 rounded-xl border border-zinc-800/80 bg-zinc-900/50 hover:bg-zinc-800/40 hover:border-zinc-700 transition-all cursor-pointer group"
                    >
                      <div className="flex items-center gap-3">
                        <div className="p-2 rounded-lg bg-indigo-500/10 text-indigo-400 group-hover:scale-105 transition-transform">
                          <FolderOpen size={18} />
                        </div>
                        <div>
                          <h4 className="text-sm font-semibold text-zinc-100 group-hover:text-indigo-300 transition-colors">{c.name}</h4>
                          <span className="text-xs text-zinc-400">{c.files?.length || 0} files · {c.createdAt || 'Just now'}</span>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge variant="outline">{c.type || 'local'}</Badge>
                        <ArrowUpRight size={16} className="text-zinc-500 group-hover:text-zinc-300 transition-colors" />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Recent Pipelines */}
          <Card variant="default">
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>
                  <GitBranch size={18} className="text-cyan-400" />
                  <span>Recent Pipelines</span>
                </CardTitle>
              </div>
              <Button variant="ghost" size="sm" iconRight={ChevronRight} onClick={() => navigate('/pipeline')}>
                New Pipeline
              </Button>
            </CardHeader>
            <CardContent>
              {appLoading ? (
                <div className="space-y-3">
                  <Skeleton className="h-14 w-full rounded-xl" />
                  <Skeleton className="h-14 w-full rounded-xl" />
                </div>
              ) : pipelines.length === 0 ? (
                <div className="text-center py-8 border border-dashed border-zinc-800 rounded-xl bg-zinc-900/30">
                  <GitBranch size={36} className="mx-auto text-zinc-500 mb-2" />
                  <p className="text-xs text-zinc-400">No pipelines created yet.</p>
                  <Button variant="primary" size="sm" className="mt-3" onClick={() => navigate('/pipeline')}>
                    Build Pipeline
                  </Button>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {pipelines.slice(0, 3).map(p => (
                    <div 
                      key={p.id} 
                      className="flex items-center justify-between p-3.5 rounded-xl border border-zinc-800/80 bg-zinc-900/50"
                    >
                      <div className="flex items-center gap-3">
                        <div className={`h-2.5 w-2.5 rounded-full shrink-0 ${p.status === 'done' ? 'bg-emerald-400 shadow-sm shadow-emerald-500/50' : p.status === 'running' ? 'bg-amber-400 animate-pulse' : 'bg-zinc-600'}`} />
                        <div>
                          <h4 className="text-sm font-semibold text-zinc-100">{p.name}</h4>
                          <span className="text-xs text-zinc-400">{p.collectionName} · {p.embeddingModel}</span>
                        </div>
                      </div>
                      
                      {p.status === 'done' ? (
                        <Button 
                          variant="secondary" 
                          size="sm" 
                          icon={MessageSquare}
                          onClick={() => navigate(`/chat/${p.id}`)}
                        >
                          Chat
                        </Button>
                      ) : (
                        <Badge variant={p.status === 'running' ? 'warning' : 'outline'}>
                          {p.status}
                        </Badge>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

        </div>

      </div>
    </AppLayout>
  )
}

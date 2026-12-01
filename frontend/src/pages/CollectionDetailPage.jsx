import { useState, useRef, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useApp } from '../context/AppContext'
import AppLayout from '../components/AppLayout'
import ConfirmModal from '../components/ConfirmModal'
import * as api from '../api'
import { 
  FileText, Globe, FolderUp, X, Plus, Trash2, 
  Wrench, Grid3x3, List, ArrowLeft, RefreshCw,
  Cloud, ExternalLink, Check, AlertCircle, Loader2,
  ChevronDown, MoveRight, Search, FolderOpen, Video,
  Eye, Copy, Download, MessageSquare, Hash, Key, CheckCircle2
} from 'lucide-react'
import './CollectionDetailPage.css'


const GoogleDriveIcon = ({ size = 32, className = '' }) => (
  <svg width={size} height={size} viewBox="0 0 87.3 78" fill="none" className={className} xmlns="http://www.w3.org/2000/svg">
    <path d="M28.6 0L0 49.4l14.3 24.7 28.6-49.4L28.6 0z" fill="#FFBA00"/>
    <path d="M58.7 0H28.6l28.6 49.4h30.1L58.7 0z" fill="#2684FC"/>
    <path d="M14.3 74.1h58.7L87.3 49.4H28.6L14.3 74.1z" fill="#00AC47"/>
  </svg>
)

const SlackIcon = ({ size = 32, className = '' }) => (
  <svg width={size} height={size} viewBox="0 0 127 127" fill="none" className={className} xmlns="http://www.w3.org/2000/svg">
    <path d="M27.35 79.72c0 7.54-6.13 13.66-13.68 13.66A13.68 13.68 0 0 1 0 79.72c0-7.55 6.13-13.68 13.67-13.68h13.68v13.68zm6.85 0c0-7.55 6.13-13.68 13.67-13.68 7.55 0 13.68 6.13 13.68 13.68v34.19c0 7.55-6.13 13.68-13.68 13.68a13.68 13.68 0 0 1-13.67-13.68V79.72z" fill="#E01E5A"/>
    <path d="M47.87 27.35c-7.55 0-13.68-6.13-13.68-13.68A13.68 13.68 0 0 1 47.87 0c7.55 0 13.68 6.13 13.68 13.67v13.68H47.87zm0 6.85c7.55 0 13.68 6.13 13.68 13.67 0 7.55-6.13 13.68-13.68 13.68H13.67A13.68 13.68 0 0 1 0 47.87c0-7.54 6.13-13.67 13.67-13.67h34.2z" fill="#36C5F0"/>
    <path d="M99.65 47.87c0-7.55 6.13-13.68 13.68-13.68A13.68 13.68 0 0 1 127 47.87c0 7.55-6.13 13.68-13.67 13.68H99.65V47.87zm-6.85 0c0 7.55-6.13 13.68-13.67 13.68-7.55 0-13.68-6.13-13.68-13.68V13.67A13.68 13.68 0 0 1 79.13 0c7.55 0 13.68 6.13 13.67 13.67v34.2z" fill="#2EB67D"/>
    <path d="M79.13 99.65c7.55 0 13.68 6.13 13.68 13.68A13.68 13.68 0 0 1 79.13 127c-7.55 0-13.68-6.13-13.68-13.67V99.65h13.68zm0-6.85c-7.55 0-13.68-6.13-13.68-13.67 0-7.55 6.13-13.68 13.68-13.68h34.2A13.68 13.68 0 0 1 127 79.13c0 7.54-6.13 13.67-13.67 13.67h-34.2z" fill="#ECB22E"/>
  </svg>
)

const WhatsAppIcon = ({ size = 32, className = '' }) => (
  <svg width={size} height={size} viewBox="0 0 32 32" fill="none" className={className} xmlns="http://www.w3.org/2000/svg">
    <path d="M16 2a13.9 13.9 0 00-12 20.9L2 30l7.3-1.9A13.9 13.9 0 1016 2zm0 25.4a11.5 11.5 0 01-5.9-1.6l-.4-.2-4.4 1.1 1.2-4.3-.3-.5a11.5 11.5 0 119.8 5.5z" fill="#25D366"/>
    <path d="M22.3 18.7c-.3-.2-2-1-2.3-1.1-.3-.1-.5-.2-.7.2s-.8 1-1 1.2c-.2.2-.4.2-.7.1a8.9 8.9 0 01-2.6-1.6 9.8 9.8 0 01-1.8-2.3c-.2-.3 0-.5.1-.6l.5-.6c.1-.2.2-.3.3-.5.1-.2 0-.4 0-.5l-1-2.4c-.3-.7-.6-.6-.8-.6h-.7c-.2 0-.7.1-1 .4a4.3 4.3 0 00-1.4 3.2c0 1.9 1.4 3.7 1.6 4a12.7 12.7 0 004.9 4.3c.7.3 1.2.5 1.7.6.7.2 1.4.2 1.9.1.6-.1 2-.8 2.3-1.6.3-.8.3-1.5.2-1.6 0-.2-.3-.3-.6-.5z" fill="#25D366"/>
  </svg>
)

const GitHubIcon = ({ size = 32, className = '' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} xmlns="http://www.w3.org/2000/svg">
    <path fillRule="evenodd" clipRule="evenodd" d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z" fill="#F0F6FC"/>
  </svg>
)

const NotionIcon = ({ size = 32, className = '' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} xmlns="http://www.w3.org/2000/svg">
    <path d="M4.459 4.208c.746.606 1.026.56 2.424.466l11.467-.7c.326 0 .046-.28-.047-.326L16.27 2.156c-.466-.373-.933-.56-1.725-.466L3.294 2.622c-.373.047-.466.233-.28.42l1.445 1.166zm.7 3.31v14.41c0 .653.28 1.026 1.026 1.072l12.727.746c.653 0 .98-.28.98-.98V8.37c0-.513-.187-.84-.746-.886L5.859 6.632c-.513 0-.7.233-.7.886zm11.701 12.353c-.326.047-.56-.14-.56-.513v-7.132c0-.373.14-.513.56-.56l1.212-.047c.326-.047.513.14.513.513v7.178c0 .326-.14.56-.513.606l-1.212-.045zM7.07 9.862c0-.326.14-.56.513-.56l5.22-.326c.42 0 .606.187.606.513v.84c0 .373-.187.513-.56.56l-3.356.233v7.738c0 .326-.187.513-.56.513h-.98c-.373 0-.513-.187-.513-.513V11.26L7.07 11.4v-1.538z" fill="#FFFFFF"/>
  </svg>
)

const ConfluenceIcon = ({ size = 32, className = '' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} xmlns="http://www.w3.org/2000/svg">
    <path d="M2.378 17.65c-.297.35-.55.73-.746 1.137l-.099.247c-.037.114-.068.229-.099.343-.076.336.099.694.405.83.137.062.29.094.443.094.214 0 .428-.061.61-.19l4.914-3.483a.908.908 0 01.908 0l4.914 3.483c.183.129.397.19.61.19.153 0 .306-.032.443-.094.306-.136.48-.494.405-.83l-.099-.343a4.67 4.67 0 00-.746-1.137l-7.25-8.56c-.297-.35-.77-.35-1.068 0l-7.25 8.56z" fill="#0052CC"/>
    <path d="M12.001 6.35c.297-.35.77-.35 1.068 0l7.25 8.56c.297.35.55.73.746 1.137l.099.247c.037.114.068.229.099.343.076.336-.099.694-.405.83a.987.987 0 01-.443.094c-.214 0-.428-.061-.61-.19l-4.914-3.483a.908.908 0 00-.908 0l-4.914 3.483c-.183.129-.397.19-.61.19a.987.987 0 01-.443-.094c-.306-.136-.48-.494-.405-.83l.099-.343c.196-.407.449-.787.746-1.137l7.25-8.56z" fill="#0052CC"/>
  </svg>
)

const SharePointIcon = ({ size = 32, className = '' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} xmlns="http://www.w3.org/2000/svg">
    <circle cx="14.5" cy="8.5" r="5.5" fill="#0364B8"/>
    <circle cx="9.5" cy="15.5" r="5.5" fill="#0078D4"/>
    <circle cx="16.5" cy="15.5" r="4.5" fill="#1490DF"/>
  </svg>
)

const JiraIcon = ({ size = 32, className = '' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} xmlns="http://www.w3.org/2000/svg">
    <path d="M11.53 2c0 2.4-1.97 4.35-4.4 4.35H2.76c0 2.4 1.97 4.35 4.4 4.35h4.37c2.43 0 4.4-1.95 4.4-4.35V2h-4.4z" fill="#2684FF"/>
    <path d="M21.24 11.7c0 2.4-1.97 4.35-4.4 4.35h-4.37c0 2.4 1.97 4.35 4.4 4.35h4.37c2.43 0 4.4-1.95 4.4-4.35v-4.35h-4.4z" fill="#0052CC"/>
    <path d="M16.38 6.85c0 2.4-1.97 4.35-4.4 4.35H7.61c0 2.4 1.97 4.35 4.4 4.35h4.37c2.43 0 4.4-1.95 4.4-4.35V6.85h-4.4z" fill="#2684FF"/>
  </svg>
)

const DropboxIcon = ({ size = 32, className = '' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} xmlns="http://www.w3.org/2000/svg">
    <path d="M6 3.5L12 7.5L6 11.5L0 7.5L6 3.5Z" fill="#0061FF"/>
    <path d="M18 3.5L24 7.5L18 11.5L12 7.5L18 3.5Z" fill="#0061FF"/>
    <path d="M0 15.5L6 11.5L12 15.5L6 19.5L0 15.5Z" fill="#0061FF"/>
    <path d="M24 15.5L18 11.5L12 15.5L18 19.5L24 15.5Z" fill="#0061FF"/>
    <path d="M6 19.5L12 15.5L18 19.5L12 23.5L6 19.5Z" fill="#0061FF"/>
  </svg>
)

const GmailIcon = ({ size = 32, className = '' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} xmlns="http://www.w3.org/2000/svg">
    <path d="M22 6C22 4.9 21.1 4 20 4H4C2.9 4 2 4.9 2 6V18C2 19.1 2.9 20 4 20H20C21.1 20 22 19.1 22 18V6ZM20 6L12 11L4 6H20ZM20 18H4V8L12 13L20 8V18Z" fill="#EA4335"/>
  </svg>
)

const FILE_ICONS = {
  pdf: <FileText size={18} className="icon-pdf" />,
  txt: <FileText size={18} className="icon-txt" />,
  url: <Globe size={18} className="icon-url" />,
  video: <Video size={18} className="icon-video" />,
  default: <FileText size={18} className="icon-default" />
}
const FILE_BADGES = { pdf: 'badge-pdf', txt: 'badge-txt', url: 'badge-url', video: 'badge-video' }

export default function CollectionDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { collections = [], getCollection, refreshCollections } = useApp()
  const collection = getCollection(id)

  const [showAddMenu, setShowAddMenu] = useState(false)
  const [showUrlModal, setShowUrlModal] = useState(false)
  const [newUrl, setNewUrl] = useState('')
  const [view, setView] = useState('grid') // 'grid' | 'list'
  const [uploading, setUploading] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(null)
  
  const fileInputRef = useRef()
  const videoInputRef = useRef()
  const folderInputRef = useRef()
  const oauthPopupRef = useRef(null)

  // File viewer state
  const [viewingFile, setViewingFile] = useState(null)
  const [viewingContent, setViewingContent] = useState('')
  const [loadingContent, setLoadingContent] = useState(false)
  const [contentSearch, setContentSearch] = useState('')
  const [copiedContent, setCopiedContent] = useState(false)

  // Move file state
  const [showMoveModal, setShowMoveModal] = useState(false)
  const [moveTarget, setMoveTarget] = useState(null)   // { fileId, fileName }
  const [moveSearch, setMoveSearch] = useState('')
  const [moving, setMoving] = useState(false)
  const [moveError, setMoveError] = useState('')

  const [showConnectorModal, setShowConnectorModal] = useState(false)
  const [connectorStep, setConnectorStep] = useState(1)
  const [selectedProvider, setSelectedProvider] = useState('google-drive')
  const [folders, setFolders] = useState([])
  const [selectedFolderId, setSelectedFolderId] = useState('')
  const [folderFiles, setFolderFiles] = useState([])
  const [selectedFileIds, setSelectedFileIds] = useState([])
  const [loadingFolders, setLoadingFolders] = useState(false)
  const [loadingFiles, setLoadingFiles] = useState(false)
  const [syncing, setSyncing] = useState(false)

  // Slack state
  const [slackChannels, setSlackChannels] = useState([])
  const [selectedSlackChannelIds, setSelectedSlackChannelIds] = useState([])
  const [slackSearch, setSlackSearch] = useState('')
  const [slackWorkspaces, setSlackWorkspaces] = useState([])
  const [syncingSlack, setSyncingSlack] = useState(false)

  const loadSlackWorkspaces = async () => {
    try {
      const data = await api.fetchSlackWorkspaces()
      setSlackWorkspaces(data)
    } catch (err) {
      console.error(err)
    }
  }

  const handleSyncAllSlackData = async (workspaceId = null) => {
    setSyncingSlack(true)
    try {
      const res = await api.syncAllSlackData(collection.id, workspaceId)
      console.log('Slack Sync log:', res.pipeline_log)
      await refreshCollections()
      
      // Show change summary
      const summary = []
      if (res.pipeline_log) summary.push(...res.pipeline_log)
      if (res.files_updated !== undefined) summary.push(`${res.files_updated} channel files updated`)
      if (res.files_unchanged !== undefined) summary.push(`${res.files_unchanged} channel files unchanged`)
      
      alert(`✅ Slack Data Sync Completed!\n\n${summary.length ? summary.join('\n') : 'All data synced successfully.'}\n\n💡 Run Pipeline to index the synced data for RAG queries.`)
    } catch (err) {
      console.error(err)
      alert(`❌ Slack Sync Failed: ${err.message}`)
    } finally {
      setSyncingSlack(false)
    }
  }

  const handleDeleteSlackWorkspace = async (workspaceId) => {
    if (!window.confirm('Disconnect this Slack workspace?')) return
    try {
      await api.deleteSlackWorkspace(workspaceId)
      setSlackWorkspaces(prev => prev.filter(w => w.workspace_id !== workspaceId))
      fetchConnectorStatuses()
    } catch (err) {
      console.error(err)
    }
  }

  // WhatsApp state
  const [whatsappGroups, setWhatsappGroups] = useState([])
  const [selectedWhatsAppGroupIds, setSelectedWhatsAppGroupIds] = useState([])
  const [whatsappSearch, setWhatsappSearch] = useState('')

  // GitHub state
  const [githubRepos, setGithubRepos] = useState([])
  const [selectedGitHubRepoNames, setSelectedGitHubRepoNames] = useState([])
  const [githubSearch, setGithubSearch] = useState('')

  // Notion state
  const [notionPages, setNotionPages] = useState([])
  const [selectedNotionPageIds, setSelectedNotionPageIds] = useState([])
  const [notionSearch, setNotionSearch] = useState('')

  // Confluence state
  const [confluenceSpaces, setConfluenceSpaces] = useState([])
  const [selectedConfluenceSpaceKeys, setSelectedConfluenceSpaceKeys] = useState([])
  const [confluenceSearch, setConfluenceSearch] = useState('')

  // SharePoint state
  const [sharepointFolders, setSharepointFolders] = useState([])
  const [selectedSharePointFolderIds, setSelectedSharePointFolderIds] = useState([])
  const [sharepointSearch, setSharepointSearch] = useState('')

  // Jira state
  const [jiraProjects, setJiraProjects] = useState([])
  const [selectedJiraProjectKeys, setSelectedJiraProjectKeys] = useState([])
  const [jiraSearch, setJiraSearch] = useState('')

  // Dropbox state
  const [dropboxFolders, setDropboxFolders] = useState([])
  const [selectedDropboxFolderIds, setSelectedDropboxFolderIds] = useState([])
  const [dropboxSearch, setDropboxSearch] = useState('')

  // Gmail state
  const [gmailLabels, setGmailLabels] = useState([])
  const [selectedGmailLabelIds, setSelectedGmailLabelIds] = useState([])
  const [gmailSearch, setGmailSearch] = useState('')

  // Credential status & configuration drawer state
  const [connectorStatuses, setConnectorStatuses] = useState({})
  const [showCredDrawer, setShowCredDrawer] = useState(false)
  const [credTokenInput, setCredTokenInput] = useState('')
  const [credDomainInput, setCredDomainInput] = useState('')
  const [credEmailInput, setCredEmailInput] = useState('')
  const [credSaving, setCredSaving] = useState(false)
  const [credMsg, setCredMsg] = useState('')

  const loadConnectorStatuses = async () => {
    try {
      const data = await api.fetchConnectorCredentialsStatus()
      setConnectorStatuses(data || {})
    } catch (err) {
      console.error(err)
    }
  }

  useEffect(() => {
    if (showConnectorModal) {
      loadConnectorStatuses()
    }
  }, [showConnectorModal])

  const handleSaveCredentials = async (providerKey) => {
    if (!credTokenInput.trim()) return
    setCredSaving(true)
    setCredMsg('')
    try {
      const extraData = {}
      if (credDomainInput.trim()) extraData.domain = credDomainInput.trim()
      if (credEmailInput.trim()) extraData.email = credEmailInput.trim()

      await api.saveConnectorCredentials(providerKey, credTokenInput.trim(), extraData)
      setCredMsg('✅ Credentials encrypted & saved! Fetching live data...')
      await loadConnectorStatuses()
      setCredTokenInput('')
      
      if (providerKey === 'slack') fetchSlackChannels()
      else if (providerKey === 'whatsapp') fetchWhatsAppGroups()
      else if (providerKey === 'github') fetchGitHubRepos()
      else if (providerKey === 'notion') fetchNotionPages()
      else if (providerKey === 'confluence') fetchConfluenceSpaces()
      else if (providerKey === 'sharepoint') fetchSharePointFolders()
      else if (providerKey === 'jira') fetchJiraProjects()
      else if (providerKey === 'dropbox') fetchDropboxFolders()
      else if (providerKey === 'gmail') fetchGmailThreads()
      
      setTimeout(() => setCredMsg(''), 3000)
    } catch (err) {
      setCredMsg(`❌ Error: ${err.message}`)
    } finally {
      setCredSaving(false)
    }
  }

  const handleDisconnectCredentials = async (providerKey) => {
    try {
      await api.deleteConnectorCredentials(providerKey)
      await loadConnectorStatuses()
      setCredMsg('Account disconnected.')
      setTimeout(() => setCredMsg(''), 2000)
    } catch (err) {
      console.error(err)
    }
  }

  const renderCredVaultBanner = (providerKey, providerTitle) => {
    const status = connectorStatuses[providerKey] || {}
    const isConnected = status.connected

    return (
      <div className="cred-vault-banner mb-3">
        <div className="cred-vault-header">
          <div className="cred-vault-status">
            <span className={`status-dot ${isConnected ? 'dot-online' : 'dot-offline'}`} />
            <div className="cred-vault-title-wrap">
              <span className="cred-vault-title-text">
                {isConnected ? `${providerTitle} Connected` : `${providerTitle} Authentication Required`}
              </span>
              <span className="cred-vault-meta">
                {isConnected ? (
                  `Vault Mask: ${status.masked || 'Active'} (${status.source === 'user_encrypted_vault' ? 'Encrypted User Vault' : 'Environment Token'})`
                ) : (
                  'Connect live API token / account below'
                )}
              </span>
            </div>
          </div>
          <div className="cred-vault-actions">
            <button
              className="btn btn-ghost btn-xs btn-with-icon"
              onClick={() => {
                setShowCredDrawer(!showCredDrawer)
                setCredMsg('')
              }}
            >
              <Key size={12} />
              <span>{showCredDrawer ? 'Close Settings' : 'Configure API Key / Token'}</span>
            </button>
            {isConnected && status.source === 'user_encrypted_vault' && (
              <button
                className="btn btn-ghost btn-xs text-red"
                onClick={() => handleDisconnectCredentials(providerKey)}
              >
                Disconnect
              </button>
            )}
          </div>
        </div>

        {showCredDrawer && (
          <div className="cred-drawer-body mt-3">
            <div className="cred-drawer-grid">
              <div className="form-group-block mb-2">
                <label className="form-label-styled">API Token / Access Key:</label>
                <input
                  type="password"
                  className="form-input-styled"
                  placeholder="Paste API Bot Token / User Access Token / Secret..."
                  value={credTokenInput}
                  onChange={(e) => setCredTokenInput(e.target.value)}
                />
              </div>

              {(providerKey === 'confluence' || providerKey === 'jira') && (
                <>
                  <div className="form-group-block mb-2">
                    <label className="form-label-styled">Workspace Domain (e.g. acme.atlassian.net):</label>
                    <input
                      type="text"
                      className="form-input-styled"
                      placeholder="company.atlassian.net"
                      value={credDomainInput}
                      onChange={(e) => setCredDomainInput(e.target.value)}
                    />
                  </div>
                  <div className="form-group-block mb-2">
                    <label className="form-label-styled">Account Email:</label>
                    <input
                      type="email"
                      className="form-input-styled"
                      placeholder="admin@company.com"
                      value={credEmailInput}
                      onChange={(e) => setCredEmailInput(e.target.value)}
                    />
                  </div>
                </>
              )}
            </div>

            <div className="cred-drawer-footer mt-2">
              {credMsg && <span className="cred-drawer-msg">{credMsg}</span>}
              <button
                className="btn btn-primary btn-sm btn-with-icon"
                onClick={() => handleSaveCredentials(providerKey)}
                disabled={!credTokenInput.trim() || credSaving}
              >
                {credSaving ? <Loader2 size={14} className="animate-spin" /> : <CheckCircle2 size={14} />}
                <span>Save & Connect Live Account</span>
              </button>
            </div>
          </div>
        )}
      </div>
    )
  }
  const renderProviderStatusBadge = (providerKey) => {
    const status = connectorStatuses[providerKey] || {}
    if (status.connected) {
      return (
        <span className="badge-connected">
          <span className="dot-online-sm" /> Connected
        </span>
      )
    }
    return (
      <span className="badge-auth-needed">
        🔑 Configure Key
      </span>
    )
  }

  const handleViewFile = async (fileObj) => {
    setViewingFile(fileObj)
    setViewingContent('')
    setLoadingContent(true)
    setContentSearch('')
    setCopiedContent(false)
    try {
      const res = await api.getFileContent(collection.id, fileObj.id)
      setViewingContent(res.content || 'No content found.')
    } catch (err) {
      console.error(err)
      setViewingContent('Failed to load file content.')
    } finally {
      setLoadingContent(false)
    }
  }

  const handleCopyContent = () => {
    if (!viewingContent) return
    navigator.clipboard.writeText(viewingContent)
    setCopiedContent(true)
    setTimeout(() => setCopiedContent(false), 2000)
  }

  const handleDownloadContent = () => {
    if (!viewingContent || !viewingFile) return
    const blob = new Blob([viewingContent], { type: 'text/plain;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = viewingFile.name.endsWith('.txt') ? viewingFile.name : `${viewingFile.name}.txt`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
  }



  useEffect(() => {
    let interval;
    const hasPendingOrSyncing = collection?.files.some(f => f.status === 'pending' || f.status === 'syncing');
    if (hasPendingOrSyncing) {
      interval = setInterval(() => {
        refreshCollections();
      }, 3000);
    }
    return () => clearInterval(interval);
  }, [collection, refreshCollections]);

  if (!collection) return (
    <AppLayout title="Collection Not Found">
      <div className="coldet-not-found">
        <AlertCircle size={48} className="text-text-3 mb-4" />
        <h2>Collection not found</h2>
        <button className="btn btn-ghost mt-4 btn-with-icon" onClick={() => navigate('/collections')}>
          <ArrowLeft size={16} /> Back to Collections
        </button>
      </div>
    </AppLayout>
  )

  const displayedFiles = collection.files

  const handleConnectSource = () => {
    setShowConnectorModal(true)
    setConnectorStep(1)
  }

  const handleSelectProvider = async (provider) => {
    setSelectedProvider(provider)
    if (provider === 'google-drive') {
      setConnectorStep(2)
      setLoadingFolders(true)
      try {
        const data = await api.fetchGoogleDriveFolders()
        setFolders(data)
        setConnectorStep(3)
      } catch (err) {
        setConnectorStep(2)
      } finally {
        setLoadingFolders(false)
      }
    } else if (provider === 'slack') {
      setConnectorStep(10)
      setLoadingFolders(true)
      loadSlackWorkspaces()
      try {
        const data = await api.fetchSlackChannels()
        setSlackChannels(data)
        setSelectedSlackChannelIds(data.map(c => c.id))
        setConnectorStep(11)
      } catch (err) {
        setConnectorStep(10)
      } finally {
        setLoadingFolders(false)
      }
    } else if (provider === 'whatsapp') {
      setConnectorStep(21)
      fetchWhatsAppGroups()
    } else if (provider === 'github') {
      setConnectorStep(30)
      fetchGitHubRepos()
    } else if (provider === 'notion') {
      setConnectorStep(40)
      fetchNotionPages()
    } else if (provider === 'confluence') {
      setConnectorStep(50)
      fetchConfluenceSpaces()
    } else if (provider === 'sharepoint') {
      setConnectorStep(60)
      fetchSharePointFolders()
    } else if (provider === 'jira') {
      setConnectorStep(70)
      fetchJiraProjects()
    } else if (provider === 'dropbox') {
      setConnectorStep(80)
      fetchDropboxFolders()
    } else if (provider === 'gmail') {
      setConnectorStep(90)
      fetchGmailThreads()
    }
  }

  const fetchGmailThreads = async () => {
    setLoadingFolders(true)
    try {
      const data = await api.fetchGmailThreads()
      setGmailLabels(data)
      setSelectedGmailLabelIds(data.map(l => l.id))
      setConnectorStep(90)
    } catch (err) {
      console.error(err)
    } finally {
      setLoadingFolders(false)
    }
  }

  const handleImportGmailThreads = async () => {
    if (selectedGmailLabelIds.length === 0) return
    setLoadingFiles(true)
    try {
      await api.importGmailThreads(collection.id, selectedGmailLabelIds)
      setShowConnectorModal(false)
      await refreshCollections()
    } catch (err) {
      console.error(err)
    } finally {
      setLoadingFiles(false)
    }
  }

  const fetchDropboxFolders = async () => {
    setLoadingFolders(true)
    try {
      const data = await api.fetchDropboxFolders()
      setDropboxFolders(data)
      setSelectedDropboxFolderIds(data.map(f => f.id))
      setConnectorStep(80)
    } catch (err) {
      console.error(err)
    } finally {
      setLoadingFolders(false)
    }
  }

  const handleImportDropboxFolders = async () => {
    if (selectedDropboxFolderIds.length === 0) return
    setLoadingFiles(true)
    try {
      await api.importDropboxFolders(collection.id, selectedDropboxFolderIds)
      setShowConnectorModal(false)
      await refreshCollections()
    } catch (err) {
      console.error(err)
    } finally {
      setLoadingFiles(false)
    }
  }

  const fetchJiraProjects = async () => {
    setLoadingFolders(true)
    try {
      const data = await api.fetchJiraProjects()
      setJiraProjects(data)
      setSelectedJiraProjectKeys(data.map(p => p.key || p.id))
      setConnectorStep(70)
    } catch (err) {
      console.error(err)
    } finally {
      setLoadingFolders(false)
    }
  }

  const handleImportJiraProjects = async () => {
    if (selectedJiraProjectKeys.length === 0) return
    setLoadingFiles(true)
    try {
      await api.importJiraProjects(collection.id, selectedJiraProjectKeys)
      setShowConnectorModal(false)
      await refreshCollections()
    } catch (err) {
      console.error(err)
    } finally {
      setLoadingFiles(false)
    }
  }

  const fetchSharePointFolders = async () => {
    setLoadingFolders(true)
    try {
      const data = await api.fetchSharePointFolders()
      setSharepointFolders(data)
      setSelectedSharePointFolderIds(data.map(f => f.id))
      setConnectorStep(60)
    } catch (err) {
      console.error(err)
    } finally {
      setLoadingFolders(false)
    }
  }

  const handleImportSharePointFolders = async () => {
    if (selectedSharePointFolderIds.length === 0) return
    setLoadingFiles(true)
    try {
      await api.importSharePointFolders(collection.id, selectedSharePointFolderIds)
      setShowConnectorModal(false)
      await refreshCollections()
    } catch (err) {
      console.error(err)
    } finally {
      setLoadingFiles(false)
    }
  }

  const fetchConfluenceSpaces = async () => {
    setLoadingFolders(true)
    try {
      const data = await api.fetchConfluenceSpaces()
      setConfluenceSpaces(data)
      setSelectedConfluenceSpaceKeys(data.map(s => s.key || s.id))
      setConnectorStep(50)
    } catch (err) {
      console.error(err)
    } finally {
      setLoadingFolders(false)
    }
  }

  const handleImportConfluenceSpaces = async () => {
    if (selectedConfluenceSpaceKeys.length === 0) return
    setLoadingFiles(true)
    try {
      await api.importConfluenceSpaces(collection.id, selectedConfluenceSpaceKeys)
      setShowConnectorModal(false)
      await refreshCollections()
    } catch (err) {
      console.error(err)
    } finally {
      setLoadingFiles(false)
    }
  }

  const fetchNotionPages = async () => {
    setLoadingFolders(true)
    try {
      const data = await api.fetchNotionPages()
      setNotionPages(data)
      setSelectedNotionPageIds(data.map(p => p.id))
      setConnectorStep(40)
    } catch (err) {
      console.error(err)
    } finally {
      setLoadingFolders(false)
    }
  }

  const handleImportNotionPages = async () => {
    if (selectedNotionPageIds.length === 0) return
    setLoadingFiles(true)
    try {
      await api.importNotionPages(collection.id, selectedNotionPageIds)
      setShowConnectorModal(false)
      await refreshCollections()
    } catch (err) {
      console.error(err)
    } finally {
      setLoadingFiles(false)
    }
  }

  const fetchGitHubRepos = async () => {
    setLoadingFolders(true)
    try {
      const data = await api.fetchGitHubRepos()
      setGithubRepos(data)
      setSelectedGitHubRepoNames(data.map(r => r.full_name || r.name))
      setConnectorStep(30)
    } catch (err) {
      console.error(err)
    } finally {
      setLoadingFolders(false)
    }
  }

  const handleImportGitHubRepos = async () => {
    if (selectedGitHubRepoNames.length === 0) return
    setLoadingFiles(true)
    try {
      await api.importGitHubRepos(collection.id, selectedGitHubRepoNames)
      setShowConnectorModal(false)
      await refreshCollections()
    } catch (err) {
      console.error(err)
    } finally {
      setLoadingFiles(false)
    }
  }

  const fetchWhatsAppGroups = async () => {
    setLoadingFolders(true)
    try {
      const data = await api.fetchWhatsAppGroups()
      setWhatsappGroups(data)
      setSelectedWhatsAppGroupIds(data.map(g => g.id))
      setConnectorStep(21)
    } catch (err) {
      console.error(err)
    } finally {
      setLoadingFolders(false)
    }
  }

  const handleImportWhatsAppGroups = async () => {
    if (selectedWhatsAppGroupIds.length === 0) return
    setLoadingFiles(true)
    try {
      await api.importWhatsAppGroups(collection.id, selectedWhatsAppGroupIds)
      setShowConnectorModal(false)
      await refreshCollections()
    } catch (err) {
      console.error(err)
    } finally {
      setLoadingFiles(false)
    }
  }

  const handleStartSlackOAuth = async () => {
    const width = 600, height = 700
    const left = window.screenX + (window.outerWidth - width) / 2
    const top = window.screenY + (window.outerHeight - height) / 2
    
    if (oauthPopupRef.current && !oauthPopupRef.current.closed) {
      oauthPopupRef.current.close()
    }
    
    const popup = window.open('about:blank', 'SlackOAuthPopup', `width=${width},height=${height},left=${left},top=${top}`)
    oauthPopupRef.current = popup

    try {
      const { authUrl } = await api.getSlackAuthUrl()
      if (popup && !popup.closed) {
        popup.location.href = authUrl
      }
      
      const handleAuthMessage = async (event) => {
        if (event.data?.type === 'SLACK_AUTH_SUCCESS') {
          window.removeEventListener('message', handleAuthMessage)
          if (oauthPopupRef.current && !oauthPopupRef.current.closed) {
            oauthPopupRef.current.close()
          }
          fetchSlackChannels()
        }
      };
      window.addEventListener('message', handleAuthMessage)
    } catch (err) {
      console.error('Slack OAuth initialization failed:', err.message)
      if (popup && !popup.closed) {
        popup.close()
      }
    }
  }

  const fetchSlackChannels = async () => {
    setLoadingFolders(true)
    try {
      const data = await api.fetchSlackChannels()
      setSlackChannels(data)
      setSelectedSlackChannelIds(data.map(c => c.id))
      setConnectorStep(11)
    } catch (err) {
      console.error(err)
      setConnectorStep(10)
    } finally {
      setLoadingFolders(false)
    }
  }

  const handleImportSlackChannels = async () => {
    if (selectedSlackChannelIds.length === 0) return
    setLoadingFiles(true)
    try {
      await api.selectSlackChannels({
        project_id: collection.id,
        channel_ids: selectedSlackChannelIds,
        enabled: true
      })
      await api.importSlackChannels(collection.id, selectedSlackChannelIds)
      setShowConnectorModal(false)
      await refreshCollections()
    } catch (err) {
      console.error(err)
    } finally {
      setLoadingFiles(false)
    }
  }

  const handleStartOAuth = async () => {
    const width = 600, height = 650
    const left = window.screenX + (window.outerWidth - width) / 2
    const top = window.screenY + (window.outerHeight - height) / 2
    
    if (oauthPopupRef.current && !oauthPopupRef.current.closed) {
      oauthPopupRef.current.close()
    }
    
    // Synchronously open popup window on user interaction turn to bypass browser popup blockers
    const popup = window.open('about:blank', 'GoogleDriveOAuthPopup', `width=${width},height=${height},left=${left},top=${top}`)
    oauthPopupRef.current = popup

    try {
      const { authUrl } = await api.getGoogleDriveAuthUrl()
      if (popup && !popup.closed) {
        popup.location.href = authUrl
      }
      
      const handleAuthMessage = async (event) => {
        if (event.data?.type === 'GOOGLE_AUTH_SUCCESS') {
          window.removeEventListener('message', handleAuthMessage)
          if (oauthPopupRef.current && !oauthPopupRef.current.closed) {
            oauthPopupRef.current.close()
          }
          setConnectorStep(3)
          fetchFolders()
        }
      };
      window.addEventListener('message', handleAuthMessage)
    } catch (err) {
      console.error('OAuth initialization failed:', err.message)
      if (popup && !popup.closed) {
        popup.close()
      }
    }
  }

  const fetchFolders = async () => {
    setLoadingFolders(true)
    try {
      const data = await api.fetchGoogleDriveFolders()
      setFolders(data)
      setConnectorStep(3)
    } catch (err) {
      console.error(err)
      setConnectorStep(2)
    } finally {
      setLoadingFolders(false)
    }
  }

  const handleSelectFolder = async (folderId) => {
    setSelectedFolderId(folderId)
    setLoadingFiles(true)
    setConnectorStep(4)
    try {
      const data = await api.fetchGoogleDriveFiles(folderId)
      setFolderFiles(data)
      setSelectedFileIds(data.map(f => f.id))
    } catch (err) {
      console.error(err)
      console.error(err.message || 'Failed to fetch files. Please re-authorize Google Drive.')
      setConnectorStep(2)
    } finally {
      setLoadingFiles(false)
    }
  }

  const handleToggleFileSelection = (fileId) => {
    setSelectedFileIds(prev =>
      prev.includes(fileId) ? prev.filter(id => id !== fileId) : [...prev, fileId]
    )
  }

  const handleToggleSelectAll = () => {
    if (selectedFileIds.length === folderFiles.length) {
      setSelectedFileIds([])
    } else {
      setSelectedFileIds(folderFiles.map(f => f.id))
    }
  }

  const handleImportFiles = async () => {
    if (selectedFileIds.length === 0) return
    try {
      await api.importGoogleDriveFiles(collection.id, selectedFolderId, selectedFileIds)
      setShowConnectorModal(false)
      await refreshCollections()
    } catch (err) {
      console.error(err)
    }
  }

  const handleSyncConnector = async () => {
    setSyncing(true)
    try {
      await api.syncCollectionConnector(collection.id)
      await refreshCollections()
    } catch (err) {
      console.error(err)
    } finally {
      setSyncing(false)
    }
  }

  const handleFileUpload = async (e) => {
    const files = Array.from(e.target.files)
    if (!files.length) return
    setUploading(true)
    try {
      await api.uploadFiles(collection.id, files)
      await refreshCollections()
    } catch(err) {
      console.error(err)
    } finally {
      setUploading(false)
      setShowAddMenu(false)
      if (fileInputRef.current) fileInputRef.current.value = null
    }
  }

  const handleFolderUpload = async (e) => {
    const files = Array.from(e.target.files)
    if (!files.length) return
    setUploading(true)
    try {
      await api.uploadFiles(collection.id, files)
      await refreshCollections()
    } catch(err) {
      console.error(err)
    } finally {
      setUploading(false)
      setShowAddMenu(false)
      if (folderInputRef.current) folderInputRef.current.value = null
    }
  }

  const handleAddUrl = async () => {
    if (!newUrl.trim()) return
    setUploading(true)
    try {
      await api.uploadUrl(collection.id, newUrl.trim())
      await refreshCollections()
      setNewUrl('')
      setShowUrlModal(false)
    } catch (err) {
      console.error(err)
    } finally {
      setUploading(false)
    }
  }

  const handleDeleteFile = (fileId, fileName) => {
    setConfirmDelete({ fileId, fileName })
  }

  const handleConfirmDeleteFile = async () => {
    if (!confirmDelete) return
    const { fileId } = confirmDelete
    setConfirmDelete(null)
    try {
      await api.deleteFile(collection.id, fileId)
      await refreshCollections()
    } catch (err) {
      console.error(err)
    }
  }

  // ── Move file ──────────────────────────────────────────────────────────────
  const handleOpenMoveModal = (fileId, fileName) => {
    setMoveTarget({ fileId, fileName })
    setMoveSearch('')
    setMoveError('')
    setShowMoveModal(true)
  }

  const handleConfirmMove = async (targetCollectionId) => {
    if (!moveTarget) return
    setMoving(true)
    setMoveError('')
    try {
      await api.moveFile(collection.id, moveTarget.fileId, targetCollectionId)
      await refreshCollections()
      setShowMoveModal(false)
      setMoveTarget(null)
    } catch (err) {
      setMoveError(err.message || 'Failed to move file')
    } finally {
      setMoving(false)
    }
  }

  const handleDragOver = (e) => {
    e.preventDefault();
    e.stopPropagation();
  };

  const handleDrop = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      setUploading(true);
      const files = Array.from(e.dataTransfer.files);
      try {
        await api.uploadFiles(collection.id, files)
        await refreshCollections()
      } catch (err) {
        console.error(err);
      } finally {
        setUploading(false);
      }
    }
  };


  return (
    <AppLayout
      title={collection.name}
      actions={
        <div className="header-actions">
          <button className="btn btn-ghost btn-sm btn-with-icon" onClick={() => navigate('/collections')}>
            <ArrowLeft size={16} /> Back
          </button>
          <button
            className="btn btn-primary btn-with-icon"
            id="start-pipeline-from-collection"
            onClick={() => navigate(`/pipeline?collection=${collection.id}`)}
          >
            <Wrench size={16} /> Create Pipeline
          </button>
        </div>
      }
    >
      <div className="coldet-page animate-fade-in" onDragOver={handleDragOver} onDrop={handleDrop}>

        <div className="coldet-info-card card">
          <div className="coldet-info-content">
            <div className="coldet-info-icon-large">
              {FILE_ICONS[collection.type] || FILE_ICONS.default}
            </div>
            <div className="coldet-info-details">
              <div className="coldet-info-desc">{collection.description || 'No description provided'}</div>
              <div className="coldet-info-meta-chips">
                <span className="meta-chip">{collection.files.length} files</span>
                <span className="meta-chip">{collection.files.reduce((s,f) => s + (f.chunks||0), 0)} chunks</span>
                <span className="meta-chip">Created {collection.createdAt}</span>
              </div>
              
              {collection.connector && (
                <div className="coldet-connector-info">
                  <span className="connector-status">
                    <span className="status-dot online"></span>
                    {(collection.connector.provider || 'Source').replace(/-/g, ' ').replace(/\b\w/g, c => c.toUpperCase())} Connected
                  </span>
                  <span className="sync-time">
                    Last synced: {collection.connector.last_synced_at ? new Date(collection.connector.last_synced_at).toLocaleString() : 'Never'}
                  </span>
                  <button 
                    className="btn btn-xs btn-primary btn-with-icon" 
                    onClick={handleSyncConnector} 
                    disabled={syncing}
                  >
                    <RefreshCw size={12} className={syncing ? 'animate-spin' : ''} />
                    {syncing ? 'Syncing...' : 'Sync Now'}
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="coldet-body">
          <div className="coldet-files-panel">
            <div className="coldet-files-toolbar">
              <h3 className="coldet-files-title">
                All Files <span className="count-badge">{displayedFiles.length}</span>
              </h3>
              
              <div className="toolbar-actions">
                <div className="view-toggles">
                  <button className={`btn-icon-toggle ${view === 'grid' ? 'active' : ''}`} onClick={() => setView('grid')}>
                    <Grid3x3 size={16} />
                  </button>
                  <button className={`btn-icon-toggle ${view === 'list' ? 'active' : ''}`} onClick={() => setView('list')}>
                    <List size={16} />
                  </button>
                </div>

                <button
                  id="connect-source-btn"
                  className="btn btn-secondary btn-sm btn-with-icon"
                  onClick={handleConnectSource}
                >
                  <Cloud size={16} /> Connect Source
                </button>

                <div className="coldet-add-wrap">
                  <button
                    id="add-files-btn"
                    className="btn btn-primary btn-sm btn-with-icon"
                    onClick={() => setShowAddMenu(m => !m)}
                    disabled={uploading}
                  >
                    {uploading ? <Loader2 size={16} className="animate-spin" /> : <Plus size={16} />} 
                    Add Files <ChevronDown size={14} />
                  </button>
                  
                  {showAddMenu && (
                    <div className="dropdown-menu animate-scale-in">
                      <button
                        id="add-folder-option"
                        className="dropdown-item"
                        onClick={() => { folderInputRef.current?.click(); setShowAddMenu(false) }}
                      >
                        <FolderUp size={16} className="icon-primary" />
                        <span>Upload Folder</span>
                      </button>
                      <button
                        id="add-file-option"
                        className="dropdown-item"
                        onClick={() => { fileInputRef.current?.click(); setShowAddMenu(false) }}
                      >
                        <FileText size={16} className="icon-pdf" />
                        <span>Upload File(s)</span>
                      </button>
                      <button
                        id="add-video-option"
                        className="dropdown-item"
                        onClick={() => { videoInputRef.current?.click(); setShowAddMenu(false) }}
                      >
                        <Video size={16} className="icon-video" />
                        <span>Upload Video (Convert to .txt)</span>
                      </button>
                      <div className="dropdown-divider"></div>
                      <button
                        id="add-url-option"
                        className="dropdown-item"
                        onClick={() => { setShowUrlModal(true); setShowAddMenu(false) }}
                      >
                        <Globe size={16} className="icon-url" />
                        <span>Add URL Source</span>
                      </button>
                    </div>
                  )}
                  <input ref={fileInputRef} type="file" multiple className="hidden" onChange={handleFileUpload} accept=".txt,.pdf,.md,.doc,.docx,.xlsx,.xls,.csv,.mp4,.avi,.mov,.mkv,.webm,.flv,.wmv,.m4v" />
                  <input ref={videoInputRef} type="file" multiple className="hidden" onChange={handleFileUpload} accept="video/*,.mp4,.avi,.mov,.mkv,.webm,.flv,.wmv,.m4v" />
                  <input ref={folderInputRef} type="file" className="hidden" onChange={handleFolderUpload} webkitdirectory="true" directory="true" multiple />
                </div>
              </div>
            </div>

            {displayedFiles.length === 0 ? (
              <div className="coldet-empty-zone">
                <div className="upload-zone-border">
                  <Cloud size={48} className="empty-icon" />
                  <h4>No files uploaded yet</h4>
                  <p>Drag and drop files here, or use the Add Files button above.</p>
                </div>
              </div>
            ) : view === 'grid' ? (
              <div className="coldet-files-grid">
                {displayedFiles.map((f, i) => (
                  <div key={f.id} className="file-card animate-stagger" style={{ animationDelay: `${i * 0.03}s` }}>

                    {/* Hover action overlay */}
                    <div className="file-card-actions">
                      <button
                        className="file-action-btn file-action-view"
                        onClick={(e) => { e.stopPropagation(); handleViewFile(f); }}
                        title="View file text content"
                      >
                        <Eye size={14} />
                        <span>View</span>
                      </button>
                      <button
                        className="file-action-btn file-action-move"
                        onClick={(e) => { e.stopPropagation(); handleOpenMoveModal(f.id, f.name); }}
                        title="Move to another collection"
                      >
                        <MoveRight size={14} />
                        <span>Move</span>
                      </button>
                      <button
                        className="file-action-btn file-action-delete"
                        onClick={(e) => { e.stopPropagation(); handleDeleteFile(f.id, f.name); }}
                        title="Delete file"
                      >
                        <Trash2 size={14} />
                        <span>Delete</span>
                      </button>
                    </div>

                    {/* Card body: icon + name + meta */}
                    <div className="file-card-body" onClick={() => handleViewFile(f)} style={{ cursor: 'pointer' }}>
                      <div className="file-icon-wrap">
                        {FILE_ICONS[f.type] || FILE_ICONS.default}
                      </div>
                      <div className="file-name" title={f.name}>{f.name}</div>
                      <div className="file-meta-row">
                        <span className="file-size">{f.size}</span>
                        <span className="file-meta-sep">·</span>
                        <span className="file-chunks">{f.chunks} chunks</span>
                      </div>
                    </div>

                    {/* Card footer: type badge + status */}
                    <div className="file-footer">
                      <span className={`badge badge-${f.type || 'mixed'}`}>
                        {(f.type || 'file').toUpperCase()}
                      </span>
                      {f.status && (
                        <span className={`status-indicator ${f.status}`}>
                          {f.status === 'syncing' && <span className="sync-dots"><span>.</span><span>.</span><span>.</span></span>}
                          {f.status}
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="coldet-files-list">
                {displayedFiles.map((f, i) => (
                  <div key={f.id} className="file-row animate-stagger" style={{ animationDelay: `${i * 0.02}s` }}>
                    <div className="file-row-icon" onClick={() => handleViewFile(f)} style={{ cursor: 'pointer' }}>
                      {FILE_ICONS[f.type] || FILE_ICONS.default}
                    </div>
                    <div className="file-row-name" title={f.name} onClick={() => handleViewFile(f)} style={{ cursor: 'pointer' }}>{f.name}</div>

                    <div className="file-row-meta">
                      <span className={`badge badge-${f.type || 'mixed'}`}>
                        {(f.type || 'file').toUpperCase()}
                      </span>
                      <span className="file-size">{f.size}</span>
                      <span className="file-chunks">{f.chunks} chunks</span>
                      {f.status && (
                        <span className={`status-indicator ${f.status}`}>
                          {f.status === 'syncing' && <span className="sync-dots"><span>.</span><span>.</span><span>.</span></span>}
                          {f.status}
                        </span>
                      )}
                    </div>

                    {/* List row actions */}
                    <div className="file-row-actions">
                      <button
                        className="btn btn-ghost btn-sm btn-with-icon file-row-btn-view"
                        onClick={(e) => { e.stopPropagation(); handleViewFile(f); }}
                        title="View file content"
                      >
                        <Eye size={15} />
                        <span>View</span>
                      </button>
                      <button
                        className="btn btn-ghost btn-sm btn-with-icon file-row-btn-move"
                        onClick={(e) => { e.stopPropagation(); handleOpenMoveModal(f.id, f.name); }}
                        title="Move to another collection"
                      >
                        <MoveRight size={15} />
                        <span>Move</span>
                      </button>
                      <button
                        className="btn btn-ghost btn-sm btn-icon btn-danger-text"
                        onClick={(e) => { e.stopPropagation(); handleDeleteFile(f.id, f.name); }}
                        title="Delete file"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>

                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {showUrlModal && (
        <div className="modal-overlay" onClick={() => setShowUrlModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">
                <Globe size={20} className="icon-url" />
                <span>Add URL Source</span>
              </h3>
              <button className="btn btn-ghost btn-icon" onClick={() => setShowUrlModal(false)}>
                <X size={18} />
              </button>
            </div>
            <div className="modal-body">
              <div className="modal-field">
                <label className="modal-label">Website URL</label>
                <input
                  id="add-url-input"
                  className="input"
                  placeholder="https://www.example.com"
                  value={newUrl}
                  onChange={e => setNewUrl(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && handleAddUrl()}
                  autoFocus
                />
                <p className="modal-hint">
                  We'll extract text content from this page to add to your collection.
                </p>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-ghost" onClick={() => setShowUrlModal(false)}>Cancel</button>
              <button id="add-url-confirm-btn" className="btn btn-primary btn-with-icon" onClick={handleAddUrl} disabled={!newUrl.trim()}>
                <Globe size={16} /> Add URL
              </button>
            </div>
          </div>
        </div>
      )}

      {showConnectorModal && (
        <div className="modal-overlay" onClick={() => setShowConnectorModal(false)}>
          <div className="modal modal-lg" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">
                <Cloud size={20} className="icon-primary" />
                <span>Connect Source</span>
              </h3>
              <button className="btn btn-ghost btn-icon" onClick={() => setShowConnectorModal(false)}>
                <X size={18} />
              </button>
            </div>
            
            <div className="modal-body connector-body">
              {connectorStep === 1 && (
                <div className="connector-step">
                  <p className="step-desc">Select a data source provider to connect with this collection:</p>
                  <div className="provider-cards-grid">
                    <div className="provider-card" onClick={() => handleSelectProvider('google-drive')}>
                      <div className="provider-icon google-drive-icon">
                        <GoogleDriveIcon size={30} />
                      </div>
                      <div className="provider-info">
                        <div className="provider-card-header">
                          <h4>Google Drive</h4>
                          {renderProviderStatusBadge('google-drive')}
                        </div>
                        <p>Import Google Docs, spreadsheets, PDFs, TXTs and ZIPs</p>
                      </div>
                      <div className="provider-action">
                        Select <ArrowLeft size={16} style={{ transform: 'rotate(180deg)' }} />
                      </div>
                    </div>
{/* 
                    <div className="provider-card slack-card" onClick={() => handleSelectProvider('slack')}>
                      <div className="provider-icon slack-icon">
                        <SlackIcon size={30} />
                      </div>
                      <div className="provider-info">
                        <div className="provider-card-header">
                          <h4>Slack Workspace</h4>
                          {renderProviderStatusBadge('slack')}
                        </div>
                        <p>Import channels, messages, and conversation history from Slack</p>
                      </div>
                      <div className="provider-action">
                        Select <ArrowLeft size={16} style={{ transform: 'rotate(180deg)' }} />
                      </div>
                    </div> */}
{/* 
                    <div className="provider-card whatsapp-card" onClick={() => handleSelectProvider('whatsapp')}>
                      <div className="provider-icon whatsapp-icon">
                        <WhatsAppIcon size={30} />
                      </div>
                      <div className="provider-info">
                        <div className="provider-card-header">
                          <h4>WhatsApp Group Chats</h4>
                          {renderProviderStatusBadge('whatsapp')}
                        </div>
                        <p>Import WhatsApp group chats, messages, and exported conversations</p>
                      </div>
                      <div className="provider-action">
                        Select <ArrowLeft size={16} style={{ transform: 'rotate(180deg)' }} />
                      </div>
                    </div>

                    <div className="provider-card github-card" onClick={() => handleSelectProvider('github')}>
                      <div className="provider-icon github-icon">
                        <GitHubIcon size={30} />
                      </div>
                      <div className="provider-info">
                        <div className="provider-card-header">
                          <h4>GitHub Repositories</h4>
                          {renderProviderStatusBadge('github')}
                        </div>
                        <p>Import code files, markdown documentation, READMEs, and issues from selected repositories</p>
                      </div>
                      <div className="provider-action">
                        Select <ArrowLeft size={16} style={{ transform: 'rotate(180deg)' }} />
                      </div>
                    </div>

                    <div className="provider-card notion-card" onClick={() => handleSelectProvider('notion')}>
                      <div className="provider-icon notion-icon">
                        <NotionIcon size={30} />
                      </div>
                      <div className="provider-info">
                        <div className="provider-card-header">
                          <h4>Notion Workspace</h4>
                          {renderProviderStatusBadge('notion')}
                        </div>
                        <p>Import pages, databases, blocks, and collaborative notes</p>
                      </div>
                      <div className="provider-action">
                        Select <ArrowLeft size={16} style={{ transform: 'rotate(180deg)' }} />
                      </div>
                    </div>

                    <div className="provider-card confluence-card" onClick={() => handleSelectProvider('confluence')}>
                      <div className="provider-icon confluence-icon">
                        <ConfluenceIcon size={30} />
                      </div>
                      <div className="provider-info">
                        <div className="provider-card-header">
                          <h4>Confluence Space</h4>
                          {renderProviderStatusBadge('confluence')}
                        </div>
                        <p>Import enterprise wiki pages, documentation spaces, and technical project notes</p>
                      </div>
                      <div className="provider-action">
                        Select <ArrowLeft size={16} style={{ transform: 'rotate(180deg)' }} />
                      </div>
                    </div> */}
{/* 
                    <div className="provider-card sharepoint-card" onClick={() => handleSelectProvider('sharepoint')}>
                      <div className="provider-icon sharepoint-icon">
                        <SharePointIcon size={30} />
                      </div>
                      <div className="provider-info">
                        <div className="provider-card-header">
                          <h4>Microsoft SharePoint & OneDrive</h4>
                          {renderProviderStatusBadge('sharepoint')}
                        </div>
                        <p>Import corporate documents, spreadsheets, and shared team files</p>
                      </div>
                      <div className="provider-action">
                        Select <ArrowLeft size={16} style={{ transform: 'rotate(180deg)' }} />
                      </div>
                    </div> */}
{/* 
                    <div className="provider-card jira-card" onClick={() => handleSelectProvider('jira')}>
                      <div className="provider-icon jira-icon">
                        <JiraIcon size={30} />
                      </div>
                      <div className="provider-info">
                        <div className="provider-card-header">
                          <h4>Jira & Linear Projects</h4>
                          {renderProviderStatusBadge('jira')}
                        </div>
                        <p>Import project epics, task descriptions, issue comments, and engineering roadmaps</p>
                      </div>
                      <div className="provider-action">
                        Select <ArrowLeft size={16} style={{ transform: 'rotate(180deg)' }} />
                      </div>
                    </div> */}
{/* 
                    <div className="provider-card dropbox-card" onClick={() => handleSelectProvider('dropbox')}>
                      <div className="provider-icon dropbox-icon">
                        <DropboxIcon size={30} />
                      </div>
                      <div className="provider-info">
                        <div className="provider-card-header">
                          <h4>Dropbox & Box Cloud Storage</h4>
                          {renderProviderStatusBadge('dropbox')}
                        </div>
                        <p>Import cloud-stored files, folders, and shared team documents</p>
                      </div>
                      <div className="provider-action">
                        Select <ArrowLeft size={16} style={{ transform: 'rotate(180deg)' }} />
                      </div>
                    </div> */}

                    {/* <div className="provider-card gmail-card" onClick={() => handleSelectProvider('gmail')}>
                      <div className="provider-icon gmail-icon">
                        <GmailIcon size={30} />
                      </div>
                      <div className="provider-info">
                        <div className="provider-card-header">
                          <h4>Gmail Workspace & Emails</h4>
                          {renderProviderStatusBadge('gmail')}
                        </div>
                        <p>Import email threads, newsletters, attachments, and customer correspondence</p>
                      </div>
                      <div className="provider-action">
                        Select <ArrowLeft size={16} style={{ transform: 'rotate(180deg)' }} />
                      </div>
                    </div> */}
                  </div>
                </div>
              )}

              {connectorStep === 2 && (
                <div className="connector-step text-center">
                  <div className="step-icon-large google-drive-icon-large">
                    <GoogleDriveIcon size={48} />
                  </div>
                  <h4>Connect Google Drive</h4>
                  <p className="step-desc center">
                    Please authenticate with your Google account to grant access to view and import your files.
                  </p>
                  <div className="auth-actions">
                    <button className="btn btn-primary btn-with-icon" onClick={handleStartOAuth}>
                      <ExternalLink size={16} /> 1. Authorize Google Drive
                    </button>
                    <button className="btn btn-secondary btn-with-icon" onClick={fetchFolders}>
                      <Check size={16} /> 2. I Have Authorized
                    </button>
                  </div>
                </div>
              )}

              {connectorStep === 3 && (
                <div className="connector-step">
                  <div className="step-header">
                    <h4>Select a Google Drive folder:</h4>
                    <button className="btn btn-ghost btn-xs btn-with-icon" onClick={fetchFolders}>
                      <RefreshCw size={12} className={loadingFolders ? 'animate-spin' : ''} /> Refresh
                    </button>
                  </div>
                  
                  {loadingFolders ? (
                    <div className="connector-loading">
                      <Loader2 size={24} className="animate-spin" />
                      <p>Loading folders...</p>
                    </div>
                  ) : folders.length === 0 ? (
                    <div className="connector-empty">
                      <p>No folders found in your Google Drive.</p>
                      <button className="btn btn-ghost mt-2" onClick={() => setConnectorStep(2)}>Re-connect account</button>
                    </div>
                  ) : (
                    <div className="folder-list">
                      {folders.map(folder => (
                        <div key={folder.id} className="folder-item" onClick={() => handleSelectFolder(folder.id)}>
                          <FolderUp size={20} className="icon-primary" />
                          <span>{folder.name}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {connectorStep === 4 && (
                <div className="connector-step">
                  <div className="step-header">
                    <button className="btn btn-ghost btn-xs btn-with-icon" onClick={() => setConnectorStep(3)}>
                      <ArrowLeft size={14} /> Back to Folders
                    </button>
                    <span className="selection-count">
                      Selected: {selectedFileIds.length} of {folderFiles.length}
                    </span>
                  </div>
                  
                  {loadingFiles ? (
                    <div className="connector-loading">
                      <Loader2 size={24} className="animate-spin" />
                      <p>Fetching folder files...</p>
                    </div>
                  ) : folderFiles.length === 0 ? (
                    <div className="connector-empty">
                      <p>This folder is empty or has no supported files.</p>
                    </div>
                  ) : (
                    <>
                      <div className="select-all-wrap">
                        <label className="checkbox-label">
                          <input 
                            type="checkbox" 
                            checked={selectedFileIds.length === folderFiles.length} 
                            onChange={handleToggleSelectAll}
                          />
                          Select All Supported Files
                        </label>
                      </div>
                      
                      <div className="file-list">
                        {folderFiles.map(file => (
                          <div 
                            key={file.id}
                            className={`file-list-item ${selectedFileIds.includes(file.id) ? 'selected' : ''}`}
                            onClick={() => handleToggleFileSelection(file.id)}
                          >
                            <input 
                              type="checkbox" 
                              checked={selectedFileIds.includes(file.id)}
                              onChange={() => {}}
                            />
                            <div className="file-list-info">
                              {FILE_ICONS[file.mimeType?.includes('pdf') ? 'pdf' : file.mimeType?.includes('text') ? 'txt' : 'default'] || FILE_ICONS.default}
                              <span className="file-list-name" title={file.name}>{file.name}</span>
                            </div>
                            <span className="file-list-size">{file.size}</span>
                          </div>
                        ))}
                      </div>
                    </>
                  )}
                </div>
              )}

              {connectorStep === 10 && (
                <div className="connector-step text-center">
                  <div className="step-icon-large slack-icon-large">
                    <SlackIcon size={48} />
                  </div>
                  <h4>Connect Slack Workspace</h4>
                  <p className="step-desc center">
                    Please authorize your Slack workspace to grant access to read public & private channel conversations.
                  </p>
                  <div className="auth-actions">
                    <button className="btn btn-primary btn-slack-auth btn-with-icon" onClick={handleStartSlackOAuth}>
                      <ExternalLink size={16} /> 1. Connect Slack Workspace
                    </button>
                    <button className="btn btn-secondary btn-with-icon" onClick={fetchSlackChannels}>
                      <Check size={16} /> 2. I Have Authorized
                    </button>
                  </div>
                </div>
              )}

              {connectorStep === 11 && (
                <div className="connector-step">
                  {renderCredVaultBanner('slack', 'Slack Workspace')}

                  {slackWorkspaces.length > 0 && (
                    <div className="workspace-mgmt-box mb-3">
                      <div className="workspace-mgmt-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <div>
                          <h5 style={{ margin: 0 }}>Connected Real Slack Workspaces ({slackWorkspaces.length})</h5>
                          <span style={{ fontSize: '0.8rem', color: '#10b981' }}>🟢 Connected & Ready</span>
                        </div>
                        <div style={{ display: 'flex', gap: '8px' }}>
                          <button
                            className="btn btn-primary btn-sm btn-with-icon"
                            onClick={() => handleSyncAllSlackData()}
                            disabled={syncingSlack}
                            style={{ background: 'linear-gradient(135deg, #6366f1 0%, #a855f7 100%)', color: '#fff', fontWeight: 600 }}
                          >
                            {syncingSlack ? <Loader2 size={14} className="animate-spin" /> : <RefreshCw size={14} />}
                            {syncingSlack ? 'Syncing All Data...' : '⚡ Sync All Slack Data'}
                          </button>
                          <button className="btn btn-ghost btn-xs btn-with-icon" onClick={handleStartSlackOAuth}>
                            <ExternalLink size={12} /> Add Workspace
                          </button>
                        </div>
                      </div>
                      <div className="workspace-mgmt-list" style={{ marginTop: '12px' }}>
                        {slackWorkspaces.map(ws => (
                          <div key={ws.workspace_id} className="workspace-mgmt-card" style={{ padding: '14px', borderRadius: '8px', background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.08)', marginBottom: '10px' }}>
                            <div className="workspace-mgmt-info">
                              <div className="ws-title-row" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                <span className="ws-name" style={{ fontWeight: 700, fontSize: '1.05rem' }}>{ws.workspace_name}</span>
                                <span className="ws-domain" style={{ color: '#94a3b8', fontSize: '0.9rem' }}>({ws.team_domain})</span>
                              </div>
                              <div className="ws-meta-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '6px', marginTop: '8px', fontSize: '0.82rem', color: '#cbd5e1' }}>
                                <span><strong>Workspace ID:</strong> <code>{ws.workspace_id}</code></span>
                                <span><strong>Installed User:</strong> {ws.installed_user}</span>
                                <span><strong>Project ID:</strong> {ws.project_id || collection.id}</span>
                                <span><strong>Bot Token:</strong> <code>{ws.bot_token}</code></span>
                              </div>
                            </div>
                            <div className="workspace-mgmt-actions" style={{ marginTop: '12px', display: 'flex', gap: '8px' }}>
                              <button
                                className="btn btn-primary btn-xs btn-with-icon"
                                onClick={() => handleSyncAllSlackData(ws.workspace_id)}
                                disabled={syncingSlack}
                              >
                                {syncingSlack ? <Loader2 size={13} className="animate-spin" /> : <RefreshCw size={13} />}
                                {syncingSlack ? 'Syncing...' : '⚡ Sync All Data'}
                              </button>
                              <button
                                className="btn btn-ghost btn-xs btn-with-icon text-indigo"
                                onClick={handleStartSlackOAuth}
                                title="Reconnect Slack Workspace"
                              >
                                <RefreshCw size={13} /> Reconnect
                              </button>
                              <button
                                className="btn btn-ghost btn-xs btn-with-icon text-red"
                                onClick={() => handleDeleteSlackWorkspace(ws.workspace_id)}
                                title="Disconnect & Delete Workspace"
                              >
                                <Trash2 size={13} /> Disconnect
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="step-header">
                    <h4>Select Slack channels to import:</h4>
                    <button className="btn btn-ghost btn-xs btn-with-icon" onClick={fetchSlackChannels}>
                      <RefreshCw size={12} className={loadingFolders ? 'animate-spin' : ''} /> Refresh Channels
                    </button>
                  </div>

                  {loadingFolders ? (
                    <div className="connector-loading">
                      <Loader2 size={24} className="animate-spin" />
                      <p>Loading channels...</p>
                    </div>
                  ) : slackChannels.length === 0 ? (
                    <div className="connector-empty">
                      <p>No accessible channels found in your Slack workspace.</p>
                      <button className="btn btn-ghost mt-2" onClick={() => setConnectorStep(10)}>Re-connect Slack</button>
                    </div>
                  ) : (
                    <>
                      <div className="connector-search-bar mb-3">
                        <div className="search-input-wrap">
                          <Search size={15} className="search-icon-inside" />
                          <input
                            type="text"
                            className="input-search-field"
                            placeholder="Search channels..."
                            value={slackSearch}
                            onChange={e => setSlackSearch(e.target.value)}
                          />
                        </div>
                        <button
                          className="btn-select-all-badge"
                          onClick={() => {
                            if (selectedSlackChannelIds.length === slackChannels.length) {
                              setSelectedSlackChannelIds([])
                            } else {
                              setSelectedSlackChannelIds(slackChannels.map(c => c.id))
                            }
                          }}
                        >
                          {selectedSlackChannelIds.length === slackChannels.length ? 'Deselect All' : 'Select All'}
                        </button>
                      </div>

                      <div className="folder-list channel-list">
                        {slackChannels
                          .filter(c => c.name.toLowerCase().includes(slackSearch.toLowerCase()))
                          .map(ch => {
                            const isSelected = selectedSlackChannelIds.includes(ch.id)
                            return (
                              <div
                                key={ch.id}
                                className={`folder-item ${isSelected ? 'selected' : ''}`}
                                onClick={() => {
                                  setSelectedSlackChannelIds(prev =>
                                    isSelected ? prev.filter(id => id !== ch.id) : [...prev, ch.id]
                                  )
                                }}
                              >
                                <input type="checkbox" checked={isSelected} readOnly />
                                <div className="channel-item-info">
                                  <span className="channel-name">#{ch.name}</span>
                                  <span className="channel-meta">{ch.num_members} members {ch.is_private ? '· Private' : '· Public'}</span>
                                </div>
                              </div>
                            )
                          })}
                      </div>

                      <div className="step-footer mt-4">
                        <button className="btn btn-ghost" onClick={() => setConnectorStep(1)}>Back</button>
                        <button
                          className="btn-provider-import btn-slack-import"
                          onClick={handleImportSlackChannels}
                          disabled={selectedSlackChannelIds.length === 0 || loadingFiles}
                        >
                          {loadingFiles ? <Loader2 size={16} className="animate-spin" /> : <Download size={16} />}
                          <span>Import ({selectedSlackChannelIds.length}) Channels</span>
                        </button>
                      </div>
                    </>
                  )}
                </div>
              )}

              {connectorStep === 21 && (
                <div className="connector-step">
                  {renderCredVaultBanner('whatsapp', 'WhatsApp Group Chats')}
                  <div className="step-header">
                    <h4>Select WhatsApp group chats to import:</h4>
                    <button className="btn btn-ghost btn-xs btn-with-icon" onClick={fetchWhatsAppGroups}>
                      <RefreshCw size={12} className={loadingFolders ? 'animate-spin' : ''} /> Refresh Groups
                    </button>
                  </div>

                  {loadingFolders ? (
                    <div className="connector-loading">
                      <Loader2 size={24} className="animate-spin" />
                      <p>Loading WhatsApp groups...</p>
                    </div>
                  ) : whatsappGroups.length === 0 ? (
                    <div className="connector-empty">
                      <p>No accessible WhatsApp group chats found.</p>
                      <button className="btn btn-ghost mt-2" onClick={() => setConnectorStep(1)}>Back to Providers</button>
                    </div>
                  ) : (
                    <>
                      <div className="connector-search-bar mb-3">
                        <div className="search-input-wrap">
                          <Search size={15} className="search-icon-inside" />
                          <input
                            type="text"
                            className="input-search-field"
                            placeholder="Search WhatsApp groups..."
                            value={whatsappSearch}
                            onChange={e => setWhatsappSearch(e.target.value)}
                          />
                        </div>
                        <button
                          className="btn-select-all-badge"
                          onClick={() => {
                            if (selectedWhatsAppGroupIds.length === whatsappGroups.length) {
                              setSelectedWhatsAppGroupIds([])
                            } else {
                              setSelectedWhatsAppGroupIds(whatsappGroups.map(g => g.id))
                            }
                          }}
                        >
                          {selectedWhatsAppGroupIds.length === whatsappGroups.length ? 'Deselect All' : 'Select All'}
                        </button>
                      </div>

                      <div className="folder-list channel-list">
                        {whatsappGroups
                          .filter(g => g.name.toLowerCase().includes(whatsappSearch.toLowerCase()))
                          .map(grp => {
                            const isSelected = selectedWhatsAppGroupIds.includes(grp.id)
                            return (
                              <div
                                key={grp.id}
                                className={`folder-item ${isSelected ? 'selected' : ''}`}
                                onClick={() => {
                                  setSelectedWhatsAppGroupIds(prev =>
                                    isSelected ? prev.filter(id => id !== grp.id) : [...prev, grp.id]
                                  )
                                }}
                              >
                                <input type="checkbox" checked={isSelected} readOnly />
                                <div className="channel-item-info">
                                  <span className="channel-name">{grp.name}</span>
                                  <span className="channel-meta">{grp.participants_count} participants · {grp.message_count} messages</span>
                                  {grp.description && <span className="channel-desc-text">{grp.description}</span>}
                                </div>
                              </div>
                            )
                          })}
                      </div>

                      <div className="step-footer mt-4">
                        <button className="btn btn-ghost" onClick={() => setConnectorStep(1)}>Back</button>
                        <button
                          className="btn-provider-import btn-whatsapp-import"
                          onClick={handleImportWhatsAppGroups}
                          disabled={selectedWhatsAppGroupIds.length === 0 || loadingFiles}
                        >
                          {loadingFiles ? <Loader2 size={16} className="animate-spin" /> : <Download size={16} />}
                          <span>Import ({selectedWhatsAppGroupIds.length}) Group Chats</span>
                        </button>
                      </div>
                    </>
                  )}
                </div>
              )}

              {connectorStep === 30 && (
                <div className="connector-step">
                  {renderCredVaultBanner('github', 'GitHub Repositories')}
                  <div className="step-header">
                    <h4>Select GitHub repositories to import:</h4>
                    <button className="btn btn-ghost btn-xs btn-with-icon" onClick={fetchGitHubRepos}>
                      <RefreshCw size={12} className={loadingFolders ? 'animate-spin' : ''} /> Refresh Repos
                    </button>
                  </div>

                  {loadingFolders ? (
                    <div className="connector-loading">
                      <Loader2 size={24} className="animate-spin" />
                      <p>Loading GitHub repositories...</p>
                    </div>
                  ) : githubRepos.length === 0 ? (
                    <div className="connector-empty">
                      <p>No GitHub repositories found.</p>
                      <button className="btn btn-ghost mt-2" onClick={() => setConnectorStep(1)}>Back to Providers</button>
                    </div>
                  ) : (
                    <>
                      <div className="connector-search-bar mb-3">
                        <div className="search-input-wrap">
                          <Search size={15} className="search-icon-inside" />
                          <input
                            type="text"
                            className="input-search-field"
                            placeholder="Search repositories..."
                            value={githubSearch}
                            onChange={e => setGithubSearch(e.target.value)}
                          />
                        </div>
                        <button
                          className="btn-select-all-badge"
                          onClick={() => {
                            if (selectedGitHubRepoNames.length === githubRepos.length) {
                              setSelectedGitHubRepoNames([])
                            } else {
                              setSelectedGitHubRepoNames(githubRepos.map(r => r.full_name || r.name))
                            }
                          }}
                        >
                          {selectedGitHubRepoNames.length === githubRepos.length ? 'Deselect All' : 'Select All'}
                        </button>
                      </div>

                      <div className="folder-list channel-list">
                        {githubRepos
                          .filter(r => (r.full_name || r.name).toLowerCase().includes(githubSearch.toLowerCase()))
                          .map(repo => {
                            const rName = repo.full_name || repo.name
                            const isSelected = selectedGitHubRepoNames.includes(rName)
                            return (
                              <div
                                key={repo.id}
                                className={`folder-item ${isSelected ? 'selected' : ''}`}
                                onClick={() => {
                                  setSelectedGitHubRepoNames(prev =>
                                    isSelected ? prev.filter(name => name !== rName) : [...prev, rName]
                                  )
                                }}
                              >
                                <input type="checkbox" checked={isSelected} readOnly />
                                <div className="channel-item-info">
                                  <span className="channel-name">{rName}</span>
                                  <span className="channel-meta">{repo.language} · ★ {repo.stars} {repo.is_private ? '· Private' : '· Public'}</span>
                                  {repo.description && <span className="channel-desc-text">{repo.description}</span>}
                                </div>
                              </div>
                            )
                          })}
                      </div>

                      <div className="step-footer mt-4">
                        <button className="btn btn-ghost" onClick={() => setConnectorStep(1)}>Back</button>
                        <button
                          className="btn-provider-import btn-github-import"
                          onClick={handleImportGitHubRepos}
                          disabled={selectedGitHubRepoNames.length === 0 || loadingFiles}
                        >
                          {loadingFiles ? <Loader2 size={16} className="animate-spin" /> : <Download size={16} />}
                          <span>Import ({selectedGitHubRepoNames.length}) Repositories</span>
                        </button>
                      </div>
                    </>
                  )}
                </div>
              )}

              {connectorStep === 40 && (
                <div className="connector-step">
                  {renderCredVaultBanner('notion', 'Notion Workspace')}
                  <div className="step-header">
                    <h4>Select Notion pages & databases to import:</h4>
                    <button className="btn btn-ghost btn-xs btn-with-icon" onClick={fetchNotionPages}>
                      <RefreshCw size={12} className={loadingFolders ? 'animate-spin' : ''} /> Refresh Pages
                    </button>
                  </div>

                  {loadingFolders ? (
                    <div className="connector-loading">
                      <Loader2 size={24} className="animate-spin" />
                      <p>Loading Notion pages...</p>
                    </div>
                  ) : notionPages.length === 0 ? (
                    <div className="connector-empty">
                      <p>No Notion pages found in workspace.</p>
                      <button className="btn btn-ghost mt-2" onClick={() => setConnectorStep(1)}>Back to Providers</button>
                    </div>
                  ) : (
                    <>
                      <div className="connector-search-bar mb-3">
                        <div className="search-input-wrap">
                          <Search size={15} className="search-icon-inside" />
                          <input
                            type="text"
                            className="input-search-field"
                            placeholder="Search Notion pages..."
                            value={notionSearch}
                            onChange={e => setNotionSearch(e.target.value)}
                          />
                        </div>
                        <button
                          className="btn-select-all-badge"
                          onClick={() => {
                            if (selectedNotionPageIds.length === notionPages.length) {
                              setSelectedNotionPageIds([])
                            } else {
                              setSelectedNotionPageIds(notionPages.map(p => p.id))
                            }
                          }}
                        >
                          {selectedNotionPageIds.length === notionPages.length ? 'Deselect All' : 'Select All'}
                        </button>
                      </div>

                      <div className="folder-list channel-list">
                        {notionPages
                          .filter(p => p.title.toLowerCase().includes(notionSearch.toLowerCase()))
                          .map(page => {
                            const isSelected = selectedNotionPageIds.includes(page.id)
                            return (
                              <div
                                key={page.id}
                                className={`folder-item ${isSelected ? 'selected' : ''}`}
                                onClick={() => {
                                  setSelectedNotionPageIds(prev =>
                                    isSelected ? prev.filter(id => id !== page.id) : [...prev, page.id]
                                  )
                                }}
                              >
                                <input type="checkbox" checked={isSelected} readOnly />
                                <div className="channel-item-info">
                                  <span className="channel-name">{page.icon} {page.title}</span>
                                  <span className="channel-meta">{page.type} · Edited: {page.last_edited}</span>
                                  {page.description && <span className="channel-desc-text">{page.description}</span>}
                                </div>
                              </div>
                            )
                          })}
                      </div>

                      <div className="step-footer mt-4">
                        <button className="btn btn-ghost" onClick={() => setConnectorStep(1)}>Back</button>
                        <button
                          className="btn-provider-import btn-notion-import"
                          onClick={handleImportNotionPages}
                          disabled={selectedNotionPageIds.length === 0 || loadingFiles}
                        >
                          {loadingFiles ? <Loader2 size={16} className="animate-spin" /> : <Download size={16} />}
                          <span>Import ({selectedNotionPageIds.length}) Pages & Databases</span>
                        </button>
                      </div>
                    </>
                  )}
                </div>
              )}

              {connectorStep === 50 && (
                <div className="connector-step">
                  {renderCredVaultBanner('confluence', 'Confluence Space')}
                  <div className="step-header">
                    <h4>Select Confluence documentation spaces to import:</h4>
                    <button className="btn btn-ghost btn-xs btn-with-icon" onClick={fetchConfluenceSpaces}>
                      <RefreshCw size={12} className={loadingFolders ? 'animate-spin' : ''} /> Refresh Spaces
                    </button>
                  </div>

                  {loadingFolders ? (
                    <div className="connector-loading">
                      <Loader2 size={24} className="animate-spin" />
                      <p>Loading Confluence spaces...</p>
                    </div>
                  ) : confluenceSpaces.length === 0 ? (
                    <div className="connector-empty">
                      <p>No Confluence documentation spaces found.</p>
                      <button className="btn btn-ghost mt-2" onClick={() => setConnectorStep(1)}>Back to Providers</button>
                    </div>
                  ) : (
                    <>
                      <div className="connector-search-bar mb-3">
                        <div className="search-input-wrap">
                          <Search size={15} className="search-icon-inside" />
                          <input
                            type="text"
                            className="input-search-field"
                            placeholder="Search Confluence spaces..."
                            value={confluenceSearch}
                            onChange={e => setConfluenceSearch(e.target.value)}
                          />
                        </div>
                        <button
                          className="btn-select-all-badge"
                          onClick={() => {
                            if (selectedConfluenceSpaceKeys.length === confluenceSpaces.length) {
                              setSelectedConfluenceSpaceKeys([])
                            } else {
                              setSelectedConfluenceSpaceKeys(confluenceSpaces.map(s => s.key || s.id))
                            }
                          }}
                        >
                          {selectedConfluenceSpaceKeys.length === confluenceSpaces.length ? 'Deselect All' : 'Select All'}
                        </button>
                      </div>

                      <div className="folder-list channel-list">
                        {confluenceSpaces
                          .filter(s => s.name.toLowerCase().includes(confluenceSearch.toLowerCase()) || (s.key && s.key.toLowerCase().includes(confluenceSearch.toLowerCase())))
                          .map(sp => {
                            const spKey = sp.key || sp.id
                            const isSelected = selectedConfluenceSpaceKeys.includes(spKey)
                            return (
                              <div
                                key={sp.id}
                                className={`folder-item ${isSelected ? 'selected' : ''}`}
                                onClick={() => {
                                  setSelectedConfluenceSpaceKeys(prev =>
                                    isSelected ? prev.filter(key => key !== spKey) : [...prev, spKey]
                                  )
                                }}
                              >
                                <input type="checkbox" checked={isSelected} readOnly />
                                <div className="channel-item-info">
                                  <span className="channel-name">[{sp.key}] {sp.name}</span>
                                  <span className="channel-meta">{sp.pages_count} wiki pages · Confluence Space</span>
                                  {sp.description && <span className="channel-desc-text">{sp.description}</span>}
                                </div>
                              </div>
                            )
                          })}
                      </div>

                      <div className="step-footer mt-4">
                        <button className="btn btn-ghost" onClick={() => setConnectorStep(1)}>Back</button>
                        <button
                          className="btn-provider-import btn-confluence-import"
                          onClick={handleImportConfluenceSpaces}
                          disabled={selectedConfluenceSpaceKeys.length === 0 || loadingFiles}
                        >
                          {loadingFiles ? <Loader2 size={16} className="animate-spin" /> : <Download size={16} />}
                          <span>Import ({selectedConfluenceSpaceKeys.length}) Documentation Spaces</span>
                        </button>
                      </div>
                    </>
                  )}
                </div>
              )}

              {connectorStep === 60 && (
                <div className="connector-step">
                  {renderCredVaultBanner('sharepoint', 'Microsoft SharePoint & OneDrive')}
                  <div className="step-header">
                    <h4>Select Microsoft SharePoint libraries & OneDrive folders to import:</h4>
                    <button className="btn btn-ghost btn-xs btn-with-icon" onClick={fetchSharePointFolders}>
                      <RefreshCw size={12} className={loadingFolders ? 'animate-spin' : ''} /> Refresh Libraries
                    </button>
                  </div>

                  {loadingFolders ? (
                    <div className="connector-loading">
                      <Loader2 size={24} className="animate-spin" />
                      <p>Loading SharePoint libraries...</p>
                    </div>
                  ) : sharepointFolders.length === 0 ? (
                    <div className="connector-empty">
                      <p>No SharePoint document libraries or OneDrive shared folders found.</p>
                      <button className="btn btn-ghost mt-2" onClick={() => setConnectorStep(1)}>Back to Providers</button>
                    </div>
                  ) : (
                    <>
                      <div className="connector-search-bar mb-3">
                        <div className="search-input-wrap">
                          <Search size={15} className="search-icon-inside" />
                          <input
                            type="text"
                            className="input-search-field"
                            placeholder="Search SharePoint libraries..."
                            value={sharepointSearch}
                            onChange={e => setSharepointSearch(e.target.value)}
                          />
                        </div>
                        <button
                          className="btn-select-all-badge"
                          onClick={() => {
                            if (selectedSharePointFolderIds.length === sharepointFolders.length) {
                              setSelectedSharePointFolderIds([])
                            } else {
                              setSelectedSharePointFolderIds(sharepointFolders.map(f => f.id))
                            }
                          }}
                        >
                          {selectedSharePointFolderIds.length === sharepointFolders.length ? 'Deselect All' : 'Select All'}
                        </button>
                      </div>

                      <div className="folder-list channel-list">
                        {sharepointFolders
                          .filter(f => f.name.toLowerCase().includes(sharepointSearch.toLowerCase()))
                          .map(folder => {
                            const isSelected = selectedSharePointFolderIds.includes(folder.id)
                            return (
                              <div
                                key={folder.id}
                                className={`folder-item ${isSelected ? 'selected' : ''}`}
                                onClick={() => {
                                  setSelectedSharePointFolderIds(prev =>
                                    isSelected ? prev.filter(id => id !== folder.id) : [...prev, folder.id]
                                  )
                                }}
                              >
                                <input type="checkbox" checked={isSelected} readOnly />
                                <div className="channel-item-info">
                                  <span className="channel-name">{folder.name}</span>
                                  <span className="channel-meta">{folder.files_count} documents · {folder.type}</span>
                                  {folder.description && <span className="channel-desc-text">{folder.description}</span>}
                                </div>
                              </div>
                            )
                          })}
                      </div>

                      <div className="step-footer mt-4">
                        <button className="btn btn-ghost" onClick={() => setConnectorStep(1)}>Back</button>
                        <button
                          className="btn-provider-import btn-sharepoint-import"
                          onClick={handleImportSharePointFolders}
                          disabled={selectedSharePointFolderIds.length === 0 || loadingFiles}
                        >
                          {loadingFiles ? <Loader2 size={16} className="animate-spin" /> : <Download size={16} />}
                          <span>Import ({selectedSharePointFolderIds.length}) Document Libraries</span>
                        </button>
                      </div>
                    </>
                  )}
                </div>
              )}

              {connectorStep === 70 && (
                <div className="connector-step">
                  {renderCredVaultBanner('jira', 'Jira & Linear Projects')}
                  <div className="step-header">
                    <h4>Select Jira & Linear projects to import:</h4>
                    <button className="btn btn-ghost btn-xs btn-with-icon" onClick={fetchJiraProjects}>
                      <RefreshCw size={12} className={loadingFolders ? 'animate-spin' : ''} /> Refresh Projects
                    </button>
                  </div>

                  {loadingFolders ? (
                    <div className="connector-loading">
                      <Loader2 size={24} className="animate-spin" />
                      <p>Loading Jira projects...</p>
                    </div>
                  ) : jiraProjects.length === 0 ? (
                    <div className="connector-empty">
                      <p>No Jira or Linear projects found.</p>
                      <button className="btn btn-ghost mt-2" onClick={() => setConnectorStep(1)}>Back to Providers</button>
                    </div>
                  ) : (
                    <>
                      <div className="connector-search-bar mb-3">
                        <div className="search-input-wrap">
                          <Search size={15} className="search-icon-inside" />
                          <input
                            type="text"
                            className="input-search-field"
                            placeholder="Search projects..."
                            value={jiraSearch}
                            onChange={e => setJiraSearch(e.target.value)}
                          />
                        </div>
                        <button
                          className="btn-select-all-badge"
                          onClick={() => {
                            if (selectedJiraProjectKeys.length === jiraProjects.length) {
                              setSelectedJiraProjectKeys([])
                            } else {
                              setSelectedJiraProjectKeys(jiraProjects.map(p => p.key || p.id))
                            }
                          }}
                        >
                          {selectedJiraProjectKeys.length === jiraProjects.length ? 'Deselect All' : 'Select All'}
                        </button>
                      </div>

                      <div className="folder-list channel-list">
                        {jiraProjects
                          .filter(p => p.name.toLowerCase().includes(jiraSearch.toLowerCase()) || (p.key && p.key.toLowerCase().includes(jiraSearch.toLowerCase())))
                          .map(proj => {
                            const pKey = proj.key || proj.id
                            const isSelected = selectedJiraProjectKeys.includes(pKey)
                            return (
                              <div
                                key={proj.id}
                                className={`folder-item ${isSelected ? 'selected' : ''}`}
                                onClick={() => {
                                  setSelectedJiraProjectKeys(prev =>
                                    isSelected ? prev.filter(k => k !== pKey) : [...prev, pKey]
                                  )
                                }}
                              >
                                <input type="checkbox" checked={isSelected} readOnly />
                                <div className="channel-item-info">
                                  <span className="channel-name">[{proj.key}] {proj.name}</span>
                                  <span className="channel-meta">{proj.issues_count} issues & epics · {proj.type}</span>
                                  {proj.description && <span className="channel-desc-text">{proj.description}</span>}
                                </div>
                              </div>
                            )
                          })}
                      </div>

                      <div className="step-footer mt-4">
                        <button className="btn btn-ghost" onClick={() => setConnectorStep(1)}>Back</button>
                        <button
                          className="btn-provider-import btn-jira-import"
                          onClick={handleImportJiraProjects}
                          disabled={selectedJiraProjectKeys.length === 0 || loadingFiles}
                        >
                          {loadingFiles ? <Loader2 size={16} className="animate-spin" /> : <Download size={16} />}
                          <span>Import ({selectedJiraProjectKeys.length}) Projects & Epics</span>
                        </button>
                      </div>
                    </>
                  )}
                </div>
              )}

              {connectorStep === 80 && (
                <div className="connector-step">
                  {renderCredVaultBanner('dropbox', 'Dropbox & Box Cloud Storage')}
                  <div className="step-header">
                    <h4>Select Dropbox & Box folders to import:</h4>
                    <button className="btn btn-ghost btn-xs btn-with-icon" onClick={fetchDropboxFolders}>
                      <RefreshCw size={12} className={loadingFolders ? 'animate-spin' : ''} /> Refresh Folders
                    </button>
                  </div>

                  {loadingFolders ? (
                    <div className="connector-loading">
                      <Loader2 size={24} className="animate-spin" />
                      <p>Loading Dropbox folders...</p>
                    </div>
                  ) : dropboxFolders.length === 0 ? (
                    <div className="connector-empty">
                      <p>No Dropbox or Box shared folders found.</p>
                      <button className="btn btn-ghost mt-2" onClick={() => setConnectorStep(1)}>Back to Providers</button>
                    </div>
                  ) : (
                    <>
                      <div className="connector-search-bar mb-3">
                        <div className="search-input-wrap">
                          <Search size={15} className="search-icon-inside" />
                          <input
                            type="text"
                            className="input-search-field"
                            placeholder="Search Dropbox folders..."
                            value={dropboxSearch}
                            onChange={e => setDropboxSearch(e.target.value)}
                          />
                        </div>
                        <button
                          className="btn-select-all-badge"
                          onClick={() => {
                            if (selectedDropboxFolderIds.length === dropboxFolders.length) {
                              setSelectedDropboxFolderIds([])
                            } else {
                              setSelectedDropboxFolderIds(dropboxFolders.map(f => f.id))
                            }
                          }}
                        >
                          {selectedDropboxFolderIds.length === dropboxFolders.length ? 'Deselect All' : 'Select All'}
                        </button>
                      </div>

                      <div className="folder-list channel-list">
                        {dropboxFolders
                          .filter(f => f.name.toLowerCase().includes(dropboxSearch.toLowerCase()))
                          .map(folder => {
                            const isSelected = selectedDropboxFolderIds.includes(folder.id)
                            return (
                              <div
                                key={folder.id}
                                className={`folder-item ${isSelected ? 'selected' : ''}`}
                                onClick={() => {
                                  setSelectedDropboxFolderIds(prev =>
                                    isSelected ? prev.filter(id => id !== folder.id) : [...prev, folder.id]
                                  )
                                }}
                              >
                                <input type="checkbox" checked={isSelected} readOnly />
                                <div className="channel-item-info">
                                  <span className="channel-name">{folder.name}</span>
                                  <span className="channel-meta">{folder.files_count} files · {folder.type}</span>
                                  {folder.description && <span className="channel-desc-text">{folder.description}</span>}
                                </div>
                              </div>
                            )
                          })}
                      </div>

                      <div className="step-footer mt-4">
                        <button className="btn btn-ghost" onClick={() => setConnectorStep(1)}>Back</button>
                        <button
                          className="btn-provider-import btn-dropbox-import"
                          onClick={handleImportDropboxFolders}
                          disabled={selectedDropboxFolderIds.length === 0 || loadingFiles}
                        >
                          {loadingFiles ? <Loader2 size={16} className="animate-spin" /> : <Download size={16} />}
                          <span>Import ({selectedDropboxFolderIds.length}) Cloud Folders</span>
                        </button>
                      </div>
                    </>
                  )}
                </div>
              )}

              {connectorStep === 90 && (
                <div className="connector-step">
                  {renderCredVaultBanner('gmail', 'Gmail Workspace & Emails')}
                  <div className="step-header">
                    <h4>Select Gmail labels & email threads to import:</h4>
                    <button className="btn btn-ghost btn-xs btn-with-icon" onClick={fetchGmailThreads}>
                      <RefreshCw size={12} className={loadingFolders ? 'animate-spin' : ''} /> Refresh Labels
                    </button>
                  </div>

                  {loadingFolders ? (
                    <div className="connector-loading">
                      <Loader2 size={24} className="animate-spin" />
                      <p>Loading Gmail labels...</p>
                    </div>
                  ) : gmailLabels.length === 0 ? (
                    <div className="connector-empty">
                      <p>No Gmail labels or email thread categories found.</p>
                      <button className="btn btn-ghost mt-2" onClick={() => setConnectorStep(1)}>Back to Providers</button>
                    </div>
                  ) : (
                    <>
                      <div className="connector-search-bar mb-3">
                        <div className="search-input-wrap">
                          <Search size={15} className="search-icon-inside" />
                          <input
                            type="text"
                            className="input-search-field"
                            placeholder="Search Gmail labels..."
                            value={gmailSearch}
                            onChange={e => setGmailSearch(e.target.value)}
                          />
                        </div>
                        <button
                          className="btn-select-all-badge"
                          onClick={() => {
                            if (selectedGmailLabelIds.length === gmailLabels.length) {
                              setSelectedGmailLabelIds([])
                            } else {
                              setSelectedGmailLabelIds(gmailLabels.map(l => l.id))
                            }
                          }}
                        >
                          {selectedGmailLabelIds.length === gmailLabels.length ? 'Deselect All' : 'Select All'}
                        </button>
                      </div>

                      <div className="folder-list channel-list">
                        {gmailLabels
                          .filter(l => l.name.toLowerCase().includes(gmailSearch.toLowerCase()))
                          .map(label => {
                            const isSelected = selectedGmailLabelIds.includes(label.id)
                            return (
                              <div
                                key={label.id}
                                className={`folder-item ${isSelected ? 'selected' : ''}`}
                                onClick={() => {
                                  setSelectedGmailLabelIds(prev =>
                                    isSelected ? prev.filter(id => id !== label.id) : [...prev, label.id]
                                  )
                                }}
                              >
                                <input type="checkbox" checked={isSelected} readOnly />
                                <div className="channel-item-info">
                                  <span className="channel-name">{label.name}</span>
                                  <span className="channel-meta">{label.threads_count} threads · {label.type}</span>
                                  {label.description && <span className="channel-desc-text">{label.description}</span>}
                                </div>
                              </div>
                            )
                          })}
                      </div>

                      <div className="step-footer mt-4">
                        <button className="btn btn-ghost" onClick={() => setConnectorStep(1)}>Back</button>
                        <button
                          className="btn-provider-import btn-gmail-import"
                          onClick={handleImportGmailThreads}
                          disabled={selectedGmailLabelIds.length === 0 || loadingFiles}
                        >
                          {loadingFiles ? <Loader2 size={16} className="animate-spin" /> : <Download size={16} />}
                          <span>Import ({selectedGmailLabelIds.length}) Email Labels</span>
                        </button>
                      </div>
                    </>
                  )}
                </div>
              )}

            </div>

            {(connectorStep === 1 || connectorStep === 4) && (
              <div className="modal-footer">
                <button className="btn btn-ghost" onClick={() => setShowConnectorModal(false)}>Close</button>
                {connectorStep === 4 && (
                  <button 
                    className="btn btn-primary" 
                    disabled={selectedFileIds.length === 0 || loadingFiles}
                    onClick={handleImportFiles}
                  >
                    Import {selectedFileIds.length} File{selectedFileIds.length !== 1 ? 's' : ''}
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      <ConfirmModal
        open={!!confirmDelete}
        title="Delete File"
        message={confirmDelete ? `Are you sure you want to delete "${confirmDelete.fileName}"? This action cannot be undone.` : ''}
        confirmLabel="Delete"
        variant="danger"
        onConfirm={handleConfirmDeleteFile}
        onCancel={() => setConfirmDelete(null)}
      />

      {/* ── Move File Modal ──────────────────────────────────────────────── */}
      {showMoveModal && (
        <div className="modal-overlay" onClick={() => { if (!moving) setShowMoveModal(false) }}>
          <div className="modal move-modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">
                <MoveRight size={20} className="icon-primary" />
                <span>Move File</span>
              </h3>
              <button className="btn btn-ghost btn-icon" onClick={() => setShowMoveModal(false)} disabled={moving}>
                <X size={18} />
              </button>
            </div>

            <div className="modal-body move-modal-body">
              <div className="move-file-name">
                <FolderOpen size={16} className="icon-primary" />
                <span title={moveTarget?.fileName}>{moveTarget?.fileName}</span>
              </div>
              <p className="move-modal-hint">Select the destination collection:</p>

              {/* Search */}
              <div className="move-search-wrap">
                <Search size={15} className="move-search-icon" />
                <input
                  className="move-search-input"
                  placeholder="Search collections…"
                  value={moveSearch}
                  onChange={e => setMoveSearch(e.target.value)}
                  autoFocus
                />
              </div>

              {/* Collection list */}
              <div className="move-collection-list">
                {collections
                  .filter(c =>
                    c.id !== collection.id &&
                    c.name.toLowerCase().includes(moveSearch.toLowerCase())
                  )
                  .map(c => (
                    <button
                      key={c.id}
                      className="move-collection-item"
                      onClick={() => handleConfirmMove(c.id)}
                      disabled={moving}
                    >
                      <div className="move-col-info">
                        <FolderOpen size={18} className="icon-primary" />
                        <div>
                          <div className="move-col-name">{c.name}</div>
                          <div className="move-col-meta">{c.files?.length ?? 0} files</div>
                        </div>
                      </div>
                      {moving ? (
                        <Loader2 size={16} className="animate-spin text-primary" />
                      ) : (
                        <MoveRight size={16} className="move-col-arrow" />
                      )}
                    </button>
                  ))}

                {collections.filter(c =>
                  c.id !== collection.id &&
                  c.name.toLowerCase().includes(moveSearch.toLowerCase())
                ).length === 0 && (
                  <div className="move-empty">
                    <AlertCircle size={28} />
                    <p>{moveSearch ? 'No collections match your search' : 'No other collections available'}</p>
                  </div>
                )}
              </div>

              {moveError && (
                <div className="move-error">
                  <AlertCircle size={15} />
                  <span>{moveError}</span>
                </div>
              )}
            </div>

            <div className="modal-footer">
              <button className="btn btn-ghost" onClick={() => setShowMoveModal(false)} disabled={moving}>
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── File Viewer Modal ──────────────────────────────────────────────── */}
      {viewingFile && (
        <div className="modal-overlay" onClick={() => setViewingFile(null)}>
          <div className="modal modal-lg file-viewer-modal animate-scale-in" onClick={e => e.stopPropagation()}>
            <div className="modal-header viewer-header">
              <div className="viewer-title-wrap">
                <div className="file-icon-wrap">
                  {FILE_ICONS[viewingFile.type] || FILE_ICONS.default}
                </div>
                <div>
                  <h3 className="modal-title-text" title={viewingFile.name}>{viewingFile.name}</h3>
                  <div className="viewer-meta">
                    <span className={`badge badge-${viewingFile.type || 'mixed'}`}>
                      {(viewingFile.type || 'file').toUpperCase()}
                    </span>
                    <span>{viewingFile.size}</span>
                    {viewingContent && (
                      <>
                        <span>·</span>
                        <span>{viewingContent.length} chars</span>
                        <span>·</span>
                        <span>{viewingContent.split(/\s+/).filter(Boolean).length} words</span>
                      </>
                    )}
                  </div>
                </div>
              </div>
              <button className="btn btn-ghost btn-icon" onClick={() => setViewingFile(null)}>
                <X size={18} />
              </button>
            </div>

            <div className="viewer-toolbar">
              <div className="viewer-search-box">
                <Search size={14} className="viewer-search-icon" />
                <input
                  type="text"
                  className="viewer-search-input"
                  placeholder="Search inside file..."
                  value={contentSearch}
                  onChange={e => setContentSearch(e.target.value)}
                />
                {contentSearch && (
                  <button className="btn-clear-search" onClick={() => setContentSearch('')}>
                    <X size={12} />
                  </button>
                )}
              </div>
              <div className="viewer-toolbar-actions">
                <button className="btn btn-ghost btn-xs btn-with-icon" onClick={handleCopyContent} disabled={loadingContent}>
                  {copiedContent ? <Check size={14} className="text-success" /> : <Copy size={14} />}
                  <span>{copiedContent ? 'Copied!' : 'Copy'}</span>
                </button>
                <button className="btn btn-secondary btn-xs btn-with-icon" onClick={handleDownloadContent} disabled={loadingContent}>
                  <Download size={14} />
                  <span>Download .txt</span>
                </button>
              </div>
            </div>

            <div className="modal-body viewer-body">
              {loadingContent ? (
                <div className="viewer-loading">
                  <Loader2 size={28} className="animate-spin text-primary" />
                  <p>Loading file content...</p>
                </div>
              ) : (
                <div className="viewer-content-container">
                  <pre className="viewer-code-block">
                    <code>
                      {contentSearch
                        ? viewingContent.split(new RegExp(`(${contentSearch.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi')).map((part, idx) =>
                            part.toLowerCase() === contentSearch.toLowerCase() ? (
                              <mark key={idx} className="viewer-highlight">{part}</mark>
                            ) : (
                              part
                            )
                          )
                        : viewingContent}
                    </code>
                  </pre>
                </div>
              )}
            </div>

            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setViewingFile(null)}>Close</button>
            </div>
          </div>
        </div>
      )}
    </AppLayout>
  )
}



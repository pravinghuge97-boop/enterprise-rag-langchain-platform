export const API_BASE = '/api'

export async function fetchCollections() {
  const res = await fetch(`${API_BASE}/collections`, {
    headers: { ...authHeaders() }
  })
  if (!res.ok) throw new Error('Failed to fetch collections')
  return res.json()
}

export async function createCollection(name, description) {
  const res = await fetch(`${API_BASE}/collections`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...authHeaders() },
    body: JSON.stringify({ name, description })
  })
  if (!res.ok) throw new Error('Failed to create collection')
  return res.json()
}

export async function getCollection(id) {
  const res = await fetch(`${API_BASE}/collections/${id}`, {
    headers: { ...authHeaders() }
  })
  if (!res.ok) throw new Error('Failed to get collection')
  return res.json()
}

export async function deleteCollection(id) {
  const res = await fetch(`${API_BASE}/collections/${id}`, {
    method: 'DELETE',
    headers: { ...authHeaders() }
  })
  if (!res.ok) throw new Error('Failed to delete collection')
  return res.json()
}

export async function updateCollection(id, data) {
  const res = await fetch(`${API_BASE}/collections/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', ...authHeaders() },
    body: JSON.stringify(data)
  })
  if (!res.ok) throw new Error('Failed to update collection')
  return res.json()
}

export async function uploadFiles(collectionId, files) {
  const formData = new FormData()
  Array.from(files).forEach(f => formData.append('files', f))
  
  const res = await fetch(`${API_BASE}/collections/${collectionId}/upload`, {
    method: 'POST',
    headers: { ...authHeaders() },
    body: formData
  })
  if (!res.ok) throw new Error('Failed to upload files')
  return res.json()
}

export async function uploadUrl(collectionId, url) {
  const res = await fetch(`${API_BASE}/collections/${collectionId}/upload-url`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...authHeaders() },
    body: JSON.stringify({ url })
  })
  if (!res.ok) throw new Error('Failed to upload url')
  return res.json()
}

export async function shareCollection(collectionId, userIds, permission) {
  const res = await fetch(`${API_BASE}/collections/${collectionId}/share`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...authHeaders() },
    body: JSON.stringify({ user_ids: userIds, permission })
  })
  if (!res.ok) throw new Error('Failed to share collection')
  return res.json()
}

export async function getSharedCollections() {
  const res = await fetch(`${API_BASE}/collections/shared-with-me`, {
    headers: { ...authHeaders() }
  })
  if (!res.ok) throw new Error('Failed to fetch shared collections')
  return res.json()
}

export async function revokeCollectionShare(collectionId, userId) {
  const res = await fetch(`${API_BASE}/collections/${collectionId}/share/${userId}`, {
    method: 'DELETE',
    headers: { ...authHeaders() }
  })
  if (!res.ok) throw new Error('Failed to revoke collection share')
  return res.json()
}

export function authHeaders() {
  const token = localStorage.getItem('rag_token')
  return token ? { Authorization: `Bearer ${token}` } : {}
}

export async function getPipelines() {
  const res = await fetch(`${API_BASE}/pipeline`, {
    headers: { ...authHeaders() }
  })
  if (!res.ok) throw new Error('Failed to fetch pipelines')
  return res.json()
}

export async function deletePipeline(id) {
  const res = await fetch(`${API_BASE}/pipeline/${id}`, {
    method: 'DELETE',
    headers: { ...authHeaders() }
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Failed to delete pipeline' }))
    throw new Error(err.detail || 'Failed to delete pipeline')
  }
  return res.json()
}

export async function updatePipeline(id, data) {
  const res = await fetch(`${API_BASE}/pipeline/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', ...authHeaders() },
    body: JSON.stringify(data)
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Failed to update pipeline' }))
    throw new Error(err.detail || 'Failed to update pipeline')
  }
  return res.json()
}

// Note: runPipeline uses EventSource in the component for SSE streaming, 
// so we don't put a simple fetch wrapper here for the POST request unless we 
// manage the EventSource entirely here. We'll handle it in the PipelinePage component.

export async function fetchAvailableModels() {
  const res = await fetch(`${API_BASE}/models/available`, {
    headers: { ...authHeaders() }
  })
  if (!res.ok) throw new Error('Failed to fetch available models')
  return res.json()
}

export async function fetchAvailableTools() {
  const res = await fetch(`${API_BASE}/models/tools`, {
    headers: { ...authHeaders() }
  })
  if (!res.ok) throw new Error('Failed to fetch tools')
  return res.json()
}

export async function sendChat(collectionId, query, llmModel, sessionId = null, toolId = null) {
  const res = await fetch(`${API_BASE}/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...authHeaders() },
    body: JSON.stringify({ collectionId, query, llmModel, sessionId, toolId })
  })
  if (!res.ok) {
     const error = await res.json().catch(() => ({}))
     throw new Error(error.detail || 'Failed to send chat')
  }
  return res.json()
}

export async function getChatHistory() {
  const res = await fetch(`${API_BASE}/chat/history`, {
    headers: { ...authHeaders() }
  })
  if (!res.ok) throw new Error('Failed to fetch chat history')
  return res.json()
}

export async function saveChatHistory(sessionData) {
  const res = await fetch(`${API_BASE}/chat/history`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...authHeaders() },
    body: JSON.stringify(sessionData)
  })
  if (!res.ok) throw new Error('Failed to save chat history')
  return res.json()
}

export async function deleteChatHistory(sessionId) {
  const res = await fetch(`${API_BASE}/chat/history/${sessionId}`, {
    method: 'DELETE',
    headers: { ...authHeaders() }
  })
  if (!res.ok) throw new Error('Failed to delete chat history')
  return res.json()
}

export async function shareChat(sessionId, userIds, permission) {
  const res = await fetch(`${API_BASE}/chat/session/${sessionId}/share`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...authHeaders() },
    body: JSON.stringify({ user_ids: userIds, permission })
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Failed to share chat' }))
    throw new Error(err.detail || 'Failed to share chat')
  }
  return res.json()
}

export async function getSharedChats() {
  const res = await fetch(`${API_BASE}/chat/shared-with-me`, {
    headers: { ...authHeaders() }
  })
  if (!res.ok) throw new Error('Failed to fetch shared chats')
  return res.json()
}

export async function getSharedChat(sessionId) {
  const res = await fetch(`${API_BASE}/chat/shared/${sessionId}`, {
    headers: { ...authHeaders() }
  })
  if (!res.ok) {
     const err = await res.json().catch(() => ({}))
     throw new Error(err.detail || 'Failed to fetch shared chat')
  }
  return res.json()
}

export async function revokeShare(sessionId, userId) {
  const res = await fetch(`${API_BASE}/chat/session/${sessionId}/share/${userId}`, {
    method: 'DELETE',
    headers: { ...authHeaders() }
  })
  if (!res.ok) throw new Error('Failed to revoke share')
  return res.json()
}

export async function getNotifications() {
  const res = await fetch(`${API_BASE}/notifications`, {
    headers: { ...authHeaders() }
  })
  if (!res.ok) throw new Error('Failed to fetch notifications')
  return res.json()
}

export async function markNotificationRead(notificationId) {
  const res = await fetch(`${API_BASE}/notifications/${notificationId}/read`, {
    method: 'POST',
    headers: { ...authHeaders() }
  })
  if (!res.ok) throw new Error('Failed to update notification')
  return res.json()
}

export async function markAllNotificationsRead() {
  const res = await fetch(`${API_BASE}/notifications/mark-all-read`, {
    method: 'POST',
    headers: { ...authHeaders() }
  })
  if (!res.ok) throw new Error('Failed to mark all notifications read')
  return res.json()
}

export async function deleteNotification(notificationId) {
  const res = await fetch(`${API_BASE}/notifications/${notificationId}`, {
    method: 'DELETE',
    headers: { ...authHeaders() }
  })
  if (!res.ok) throw new Error('Failed to delete notification')
  return res.json()
}

export async function deleteAllNotifications() {
  const res = await fetch(`${API_BASE}/notifications`, {
    method: 'DELETE',
    headers: { ...authHeaders() }
  })
  if (!res.ok) throw new Error('Failed to delete all notifications')
  return res.json()
}

export async function fetchDashboardStats() {
  const res = await fetch(`${API_BASE}/dashboard/stats`, {
    headers: { ...authHeaders() }
  })
  if (!res.ok) throw new Error('Failed to fetch stats')
  return res.json()
}

export async function login(identifier, password) {
  const res = await fetch(`${API_BASE}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ identifier, password })
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    throw new Error(err.detail || 'Login failed')
  }
  return res.json()
}

export async function signup(email, password) {
  const res = await fetch(`${API_BASE}/auth/signup`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password })
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    throw new Error(err.detail || 'Signup failed')
  }
  return res.json()
}

export async function getMe() {
  const res = await fetch(`${API_BASE}/auth/me`, {
    headers: { ...authHeaders() }
  })
  if (!res.ok) {
    throw new Error('Failed to load current user')
  }
  return res.json()
}

export async function getUsers() {
  const res = await fetch(`${API_BASE}/auth/users`, {
    headers: { ...authHeaders() }
  })
  if (!res.ok) throw new Error('Failed to fetch users')
  return res.json()
}

export async function createUser(email, password, role = 'user') {
  const res = await fetch(`${API_BASE}/auth/users`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...authHeaders() },
    body: JSON.stringify({ email, password, role })
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Failed to create user' }))
    throw new Error(err.detail || 'Failed to create user')
  }
  return res.json()
}

export async function deleteUser(userId) {
  const res = await fetch(`${API_BASE}/auth/users/${userId}`, {
    method: 'DELETE',
    headers: { ...authHeaders() }
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Failed to delete user' }))
    throw new Error(err.detail || 'Failed to delete user')
  }
  return res.json()
}

export async function deleteFile(collectionId, fileId) {
  const res = await fetch(`${API_BASE}/collections/${collectionId}/files/${fileId}`, {
    method: 'DELETE',
    headers: { ...authHeaders() }
  })
  if (!res.ok) throw new Error('Failed to delete file')
  return res.json()
}

export async function moveFile(sourceCollectionId, fileId, targetCollectionId) {
  const res = await fetch(`${API_BASE}/collections/${sourceCollectionId}/files/${fileId}/move`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...authHeaders() },
    body: JSON.stringify({ target_collection_id: targetCollectionId })
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Failed to move file' }))
    throw new Error(err.detail || 'Failed to move file')
  }
  return res.json()
}


export async function cleanAll() {
  const res = await fetch(`${API_BASE}/auth/clean-all`, {
    method: 'DELETE',
    headers: { ...authHeaders() }
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Failed to clean all data' }))
    throw new Error(err.detail || 'Failed to clean all data')
  }
  return res.json()
}

export async function fetchAnalytics() {
  const res = await fetch(`${API_BASE}/analytics`, {
    headers: { ...authHeaders() }
  })
  if (!res.ok) throw new Error('Failed to fetch analytics')
  return res.json()
}

export async function fetchAnalyticsByUser() {
  const res = await fetch(`${API_BASE}/analytics/by-user`, {
    headers: { ...authHeaders() }
  })
  if (!res.ok) throw new Error('Failed to fetch user analytics')
  return res.json()
}

export async function getGoogleDriveAuthUrl() {
  const res = await fetch(`${API_BASE}/connectors/google-drive/auth`, {
    method: 'POST',
    headers: { ...authHeaders() }
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Failed to initiate Google Drive authentication' }))
    throw new Error(err.detail || 'Failed to initiate Google Drive authentication')
  }
  return res.json()
}

export async function fetchGoogleDriveFolders() {
  const res = await fetch(`${API_BASE}/connectors/google-drive/folders`, {
    headers: { ...authHeaders() }
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Failed to fetch Google Drive folders' }))
    throw new Error(err.detail || 'Failed to fetch Google Drive folders')
  }
  return res.json()
}

export async function fetchGoogleDriveFiles(folderId) {
  const res = await fetch(`${API_BASE}/connectors/google-drive/folders/${folderId}/files`, {
    headers: { ...authHeaders() }
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Failed to fetch Google Drive files' }))
    throw new Error(err.detail || 'Failed to fetch Google Drive files')
  }
  return res.json()
}

export async function importGoogleDriveFiles(collectionId, folderId, fileIds) {
  const res = await fetch(`${API_BASE}/connectors/google-drive/import`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...authHeaders() },
    body: JSON.stringify({ collectionId, folderId, fileIds })
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Failed to import Google Drive files' }))
    throw new Error(err.detail || 'Failed to import Google Drive files')
  }
  return res.json()
}

export async function syncCollectionConnector(collectionId) {
  const res = await fetch(`${API_BASE}/connectors/google-drive/sync/${collectionId}`, {
    method: 'POST',
    headers: { ...authHeaders() }
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Failed to sync collection connector' }))
    throw new Error(err.detail || 'Failed to sync collection connector')
  }
  return res.json()
}

export async function getFileContent(collectionId, fileId) {
  const res = await fetch(`${API_BASE}/collections/${encodeURIComponent(collectionId)}/files/${encodeURIComponent(fileId)}/content`, {
    headers: { ...authHeaders() }
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Failed to fetch file content' }))
    throw new Error(err.detail || 'Failed to fetch file content')
  }
  return res.json()
}

export async function getSlackAuthUrl() {
  const res = await fetch(`${API_BASE}/connectors/slack/auth`, {
    method: 'POST',
    headers: { ...authHeaders() }
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Failed to get Slack auth URL' }))
    throw new Error(err.detail || 'Failed to get Slack auth URL')
  }
  return res.json()
}

export async function fetchSlackChannels() {
  const res = await fetch(`${API_BASE}/connectors/slack/channels`, {
    headers: { ...authHeaders() }
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Failed to fetch Slack channels' }))
    throw new Error(err.detail || 'Failed to fetch Slack channels')
  }
  return res.json()
}

export async function importSlackChannels(collectionId, channelIds) {
  const res = await fetch(`${API_BASE}/connectors/slack/import`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...authHeaders() },
    body: JSON.stringify({ collectionId, channelIds })
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Failed to import Slack channels' }))
    throw new Error(err.detail || 'Failed to import Slack channels')
  }
  return res.json()
}

export async function fetchWhatsAppGroups() {
  const res = await fetch(`${API_BASE}/connectors/whatsapp/groups`, {
    headers: { ...authHeaders() }
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Failed to fetch WhatsApp groups' }))
    throw new Error(err.detail || 'Failed to fetch WhatsApp groups')
  }
  return res.json()
}

export async function importWhatsAppGroups(collectionId, groupIds) {
  const res = await fetch(`${API_BASE}/connectors/whatsapp/import`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...authHeaders() },
    body: JSON.stringify({ collectionId, groupIds })
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Failed to import WhatsApp groups' }))
    throw new Error(err.detail || 'Failed to import WhatsApp groups')
  }
  return res.json()
}

export async function fetchGitHubRepos() {
  const res = await fetch(`${API_BASE}/connectors/github/repos`, {
    headers: { ...authHeaders() }
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Failed to fetch GitHub repositories' }))
    throw new Error(err.detail || 'Failed to fetch GitHub repositories')
  }
  return res.json()
}

export async function importGitHubRepos(collectionId, repoNames) {
  const res = await fetch(`${API_BASE}/connectors/github/import`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...authHeaders() },
    body: JSON.stringify({ collectionId, repoNames })
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Failed to import GitHub repositories' }))
    throw new Error(err.detail || 'Failed to import GitHub repositories')
  }
  return res.json()
}

export async function fetchNotionPages() {
  const res = await fetch(`${API_BASE}/connectors/notion/pages`, {
    headers: { ...authHeaders() }
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Failed to fetch Notion pages' }))
    throw new Error(err.detail || 'Failed to fetch Notion pages')
  }
  return res.json()
}

export async function importNotionPages(collectionId, pageIds) {
  const res = await fetch(`${API_BASE}/connectors/notion/import`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...authHeaders() },
    body: JSON.stringify({ collectionId, pageIds })
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Failed to import Notion pages' }))
    throw new Error(err.detail || 'Failed to import Notion pages')
  }
  return res.json()
}

export async function fetchConfluenceSpaces() {
  const res = await fetch(`${API_BASE}/connectors/confluence/spaces`, {
    headers: { ...authHeaders() }
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Failed to fetch Confluence spaces' }))
    throw new Error(err.detail || 'Failed to fetch Confluence spaces')
  }
  return res.json()
}

export async function importConfluenceSpaces(collectionId, spaceKeys) {
  const res = await fetch(`${API_BASE}/connectors/confluence/import`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...authHeaders() },
    body: JSON.stringify({ collectionId, spaceKeys })
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Failed to import Confluence spaces' }))
    throw new Error(err.detail || 'Failed to import Confluence spaces')
  }
  return res.json()
}

export async function fetchSharePointFolders() {
  const res = await fetch(`${API_BASE}/connectors/sharepoint/folders`, {
    headers: { ...authHeaders() }
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Failed to fetch SharePoint folders' }))
    throw new Error(err.detail || 'Failed to fetch SharePoint folders')
  }
  return res.json()
}

export async function importSharePointFolders(collectionId, folderIds) {
  const res = await fetch(`${API_BASE}/connectors/sharepoint/import`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...authHeaders() },
    body: JSON.stringify({ collectionId, folderIds })
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Failed to import SharePoint folders' }))
    throw new Error(err.detail || 'Failed to import SharePoint folders')
  }
  return res.json()
}

export async function fetchJiraProjects() {
  const res = await fetch(`${API_BASE}/connectors/jira/projects`, {
    headers: { ...authHeaders() }
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Failed to fetch Jira projects' }))
    throw new Error(err.detail || 'Failed to fetch Jira projects')
  }
  return res.json()
}

export async function importJiraProjects(collectionId, projectKeys) {
  const res = await fetch(`${API_BASE}/connectors/jira/import`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...authHeaders() },
    body: JSON.stringify({ collectionId, projectKeys })
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Failed to import Jira projects' }))
    throw new Error(err.detail || 'Failed to import Jira projects')
  }
  return res.json()
}

export async function fetchDropboxFolders() {
  const res = await fetch(`${API_BASE}/connectors/dropbox/folders`, {
    headers: { ...authHeaders() }
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Failed to fetch Dropbox folders' }))
    throw new Error(err.detail || 'Failed to fetch Dropbox folders')
  }
  return res.json()
}

export async function importDropboxFolders(collectionId, folderIds) {
  const res = await fetch(`${API_BASE}/connectors/dropbox/import`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...authHeaders() },
    body: JSON.stringify({ collectionId, folderIds })
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Failed to import Dropbox folders' }))
    throw new Error(err.detail || 'Failed to import Dropbox folders')
  }
  return res.json()
}

export async function fetchGmailThreads() {
  const res = await fetch(`${API_BASE}/connectors/gmail/threads`, {
    headers: { ...authHeaders() }
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Failed to fetch Gmail threads' }))
    throw new Error(err.detail || 'Failed to fetch Gmail threads')
  }
  return res.json()
}

export async function importGmailThreads(collectionId, labelIds) {
  const res = await fetch(`${API_BASE}/connectors/gmail/import`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...authHeaders() },
    body: JSON.stringify({ collectionId, labelIds })
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Failed to import Gmail threads' }))
    throw new Error(err.detail || 'Failed to import Gmail threads')
  }
  return res.json()
}

export async function saveConnectorCredentials(provider, token, extraData = {}) {
  const res = await fetch(`${API_BASE}/connectors/credentials/save`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...authHeaders() },
    body: JSON.stringify({ provider, token, extra_data: extraData })
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Failed to save credentials' }))
    throw new Error(err.detail || 'Failed to save credentials')
  }
  return res.json()
}

export async function deleteConnectorCredentials(provider) {
  const res = await fetch(`${API_BASE}/connectors/credentials/${provider}`, {
    method: 'DELETE',
    headers: { ...authHeaders() }
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Failed to delete credentials' }))
    throw new Error(err.detail || 'Failed to delete credentials')
  }
  return res.json()
}

export async function fetchConnectorCredentialsStatus() {
  const res = await fetch(`${API_BASE}/connectors/credentials/status`, {
    headers: { ...authHeaders() }
  })
  if (!res.ok) {
    return {}
  }
  return res.json()
}

export async function fetchSlackWorkspaces() {
  const res = await fetch(`${API_BASE}/connectors/slack/workspaces`, {
    headers: { ...authHeaders() }
  })
  if (!res.ok) {
    return []
  }
  return res.json()
}

export async function deleteSlackWorkspace(workspaceId) {
  const res = await fetch(`${API_BASE}/connectors/slack/workspaces/${workspaceId}`, {
    method: 'DELETE',
    headers: { ...authHeaders() }
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Failed to disconnect workspace' }))
    throw new Error(err.detail || 'Failed to disconnect workspace')
  }
  return res.json()
}

export async function saveSlackWorkspace(data) {
  const res = await fetch(`${API_BASE}/connectors/slack/workspaces/save`, {
    method: 'POST',
    headers: { ...authHeaders(), 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Failed to save workspace' }))
    throw new Error(err.detail || 'Failed to save workspace')
  }
  return res.json()
}

export async function syncSlackWorkspace(projectId) {
  const res = await fetch(`${API_BASE}/connectors/slack/sync`, {
    method: 'POST',
    headers: { ...authHeaders(), 'Content-Type': 'application/json' },
    body: JSON.stringify({ project_id: projectId })
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Failed to sync Slack messages' }))
    throw new Error(err.detail || 'Failed to sync Slack messages')
  }
  return res.json()
}

export async function buildSlackThreads(projectId) {
  const res = await fetch(`${API_BASE}/connectors/slack/threads/build`, {
    method: 'POST',
    headers: { ...authHeaders(), 'Content-Type': 'application/json' },
    body: JSON.stringify({ project_id: projectId })
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Failed to build thread conversations' }))
    throw new Error(err.detail || 'Failed to build thread conversations')
  }
  return res.json()
}

export async function downloadSlackFiles(projectId) {
  const res = await fetch(`${API_BASE}/connectors/slack/files/download`, {
    method: 'POST',
    headers: { ...authHeaders(), 'Content-Type': 'application/json' },
    body: JSON.stringify({ project_id: projectId })
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Failed to download Slack file attachments' }))
    throw new Error(err.detail || 'Failed to download Slack file attachments')
  }
  return res.json()
}

export async function extractSlackFiles(projectId) {
  const res = await fetch(`${API_BASE}/connectors/slack/files/extract`, {
    method: 'POST',
    headers: { ...authHeaders(), 'Content-Type': 'application/json' },
    body: JSON.stringify({ project_id: projectId })
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Failed to extract Slack Knowledge Documents' }))
    throw new Error(err.detail || 'Failed to extract Slack Knowledge Documents')
  }
  return res.json()
}

export async function chunkSlackData(projectId, maxChunkSize = 500, overlapSize = 100) {
  const res = await fetch(`${API_BASE}/connectors/slack/chunking/semantic`, {
    method: 'POST',
    headers: { ...authHeaders(), 'Content-Type': 'application/json' },
    body: JSON.stringify({
      project_id: projectId,
      max_chunk_size: maxChunkSize,
      overlap_size: overlapSize
    })
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Failed to perform semantic chunking' }))
    throw new Error(err.detail || 'Failed to perform semantic chunking')
  }
  return res.json()
}

export async function generateSlackEmbeddings(projectId) {
  const res = await fetch(`${API_BASE}/connectors/slack/embeddings/generate`, {
    method: 'POST',
    headers: { ...authHeaders(), 'Content-Type': 'application/json' },
    body: JSON.stringify({ project_id: projectId })
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Failed to generate embeddings' }))
    throw new Error(err.detail || 'Failed to generate embeddings')
  }
  return res.json()
}

export async function syncAllSlackData(projectId, workspaceId = null) {
  const body = { project_id: projectId }
  if (workspaceId) body.workspace_id = workspaceId
  const res = await fetch(`${API_BASE}/connectors/slack/sync/all`, {
    method: 'POST',
    headers: { ...authHeaders(), 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Failed to sync Slack workspace data' }))
    throw new Error(err.detail || 'Failed to sync Slack workspace data')
  }
  return res.json()
}

export async function syncSlackIncremental(collectionId) {
  const res = await fetch(`${API_BASE}/connectors/slack/sync`, {
    method: 'POST',
    headers: { ...authHeaders(), 'Content-Type': 'application/json' },
    body: JSON.stringify({ project_id: collectionId })
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Failed to sync Slack messages' }))
    throw new Error(err.detail || 'Failed to sync Slack messages')
  }
  return res.json()
}

export async function selectSlackChannels(data) {
  const res = await fetch(`${API_BASE}/connectors/slack/channels/select`, {
    method: 'POST',
    headers: { ...authHeaders(), 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Failed to save channel selection' }))
    throw new Error(err.detail || 'Failed to save channel selection')
  }
  return res.json()
}











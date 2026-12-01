import React, { useState, useEffect } from 'react'
import * as api from '../api'
import { useAuth } from '../context/AuthContext'
import { useApp } from '../context/AppContext'
import ConfirmModal from './ConfirmModal'
import { Modal } from './ui/Modal'
import { Button } from './ui/Button'
import { Label } from './ui/Input'
import { Share2, Link2, Check, Users, Eye, Edit2, AlertCircle } from 'lucide-react'

export default function ShareCollectionModal({ open, onClose, collectionId, collectionName }) {
  const { user: currentUser } = useAuth()
  const { refreshSharedCollections } = useApp()
  const [users, setUsers] = useState([])
  const [selectedUserIds, setSelectedUserIds] = useState([])
  const [permission, setPermission] = useState('view')
  const [loading, setLoading] = useState(false)
  const [copying, setCopying] = useState(false)
  const [error, setError] = useState('')
  const [successModal, setSuccessModal] = useState(false)

  useEffect(() => {
    if (open) {
      setError('')
      setSelectedUserIds([])
      api.getUsers().then(res => {
        setUsers(res.filter(u => String(u.id) !== String(currentUser?.id)))
      }).catch(err => {
        console.error(err)
        setError('Failed to load user list: ' + (err.message || 'Error'))
      })
    }
  }, [open, currentUser])

  const handleShare = async () => {
    if (!collectionId) {
      setError('No collection found to share.')
      return
    }
    if (selectedUserIds.length === 0) {
      setError('Please select a user to share with.')
      return
    }
    setError('')
    setLoading(true)
    try {
      await api.shareCollection(collectionId, selectedUserIds, permission)
      if (refreshSharedCollections) await refreshSharedCollections()
      onClose?.()
      setSuccessModal(true)
    } catch (e) {
      console.error(e)
      setError(e.message || 'Failed to share collection')
    } finally {
      setLoading(false)
    }
  }

  const handleCopyLink = async () => {
    if (!collectionId) return
    const link = `${window.location.origin}/collections/${collectionId}`
    try {
      await navigator.clipboard.writeText(link)
      setCopying(true)
      setTimeout(() => setCopying(false), 2000)
    } catch (e) {
      console.error('Failed to copy link', e)
    }
  }

  return (
    <>
      <ConfirmModal
        open={successModal}
        title="Collection Shared!"
        message="The collection has been shared successfully with the selected user."
        confirmLabel="OK"
        variant="info"
        showCancel={false}
        onConfirm={() => setSuccessModal(false)}
        onCancel={() => setSuccessModal(false)}
      />

      <Modal
        open={open}
        onClose={onClose}
        title="Share Collection"
        icon={Share2}
        footer={
          <div className="flex items-center justify-between w-full">
            <Button
              variant="outline"
              size="sm"
              icon={copying ? Check : Link2}
              onClick={handleCopyLink}
              disabled={!collectionId}
            >
              {copying ? 'Copied!' : 'Copy Link'}
            </Button>

            <div className="flex items-center gap-2">
              <Button variant="ghost" size="sm" onClick={onClose}>
                Cancel
              </Button>
              <Button
                variant="primary"
                size="sm"
                icon={Share2}
                loading={loading}
                disabled={selectedUserIds.length === 0 || !collectionId}
                onClick={handleShare}
              >
                Share
              </Button>
            </div>
          </div>
        }
      >
        <div className="space-y-4">
          <div>
            <span className="text-xs text-zinc-400 font-medium block mb-1">Collection Name:</span>
            <div className="text-sm font-semibold text-zinc-100 truncate p-2.5 rounded-lg bg-zinc-950/60 border border-zinc-800">
              {collectionName || 'Document Collection'}
            </div>
          </div>

          <div>
            <Label className="flex items-center gap-1.5">
              <Users size={14} className="text-indigo-400" />
              Select User
            </Label>
            <select
              className="w-full p-2.5 rounded-lg bg-zinc-950 border border-zinc-800 text-xs font-medium text-zinc-100 focus:border-indigo-500 focus:outline-none"
              value={selectedUserIds[0] || ''}
              onChange={e => {
                setError('')
                setSelectedUserIds(e.target.value ? [e.target.value] : [])
              }}
            >
              <option value="">Select a team member...</option>
              {users.map(u => (
                <option key={u.id} value={u.id}>
                  {u.username} ({u.email})
                </option>
              ))}
            </select>
          </div>

          <div>
            <Label className="flex items-center gap-1.5">
              {permission === 'view' ? <Eye size={14} className="text-cyan-400" /> : <Edit2 size={14} className="text-amber-400" />}
              Access Permission
            </Label>
            <select
              className="w-full p-2.5 rounded-lg bg-zinc-950 border border-zinc-800 text-xs font-medium text-zinc-100 focus:border-indigo-500 focus:outline-none"
              value={permission}
              onChange={e => setPermission(e.target.value)}
            >
              <option value="view">Can view (Read-only)</option>
              <option value="edit">Can edit (Collaborative)</option>
            </select>
          </div>

          {error && (
            <div className="flex items-center gap-2 p-3 rounded-lg bg-rose-500/10 border border-rose-500/20 text-xs text-rose-400">
              <AlertCircle size={16} className="shrink-0" />
              <span>{error}</span>
            </div>
          )}
        </div>
      </Modal>
    </>
  )
}

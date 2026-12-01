import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useApp } from '../context/AppContext'
import AppLayout from '../components/AppLayout'
import ConfirmModal from '../components/ConfirmModal'
import ShareCollectionModal from '../components/ShareCollectionModal'
import { 
  FileText, Globe, FolderOpen, Search, Plus, 
  Trash2, Edit2, Share2, FolderPlus, Layers, FileX, ArrowRight
} from 'lucide-react'
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '../components/ui/Card'
import { Button } from '../components/ui/Button'
import { Badge } from '../components/ui/Badge'
import { Input, Label } from '../components/ui/Input'
import { Modal } from '../components/ui/Modal'

const TYPE_ICONS = {
  pdf: <FileText size={18} className="text-rose-400" />,
  txt: <FileText size={18} className="text-cyan-400" />,
  url: <Globe size={18} className="text-emerald-400" />,
  mixed: <Layers size={18} className="text-indigo-400" />
}

const TYPE_BADGES = { 
  pdf: 'destructive', 
  txt: 'cyan', 
  url: 'success', 
  mixed: 'default' 
}

export default function CollectionsPage() {
  const { collections, sharedCollections, addCollection, deleteCollection, updateCollection } = useApp()
  const navigate = useNavigate()

  const [showModal, setShowModal] = useState(false)
  const [newName, setNewName] = useState('')
  const [newDesc, setNewDesc] = useState('')
  const [creating, setCreating] = useState(false)
  const [search, setSearch] = useState('')
  const [deleteModal, setDeleteModal] = useState({ open: false, collection: null })
  const [editModal, setEditModal] = useState({ open: false, collection: null, name: '', description: '' })
  const [shareModal, setShareModal] = useState({ open: false, collection: null })
  const [alertModal, setAlertModal] = useState({ open: false, title: '', message: '' })

  const showAlert = (title, message) => setAlertModal({ open: true, title, message })

  const openDeleteModal = (e, c) => { e.stopPropagation(); setDeleteModal({ open: true, collection: c }) }
  const closeDeleteModal = () => setDeleteModal({ open: false, collection: null })
  const handleConfirmDelete = async () => {
    if (!deleteModal.collection) return
    try {
      await deleteCollection(deleteModal.collection.id)
      closeDeleteModal()
    } catch (err) {
      console.error(err)
      showAlert('Delete Failed', 'Failed to delete collection. Please try again.')
    }
  }

  const openEditModal = (e, c) => {
    e.stopPropagation()
    setEditModal({ open: true, collection: c, name: c.name, description: c.description || '' })
  }
  const closeEditModal = () => setEditModal({ open: false, collection: null, name: '', description: '' })
  const handleConfirmEdit = async () => {
    if (!editModal.collection) return
    const trimmedName = editModal.name.trim()
    if (!trimmedName) return
    try {
      await updateCollection(editModal.collection.id, {
        name: trimmedName,
        description: editModal.description.trim()
      })
      closeEditModal()
    } catch (err) {
      console.error(err)
      showAlert('Update Failed', 'Failed to update collection. Please try again.')
    }
  }

  const filtered = collections.filter(c =>
    c.name.toLowerCase().includes(search.toLowerCase()) ||
    c.description.toLowerCase().includes(search.toLowerCase())
  )

  const filteredShared = sharedCollections.filter(c =>
    c.name.toLowerCase().includes(search.toLowerCase()) ||
    c.description?.toLowerCase().includes(search.toLowerCase())
  )

  const handleCreate = async () => {
    if (!newName.trim()) return
    setCreating(true)
    try {
      const col = await addCollection(newName.trim(), newDesc.trim())
      setShowModal(false)
      setNewName(''); setNewDesc('')
      navigate(`/collections/${col.id}`)
    } catch (err) {
      console.error(err)
    } finally {
      setCreating(false)
    }
  }

  const totalFiles = (c) => (c.files ? c.files.length : 0)
  const totalChunks = (c) => (c.files ? c.files.reduce((s, f) => s + (f.chunks || 0), 0) : 0)

  return (
    <AppLayout
      title="Collections"
      actions={
        <Button variant="primary" icon={Plus} onClick={() => setShowModal(true)}>
          New Collection
        </Button>
      }
    >
      <div className="space-y-6 max-w-7xl mx-auto pb-10 animate-in fade-in duration-300">

        {/* Search Bar & Header Filter */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="w-full sm:max-w-md">
            <Input
              icon={Search}
              placeholder="Search collections by name or description..."
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>
          <div className="text-xs text-zinc-400 self-end sm:self-auto">
            Showing <span className="font-semibold text-zinc-200">{filtered.length}</span> collections
          </div>
        </div>

        {/* Collections Grid */}
        {filtered.length === 0 ? (
          <div className="text-center py-16 border border-dashed border-zinc-800 rounded-2xl bg-zinc-900/30">
            <div className="p-4 rounded-full bg-zinc-900 border border-zinc-800 w-16 h-16 mx-auto flex items-center justify-center mb-4 text-zinc-500">
              <FileX size={32} />
            </div>
            <h3 className="text-lg font-semibold text-zinc-200">{search ? 'No collections found' : 'No collections yet'}</h3>
            <p className="text-sm text-zinc-400 mt-1 max-w-md mx-auto">{search ? 'Try adjusting your search criteria.' : 'Create your first collection to start storing and indexing documents.'}</p>
            <div className="mt-5">
              {search ? (
                <Button variant="outline" size="sm" onClick={() => setSearch('')}>Clear search</Button>
              ) : (
                <Button variant="primary" size="sm" icon={Plus} onClick={() => setShowModal(true)}>Create Collection</Button>
              )}
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {filtered.map((c) => (
              <Card
                key={c.id}
                variant="default"
                hover
                onClick={() => navigate(`/collections/${c.id}`)}
                className="flex flex-col justify-between group"
              >
                <div>
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <div className="p-2.5 rounded-xl bg-zinc-800/80 border border-zinc-700/50 group-hover:scale-105 transition-transform">
                        {TYPE_ICONS[c.type] || <FolderOpen size={18} className="text-indigo-400" />}
                      </div>
                      <Badge variant={TYPE_BADGES[c.type] || 'default'}>{c.type || 'mixed'}</Badge>
                    </div>
                    <CardTitle className="mt-3 group-hover:text-indigo-300 transition-colors">
                      {c.name}
                    </CardTitle>
                    <CardDescription className="line-clamp-2 mt-1">
                      {c.description || 'No description provided.'}
                    </CardDescription>
                  </CardHeader>

                  <CardContent className="pt-2">
                    {c.folders && c.folders.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 mb-4">
                        {c.folders.map(fld => (
                          <span key={fld.id} className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium bg-zinc-800/80 text-zinc-400 border border-zinc-700/50">
                            <FolderOpen size={10} /> {fld.name}
                          </span>
                        ))}
                      </div>
                    )}

                    <div className="grid grid-cols-3 gap-2 p-3 rounded-lg bg-zinc-950/60 border border-zinc-800/60 text-center">
                      <div>
                        <span className="text-xs font-bold text-zinc-100 block">{totalFiles(c)}</span>
                        <span className="text-[10px] text-zinc-500 uppercase tracking-wider block">Files</span>
                      </div>
                      <div className="border-x border-zinc-800/80">
                        <span className="text-xs font-bold text-zinc-100 block">{totalChunks(c)}</span>
                        <span className="text-[10px] text-zinc-500 uppercase tracking-wider block">Chunks</span>
                      </div>
                      <div>
                        <span className="text-xs font-semibold text-zinc-300 block truncate">{c.createdAt || 'N/A'}</span>
                        <span className="text-[10px] text-zinc-500 uppercase tracking-wider block">Created</span>
                      </div>
                    </div>
                  </CardContent>
                </div>

                <CardFooter className="flex items-center justify-between gap-1 pt-3">
                  <div className="flex items-center gap-1">
                    <Button
                      variant="ghost"
                      size="sm"
                      icon={Share2}
                      onClick={e => { e.stopPropagation(); setShareModal({ open: true, collection: c }) }}
                    >
                      Share
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      icon={Edit2}
                      onClick={e => openEditModal(e, c)}
                    >
                      Edit
                    </Button>
                  </div>
                  <Button
                    variant="destructive"
                    size="sm"
                    icon={Trash2}
                    onClick={e => openDeleteModal(e, c)}
                  >
                    Delete
                  </Button>
                </CardFooter>
              </Card>
            ))}

            {/* Quick Add Placeholder Card */}
            <div 
              onClick={() => setShowModal(true)}
              className="flex flex-col items-center justify-center p-8 rounded-xl border border-dashed border-zinc-800 hover:border-indigo-500/50 bg-zinc-900/20 hover:bg-zinc-900/50 transition-all cursor-pointer group text-center min-h-[260px]"
            >
              <div className="p-3 rounded-full bg-indigo-500/10 text-indigo-400 group-hover:scale-110 transition-transform mb-3">
                <Plus size={24} />
              </div>
              <h4 className="text-sm font-semibold text-zinc-200 group-hover:text-indigo-300">Create New Collection</h4>
              <p className="text-xs text-zinc-400 mt-1">Add document files or web URLs</p>
            </div>
          </div>
        )}

        {/* Shared With Me Section */}
        {sharedCollections.length > 0 && (
          <div className="pt-6 border-t border-zinc-800/80">
            <h3 className="text-base font-semibold text-zinc-100 mb-4 flex items-center gap-2">
              <Share2 size={18} className="text-amber-400" />
              <span>Shared With Me</span>
            </h3>

            {filteredShared.length === 0 ? (
              <div className="p-6 text-center text-xs text-zinc-400 border border-zinc-800 rounded-xl">
                No shared collections match your search.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {filteredShared.map((c) => (
                  <Card
                    key={`shared-${c.id}`}
                    variant="default"
                    hover
                    onClick={() => navigate(`/collections/${c.id}`)}
                    className="flex flex-col justify-between"
                  >
                    <CardHeader>
                      <div className="flex items-center justify-between">
                        <div className="p-2.5 rounded-xl bg-zinc-800/80 border border-zinc-700/50">
                          {TYPE_ICONS[c.type] || <FolderOpen size={18} className="text-indigo-400" />}
                        </div>
                        <div className="flex items-center gap-1.5">
                          <Badge variant={TYPE_BADGES[c.type] || 'default'}>{c.type}</Badge>
                          <Badge variant="warning">{c.permission}</Badge>
                        </div>
                      </div>
                      <CardTitle className="mt-3">{c.name}</CardTitle>
                      <CardDescription>Shared by {c.shared_by_name}</CardDescription>
                    </CardHeader>

                    <CardContent>
                      <div className="grid grid-cols-2 gap-2 p-3 rounded-lg bg-zinc-950/60 border border-zinc-800/60 text-center">
                        <div>
                          <span className="text-xs font-bold text-zinc-100 block">{totalFiles(c)}</span>
                          <span className="text-[10px] text-zinc-500 uppercase tracking-wider block">Files</span>
                        </div>
                        <div>
                          <span className="text-xs font-semibold text-zinc-300 block truncate">
                            {c.shared_date ? new Date(c.shared_date).toLocaleDateString() : 'N/A'}
                          </span>
                          <span className="text-[10px] text-zinc-500 uppercase tracking-wider block">Shared Date</span>
                        </div>
                      </div>
                    </CardContent>

                    <CardFooter>
                      <Button
                        variant="secondary"
                        size="sm"
                        className="w-full"
                        iconRight={ArrowRight}
                        onClick={e => { e.stopPropagation(); navigate(`/collections/${c.id}`) }}
                      >
                        Open Collection
                      </Button>
                    </CardFooter>
                  </Card>
                ))}
              </div>
            )}
          </div>
        )}

      </div>

      {/* Modal: Create Collection */}
      <Modal
        open={showModal}
        onClose={() => setShowModal(false)}
        title="Create Collection"
        icon={FolderPlus}
        footer={
          <>
            <Button variant="ghost" onClick={() => setShowModal(false)}>Cancel</Button>
            <Button
              variant="primary"
              icon={FolderPlus}
              loading={creating}
              disabled={!newName.trim()}
              onClick={handleCreate}
            >
              Create
            </Button>
          </>
        }
      >
        <div>
          <Label>Collection Name *</Label>
          <Input
            placeholder="e.g. Technical Manuals, Support KB..."
            value={newName}
            onChange={e => setNewName(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && handleCreate()}
            autoFocus
          />
        </div>
        <div>
          <Label>Description</Label>
          <Input
            placeholder="Optional collection description..."
            value={newDesc}
            onChange={e => setNewDesc(e.target.value)}
          />
        </div>
      </Modal>

      {/* Modal: Edit Collection */}
      <Modal
        open={editModal.open}
        onClose={closeEditModal}
        title="Edit Collection"
        icon={Edit2}
        footer={
          <>
            <Button variant="ghost" onClick={closeEditModal}>Cancel</Button>
            <Button
              variant="primary"
              disabled={!editModal.name.trim()}
              onClick={handleConfirmEdit}
            >
              Save Changes
            </Button>
          </>
        }
      >
        <div>
          <Label>Collection Name *</Label>
          <Input
            value={editModal.name}
            onChange={e => setEditModal(prev => ({ ...prev, name: e.target.value }))}
            onKeyDown={e => e.key === 'Enter' && handleConfirmEdit()}
            autoFocus
          />
        </div>
        <div>
          <Label>Description</Label>
          <Input
            value={editModal.description}
            onChange={e => setEditModal(prev => ({ ...prev, description: e.target.value }))}
          />
        </div>
      </Modal>

      {/* Confirm Modal: Delete */}
      <ConfirmModal
        open={deleteModal.open}
        title="Delete Collection"
        message={deleteModal.collection ? `Are you sure you want to delete collection "${deleteModal.collection.name}"? This action cannot be undone.` : ''}
        confirmLabel="Delete"
        cancelLabel="Cancel"
        variant="danger"
        onConfirm={handleConfirmDelete}
        onCancel={closeDeleteModal}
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
        onCancel={() => setAlertModal({ ...alertModal, open: false })}
      />

      {/* Share Modal */}
      {shareModal.open && (
        <ShareCollectionModal
          open={shareModal.open}
          onClose={() => setShareModal({ open: false, collection: null })}
          collectionId={shareModal.collection?.id}
          collectionName={shareModal.collection?.name}
        />
      )}
    </AppLayout>
  )
}

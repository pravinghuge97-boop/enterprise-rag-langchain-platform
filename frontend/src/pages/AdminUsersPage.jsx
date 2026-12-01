import { useEffect, useState } from 'react'
import { useAuth } from '../context/AuthContext'
import * as api from '../api'
import AppLayout from '../components/AppLayout'
import ConfirmModal from '../components/ConfirmModal'
import { Modal } from '../components/ui/Modal'
import { Button } from '../components/ui/Button'
import { Badge } from '../components/ui/Badge'
import { Input, Label } from '../components/ui/Input'
import { Card, CardContent } from '../components/ui/Card'
import { Skeleton } from '../components/ui/Skeleton'
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '../components/ui/Table'
import {
  Users, UserPlus, Search, Trash2, Shield, User, Mail,
  Lock, ChevronLeft, ChevronRight, AlertTriangle, Eye, EyeOff
} from 'lucide-react'

/* ── Add User Modal ─────────────────────────────────────── */
function AddUserModal({ open, onClose, onCreated }) {
  const [email,    setEmail]    = useState('')
  const [password, setPassword] = useState('')
  const [role,     setRole]     = useState('user')
  const [showPass, setShowPass] = useState(false)
  const [loading,  setLoading]  = useState(false)
  const [error,    setError]    = useState('')

  const reset = () => {
    setEmail(''); setPassword(''); setRole('user')
    setError(''); setShowPass(false)
  }

  const handleClose = () => { reset(); onClose() }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    if (!email.trim() || !password.trim()) {
      setError('Email and password are required.')
      return
    }
    setLoading(true)
    try {
      const newUser = await api.createUser(email.trim(), password, role)
      onCreated(newUser)
      reset()
      onClose()
    } catch (err) {
      setError(err.message || 'Failed to create user')
    } finally {
      setLoading(false)
    }
  }

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title="Add New User"
      icon={UserPlus}
      footer={
        <>
          <Button variant="ghost" onClick={handleClose} disabled={loading}>
            Cancel
          </Button>
          <Button
            id="add-user-submit-btn"
            variant="primary"
            icon={loading ? undefined : UserPlus}
            loading={loading}
            onClick={handleSubmit}
          >
            {loading ? 'Creating...' : 'Create User'}
          </Button>
        </>
      }
    >
      {/* Email */}
      <div>
        <Label htmlFor="au-email">Email Address</Label>
        <Input
          id="au-email"
          type="email"
          icon={Mail}
          placeholder="user@example.com"
          value={email}
          onChange={e => setEmail(e.target.value)}
          autoComplete="off"
          autoFocus
        />
      </div>

      {/* Password */}
      <div>
        <Label htmlFor="au-password">Password</Label>
        <div className="relative">
          <Input
            id="au-password"
            type={showPass ? 'text' : 'password'}
            icon={Lock}
            placeholder="Enter a strong password"
            value={password}
            onChange={e => setPassword(e.target.value)}
            autoComplete="new-password"
            className="pr-10"
          />
          <button
            type="button"
            className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-300 transition-colors"
            onClick={() => setShowPass(s => !s)}
            tabIndex={-1}
            aria-label={showPass ? 'Hide password' : 'Show password'}
          >
            {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
          </button>
        </div>
      </div>

      {/* Role */}
      <div>
        <Label htmlFor="au-role">Role</Label>
        <div className="relative">
          <Shield size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500 pointer-events-none" />
          <select
            id="au-role"
            className="flex h-9 w-full rounded-lg border border-zinc-800 bg-zinc-900/80 pl-9 pr-3 py-1 text-sm text-zinc-100 focus-visible:outline-none focus-visible:border-indigo-500 focus-visible:ring-1 focus-visible:ring-indigo-500 transition-all cursor-pointer"
            value={role}
            onChange={e => setRole(e.target.value)}
          >
            <option value="user">User</option>
            <option value="admin">Admin</option>
          </select>
        </div>
      </div>

      {/* Error */}
      {error && (
        <div className="flex items-center gap-2 p-3 rounded-lg bg-rose-500/10 border border-rose-500/20 text-rose-400 text-sm" role="alert">
          <AlertTriangle size={16} className="shrink-0" />
          <span>{error}</span>
        </div>
      )}
    </Modal>
  )
}

/* ── Main Page ──────────────────────────────────────────── */
export default function AdminUsersPage() {
  const { user } = useAuth()
  const [users,         setUsers]         = useState([])
  const [loading,       setLoading]       = useState(true)
  const [error,         setError]         = useState('')
  const [confirmDelete, setConfirmDelete] = useState(null) // { id, username }
  const [showAddModal,  setShowAddModal]  = useState(false)
  const [alertModal,    setAlertModal]    = useState({ open: false, title: '', message: '' })
  const [searchQuery,   setSearchQuery]   = useState('')
  const [currentPage,   setCurrentPage]   = useState(1)
  const itemsPerPage = 8

  useEffect(() => {
    async function loadUsers() {
      try {
        const response = await api.getUsers()
        setUsers(response)
      } catch (err) {
        setError(err.message || 'Unable to load users')
      } finally {
        setLoading(false)
      }
    }
    loadUsers()
  }, [])

  const removeUser = (id, username) => setConfirmDelete({ id, username })

  const handleConfirmDelete = async () => {
    if (!confirmDelete) return
    const { id } = confirmDelete
    setConfirmDelete(null)
    try {
      await api.deleteUser(id)
      setUsers(prev => {
        const nextUsers = prev.filter(u => u.id !== id)
        const total = Math.ceil(nextUsers.length / itemsPerPage)
        if (currentPage > total && total > 0) setCurrentPage(total)
        return nextUsers
      })
    } catch (err) {
      setAlertModal({ open: true, title: 'Delete Failed', message: err.message || 'Failed to delete user.' })
    }
  }

  const handleUserCreated = (newUser) => {
    setUsers(prev => [newUser, ...prev])
    setCurrentPage(1)
  }

  const filteredUsers = users.filter(u =>
    u.email?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    u.username?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    u.id?.toLowerCase().includes(searchQuery.toLowerCase())
  )

  const totalPages   = Math.ceil(filteredUsers.length / itemsPerPage)
  const currentUsers = filteredUsers.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage)

  return (
    <AppLayout title="User Management">
      <div className="space-y-6 max-w-6xl mx-auto pb-10 animate-fade-in">

        {/* Page header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-zinc-100">Platform Users</h2>
            <p className="text-sm text-zinc-400 mt-0.5">
              {users.length > 0
                ? `${users.length} total user${users.length !== 1 ? 's' : ''}`
                : 'Manage user accounts and permissions'}
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
            {/* Search */}
            <div className="w-full sm:w-64">
              <Input
                icon={Search}
                placeholder="Search users..."
                value={searchQuery}
                onChange={e => { setSearchQuery(e.target.value); setCurrentPage(1) }}
              />
            </div>
            <Button
              id="add-user-btn"
              variant="primary"
              icon={UserPlus}
              onClick={() => setShowAddModal(true)}
            >
              Add User
            </Button>
          </div>
        </div>

        {/* Table card */}
        <Card variant="default">
          <CardContent className="p-0">
            {loading ? (
              <div className="p-6 space-y-3">
                {Array.from({ length: 4 }).map((_, i) => (
                  <div key={i} className="flex items-center gap-4">
                    <Skeleton className="h-10 w-10 rounded-full shrink-0" />
                    <div className="flex-1 space-y-2">
                      <Skeleton className="h-4 w-40" />
                      <Skeleton className="h-3 w-56" />
                    </div>
                    <Skeleton className="h-6 w-16 rounded-full" />
                    <Skeleton className="h-4 w-24" />
                    <Skeleton className="h-8 w-20 rounded-lg" />
                  </div>
                ))}
              </div>
            ) : error ? (
              <div className="flex flex-col items-center justify-content-center p-12 text-center gap-3">
                <div className="p-3 rounded-full bg-rose-500/10 text-rose-400">
                  <AlertTriangle size={28} />
                </div>
                <p className="text-zinc-400 text-sm">{error}</p>
              </div>
            ) : users.length === 0 ? (
              <div className="flex flex-col items-center justify-center p-12 text-center gap-3">
                <div className="p-4 rounded-full bg-zinc-800/60 text-zinc-500">
                  <Users size={32} />
                </div>
                <div>
                  <p className="text-zinc-300 font-semibold">No users yet</p>
                  <p className="text-zinc-500 text-sm mt-1">Click <strong>Add User</strong> to create the first one.</p>
                </div>
              </div>
            ) : filteredUsers.length === 0 ? (
              <div className="flex flex-col items-center justify-center p-12 text-center gap-3">
                <div className="p-4 rounded-full bg-zinc-800/60 text-zinc-500">
                  <Search size={28} />
                </div>
                <div>
                  <p className="text-zinc-300 font-semibold">No results</p>
                  <p className="text-zinc-500 text-sm mt-1">No users match your search.</p>
                </div>
                <Button variant="outline" size="sm" onClick={() => setSearchQuery('')}>
                  Clear search
                </Button>
              </div>
            ) : (
              <>
                {/* Responsive table — overflow-x handles mobile scroll */}
                <div className="overflow-x-auto rounded-xl border border-zinc-800/80">
                  <table className="w-full caption-bottom text-sm text-left text-zinc-300">
                    <TableHeader>
                      <TableRow>
                        <TableHead>User</TableHead>
                        <TableHead className="hidden sm:table-cell">Role</TableHead>
                        <TableHead className="hidden md:table-cell">Joined</TableHead>
                        <TableHead className="text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {currentUsers.map(u => {
                        const initials = u.username ? u.username.slice(0, 2).toUpperCase() : 'U'
                        const isAdmin  = u.role === 'admin'
                        return (
                          <TableRow key={u.id}>
                            {/* User details */}
                            <TableCell>
                              <div className="flex items-center gap-3">
                                <div className={`w-9 h-9 rounded-full flex items-center justify-center font-bold text-sm text-white shrink-0 ${isAdmin ? 'bg-gradient-to-br from-cyan-500 to-indigo-600' : 'bg-gradient-to-br from-indigo-500 to-purple-600'}`}>
                                  {initials}
                                </div>
                                <div className="min-w-0">
                                  <div className="text-sm font-semibold text-zinc-100 truncate">{u.username || 'Unnamed'}</div>
                                  <div className="text-xs text-zinc-400 truncate">{u.email}</div>
                                  {/* Role visible on small screens inline */}
                                  <div className="sm:hidden mt-1">
                                    <Badge variant={isAdmin ? 'default' : 'success'}>
                                      {isAdmin ? <Shield size={10} /> : <User size={10} />}
                                      {u.role}
                                    </Badge>
                                  </div>
                                </div>
                              </div>
                            </TableCell>

                            {/* Role — hidden on small, shown on sm+ */}
                            <TableCell className="hidden sm:table-cell">
                              <Badge variant={isAdmin ? 'default' : 'success'}>
                                {isAdmin ? <Shield size={11} /> : <User size={11} />}
                                {u.role}
                              </Badge>
                            </TableCell>

                            {/* Joined date — hidden until md */}
                            <TableCell className="hidden md:table-cell text-zinc-400 text-sm">
                              {new Date(u.createdAt).toLocaleDateString(undefined, {
                                year: 'numeric', month: 'short', day: 'numeric'
                              })}
                            </TableCell>

                            {/* Actions */}
                            <TableCell className="text-right">
                              {!isAdmin ? (
                                <Button
                                  variant="destructive"
                                  size="sm"
                                  icon={Trash2}
                                  onClick={() => removeUser(u.id, u.username)}
                                >
                                  <span className="hidden sm:inline">Delete</span>
                                </Button>
                              ) : (
                                <span className="inline-flex items-center gap-1.5 text-xs text-zinc-500 font-semibold px-2 py-1">
                                  <Shield size={13} /> Protected
                                </span>
                              )}
                            </TableCell>
                          </TableRow>
                        )
                      })}
                    </TableBody>
                  </table>
                </div>

                {/* Pagination */}
                {totalPages > 1 && (
                  <div className="flex flex-col sm:flex-row items-center justify-between gap-3 px-5 py-4 border-t border-zinc-800/60">
                    <p className="text-sm text-zinc-400 order-2 sm:order-1">
                      Showing{' '}
                      <span className="font-semibold text-zinc-200">
                        {Math.min((currentPage - 1) * itemsPerPage + 1, filteredUsers.length)}
                      </span>{' '}
                      to{' '}
                      <span className="font-semibold text-zinc-200">
                        {Math.min(currentPage * itemsPerPage, filteredUsers.length)}
                      </span>{' '}
                      of{' '}
                      <span className="font-semibold text-zinc-200">{filteredUsers.length}</span>
                    </p>

                    <div className="flex items-center gap-1.5 order-1 sm:order-2">
                      <Button
                        variant="outline"
                        size="icon"
                        icon={ChevronLeft}
                        onClick={() => setCurrentPage(p => Math.max(p - 1, 1))}
                        disabled={currentPage === 1}
                        aria-label="Previous page"
                      />
                      {Array.from({ length: totalPages }, (_, i) => i + 1)
                        .filter(p => p === 1 || p === totalPages || Math.abs(p - currentPage) <= 1)
                        .reduce((acc, p, idx, arr) => {
                          if (idx > 0 && p - arr[idx - 1] > 1) acc.push('...')
                          acc.push(p)
                          return acc
                        }, [])
                        .map((p, i) =>
                          p === '...' ? (
                            <span key={`ellipsis-${i}`} className="px-1 text-zinc-500 text-sm">…</span>
                          ) : (
                            <button
                              key={p}
                              onClick={() => setCurrentPage(p)}
                              className={`min-w-[32px] h-8 px-2 rounded-lg text-xs font-semibold border transition-all ${
                                currentPage === p
                                  ? 'bg-indigo-500 border-indigo-500 text-white shadow-md shadow-indigo-500/25'
                                  : 'bg-zinc-900 border-zinc-800 text-zinc-300 hover:border-indigo-500 hover:text-indigo-300'
                              }`}
                            >
                              {p}
                            </button>
                          )
                        )}
                      <Button
                        variant="outline"
                        size="icon"
                        icon={ChevronRight}
                        onClick={() => setCurrentPage(p => Math.min(p + 1, totalPages))}
                        disabled={currentPage === totalPages}
                        aria-label="Next page"
                      />
                    </div>
                  </div>
                )}
              </>
            )}
          </CardContent>
        </Card>

      </div>

      {/* Modals */}
      <AddUserModal
        open={showAddModal}
        onClose={() => setShowAddModal(false)}
        onCreated={handleUserCreated}
      />

      <ConfirmModal
        open={!!confirmDelete}
        title="Delete User"
        message={confirmDelete ? `Are you sure you want to delete "${confirmDelete.username}"? This action cannot be undone.` : ''}
        confirmLabel="Delete"
        variant="danger"
        onConfirm={handleConfirmDelete}
        onCancel={() => setConfirmDelete(null)}
      />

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
    </AppLayout>
  )
}

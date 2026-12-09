import { useEffect, useState } from 'react'
import { api } from '../api.js'

export default function AdminPage() {
  const [page, setPage] = useState(1)
  const [users, setUsers] = useState([])
  const [pagination, setPagination] = useState(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true
    api(`/admin/users?page=${page}&limit=10`)
      .then((result) => {
        if (!active) return
        setUsers(result.users)
        setPagination(result.pagination)
      })
      .catch((requestError) => {
        if (active) setError(requestError.message)
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [page])

  return (
    <div className="page-stack">
      <header className="page-heading">
        <div>
          <p className="section-eyebrow">Administration</p>
          <h1>User management</h1>
          <p className="page-subtitle">Registered workspace accounts.</p>
        </div>
      </header>

      {error && <p className="form-error" role="alert">{error}</p>}
      <section className="data-panel">
        {loading ? (
          <p className="empty-note">Loading users...</p>
        ) : users.length ? (
          <div className="table-scroll">
            <table className="users-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Role</th>
                  <th>Joined</th>
                </tr>
              </thead>
              <tbody>
                {users.map((user) => (
                  <tr key={user._id}>
                    <td>{user.name}</td>
                    <td>{user.email}</td>
                    <td>
                      <span className={`role-tag role-${user.role}`}>{user.role}</span>
                    </td>
                    <td>{new Date(user.createdAt).toLocaleDateString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="empty-note">No users found.</p>
        )}
        {pagination && pagination.totalPages > 1 && (
          <div className="pagination">
            <span>
              Page {pagination.page} of {pagination.totalPages} | {pagination.total} users
            </span>
            <div>
              <button
                className="button-secondary"
                type="button"
                onClick={() => {
                  setLoading(true)
                  setError('')
                  setPage((current) => current - 1)
                }}
                disabled={page <= 1}
              >
                Previous
              </button>
              <button
                className="button-secondary"
                type="button"
                onClick={() => {
                  setLoading(true)
                  setError('')
                  setPage((current) => current + 1)
                }}
                disabled={page >= pagination.totalPages}
              >
                Next
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  )
}

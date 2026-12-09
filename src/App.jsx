import { useEffect, useRef, useState } from 'react'
import AdminPage from './components/AdminPage.jsx'
import TasksPage from './components/TasksPage.jsx'
import { api } from './api.js'
import './App.css'

const navigation = [
  { id: 'tasks', label: 'Tasks' },
  { id: 'analytics', label: 'Analytics' },
  { id: 'settings', label: 'Settings' },
]

function SystemBanner() {
  return (
    <div className="system-banner">
      <span className="system-indicator" />
      PULSEWORKS WORKSPACE
      <span className="system-banner-message">Organize work. Keep momentum.</span>
    </div>
  )
}

function PublicLayout({ children }) {
  return (
    <div className="public-layout">
      <SystemBanner />
      <main className="public-content">{children}</main>
    </div>
  )
}

function AuthPage({ onLogin }) {
  const [mode, setMode] = useState('login')
  const [accessType, setAccessType] = useState('user')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  async function submit(event) {
    event.preventDefault()
    setError('')
    setIsSubmitting(true)
    try {
      if (mode === 'signup') {
        await api('/auth/register', {
          method: 'POST',
          body: { name, email, password },
        })
      }
      const loginType = mode === 'signup' ? 'user' : accessType
      const result = await api(`/auth/login/${loginType}`, {
        method: 'POST',
        body: { email, password },
      })
      onLogin(result.user)
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <section className="auth-card">
      <div className="auth-brand-mark">PW</div>
      <p className="section-eyebrow">{mode === 'signup' ? 'Get started' : 'Welcome back'}</p>
      <h1>{mode === 'signup' ? 'Create your account' : 'Sign in to your workspace'}</h1>
      <p className="auth-description">
        {mode === 'signup'
          ? 'Create a user account to start managing tasks.'
          : 'Choose the access portal for your account.'}
      </p>

      {mode === 'login' && (
        <div className="access-options" aria-label="Choose login access">
          {['user', 'admin'].map((role) => (
            <button
              type="button"
              className={accessType === role ? 'access-option active' : 'access-option'}
              aria-pressed={accessType === role}
              key={role}
              onClick={() => {
                setAccessType(role)
                setError('')
              }}
            >
              {role === 'admin' ? 'Admin login' : 'User login'}
            </button>
          ))}
        </div>
      )}

      <form className="auth-form" onSubmit={submit}>
        {mode === 'signup' && (
          <>
            <label htmlFor="signup-name">Name</label>
            <input
              id="signup-name"
              autoComplete="name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              required
            />
          </>
        )}
        <label htmlFor="auth-email">Email</label>
        <input
          id="auth-email"
          type="email"
          autoComplete="username"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          required
        />
        <label htmlFor="auth-password">Password</label>
        <input
          id="auth-password"
          type="password"
          autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
          minLength={mode === 'signup' ? 8 : undefined}
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          required
        />
        {error && <p className="form-error" role="alert">{error}</p>}
        <button className="button-primary auth-submit" type="submit" disabled={isSubmitting}>
          {isSubmitting
            ? 'Please wait...'
            : mode === 'signup'
              ? 'Create account'
              : `Continue as ${accessType}`}
        </button>
      </form>

      <p className="auth-switch">
        {mode === 'signup' ? 'Already have an account?' : 'New to PulseWorks?'}{' '}
        <button
          type="button"
          onClick={() => {
            setMode(mode === 'signup' ? 'login' : 'signup')
            setError('')
          }}
        >
          {mode === 'signup' ? 'Sign in' : 'Create an account'}
        </button>
      </p>
    </section>
  )
}

function AppLayout({ user, activeView, onNavigate, onLogout, search, setSearch, children }) {
  const searchRef = useRef(null)
  const links = user.role === 'admin'
    ? [...navigation, { id: 'admin', label: 'Admin' }]
    : navigation
  const initials = user.name
    .split(/\s+/)
    .map((part) => part[0])
    .slice(0, 2)
    .join('')
    .toUpperCase()

  useEffect(() => {
    function focusSearch(event) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        searchRef.current?.focus()
      }
    }
    window.addEventListener('keydown', focusSearch)
    return () => window.removeEventListener('keydown', focusSearch)
  }, [])

  return (
    <div className="app-layout">
      <SystemBanner />
      <header className="app-topbar">
        <a className="brand-link" href="/" onClick={(event) => event.preventDefault()}>
          PulseWorks
        </a>
        <label className="global-search">
          <span className="visually-hidden">Search workspace tasks</span>
          <span className="search-icon">Search</span>
          <input
            ref={searchRef}
            type="search"
            placeholder="Search tasks..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
          <kbd>Ctrl+K</kbd>
        </label>
        <div className="profile-menu">
          <div className="profile-avatar" aria-hidden="true">{initials}</div>
          <div className="profile-text">
            <strong>{user.name}</strong>
            <span>{user.role}</span>
          </div>
          <button type="button" className="button-secondary logout-button" onClick={onLogout}>
            Sign out
          </button>
        </div>
      </header>

      <div className="workspace-frame">
        <aside className="sidebar">
          <p className="sidebar-label">WORKSPACE</p>
          <nav aria-label="Main navigation">
            {links.map((link, index) => (
              <button
                type="button"
                key={link.id}
                className={activeView === link.id ? 'nav-item active' : 'nav-item'}
                onClick={() => onNavigate(link.id)}
              >
                <span className="nav-index">0{index + 1}</span>
                {link.label}
              </button>
            ))}
          </nav>
          <div className="sidebar-footer">
            <span className="sidebar-footer-mark">PW</span>
            <span>Workspace edition</span>
          </div>
        </aside>
        <main className="workspace-content">{children}</main>
      </div>
    </div>
  )
}

function AnalyticsPage({ tasks }) {
  const counts = {
    total: tasks.length,
    todo: tasks.filter((task) => task.status === 'todo').length,
    doing: tasks.filter((task) => task.status === 'doing').length,
    done: tasks.filter((task) => task.status === 'done').length,
  }
  const urgent = tasks.filter((task) => task.priority === 'urgent').length

  return (
    <div className="page-stack">
      <header className="page-heading">
        <div>
          <p className="section-eyebrow">Workspace overview</p>
          <h1>Analytics</h1>
          <p className="page-subtitle">A quick view of your current workload.</p>
        </div>
      </header>
      <div className="analytics-grid">
        {[
          { label: 'All tasks', value: counts.total, detail: 'In your workspace' },
          { label: 'To do', value: counts.todo, detail: 'Ready to start' },
          { label: 'Doing', value: counts.doing, detail: 'Currently in progress' },
          { label: 'Done', value: counts.done, detail: 'Completed tasks' },
          { label: 'Urgent', value: urgent, detail: 'Urgent priority' },
        ].map((item) => (
          <article className="metric-card" key={item.label}>
            <span>{item.label}</span>
            <strong>{item.value}</strong>
            <small>{item.detail}</small>
          </article>
        ))}
      </div>
    </div>
  )
}

function SettingsPage({ user }) {
  return (
    <div className="page-stack">
      <header className="page-heading">
        <div>
          <p className="section-eyebrow">Workspace preferences</p>
          <h1>Settings</h1>
          <p className="page-subtitle">Your signed-in account details.</p>
        </div>
      </header>
      <section className="settings-card">
        <div className="profile-avatar large-avatar" aria-hidden="true">
          {user.name.slice(0, 1).toUpperCase()}
        </div>
        <div>
          <p className="section-eyebrow">Profile</p>
          <h2>{user.name}</h2>
          <p>{user.email}</p>
          <span className={`role-tag role-${user.role}`}>{user.role}</span>
        </div>
      </section>
    </div>
  )
}

export default function App() {
  const [user, setUser] = useState(null)
  const [isCheckingSession, setIsCheckingSession] = useState(true)
  const [activeView, setActiveView] = useState('tasks')
  const [search, setSearch] = useState('')
  const [tasks, setTasks] = useState([])
  const [activities, setActivities] = useState([])
  const [workspaceError, setWorkspaceError] = useState('')

  useEffect(() => {
    let active = true
    api('/auth/me')
      .then((result) => {
        if (active) setUser(result.user)
      })
      .catch((error) => {
        if (active && error.status !== 401) setWorkspaceError(error.message)
      })
      .finally(() => {
        if (active) setIsCheckingSession(false)
      })
    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    if (!user) {
      return
    }
    let active = true
    Promise.all([api('/tasks'), api('/tasks/activity')])
      .then(([taskResult, activityResult]) => {
        if (!active) return
        setTasks(taskResult.tasks)
        setActivities(activityResult.activities)
        setWorkspaceError('')
      })
      .catch((error) => {
        if (active) setWorkspaceError(error.message)
      })
    return () => {
      active = false
    }
  }, [user])

  async function refreshWorkspace() {
    const [taskResult, activityResult] = await Promise.all([
      api('/tasks'),
      api('/tasks/activity'),
    ])
    setTasks(taskResult.tasks)
    setActivities(activityResult.activities)
    setWorkspaceError('')
  }

  async function logout() {
    try {
      await api('/auth/logout', { method: 'POST' })
      setUser(null)
      setActiveView('tasks')
      setSearch('')
      setTasks([])
      setActivities([])
    } catch (error) {
      setWorkspaceError(error.message)
    }
  }

  if (isCheckingSession) {
    return (
      <PublicLayout>
        <p className="loading-message">Loading your workspace...</p>
      </PublicLayout>
    )
  }

  if (!user) {
    return (
      <PublicLayout>
        <AuthPage
          onLogin={(authenticatedUser) => {
            setUser(authenticatedUser)
            setWorkspaceError('')
          }}
        />
      </PublicLayout>
    )
  }

  return (
    <AppLayout
      user={user}
      activeView={activeView}
      onNavigate={setActiveView}
      onLogout={logout}
      search={search}
      setSearch={setSearch}
    >
      {workspaceError && <p className="form-error workspace-error" role="alert">{workspaceError}</p>}
      {activeView === 'tasks' && (
        <TasksPage
          tasks={tasks}
          activities={activities}
          refresh={refreshWorkspace}
          search={search}
        />
      )}
      {activeView === 'analytics' && <AnalyticsPage tasks={tasks} />}
      {activeView === 'settings' && <SettingsPage user={user} />}
      {activeView === 'admin' && user.role === 'admin' && <AdminPage />}
    </AppLayout>
  )
}

import { useState } from 'react'
import { API_URL, api } from '../api.js'

const status_options = [
  { value: 'todo', label: 'To do' },
  { value: 'doing', label: 'Doing' },
  { value: 'done', label: 'Done' },
]

const priority_options = ['low', 'medium', 'high', 'urgent']

function format_date(value) {
  if (!value) return 'No due date'
  return new Date(value).toLocaleDateString()
}

function format_size(bytes) {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

function ActivityFeed({ activities }) {
  return (
    <section className="activity-panel">
      <div className="section-heading">
        <div>
          <p className="section-eyebrow">Workspace</p>
          <h2>Recent activity</h2>
        </div>
      </div>
      {activities.length ? (
        <ul className="activity-list">
          {activities.map((activity) => (
            <li key={activity._id}>
              <span className="activity-marker" />
              <div>
                <p>{activity.message}</p>
                <time dateTime={activity.createdAt}>
                  {new Date(activity.createdAt).toLocaleString()}
                </time>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="empty-note">Your recent task activity will appear here.</p>
      )}
    </section>
  )
}

function TaskCard({ task, onEdit, onDelete }) {
  return (
    <article className="task-card">
      <div className="task-card-topline">
        <span className={`status-badge status-${task.status}`}>
          {status_options.find((status) => status.value === task.status)?.label}
        </span>
        <span className={`priority-badge priority-${task.priority}`}>
          {task.priority}
        </span>
      </div>
      <h3>{task.title}</h3>
      <p className="task-description">
        {task.description || 'No description provided.'}
      </p>
      <div className="task-card-meta">
        <span>Due {format_date(task.dueDate)}</span>
        <span>
          {task.attachments.length} file{task.attachments.length === 1 ? '' : 's'}
        </span>
      </div>
      <div className="task-card-actions">
        <button type="button" className="button-secondary" onClick={onEdit}>
          View / edit
        </button>
        <button type="button" className="button-danger-quiet" onClick={onDelete}>
          Delete
        </button>
      </div>
    </article>
  )
}

function TaskEditor({ task, onClose, onSaved }) {
  const [taskId, setTaskId] = useState(task?._id || '')
  const [fields, setFields] = useState({
    title: task?.title || '',
    description: task?.description || '',
    status: task?.status || 'todo',
    priority: task?.priority || 'medium',
    dueDate: task?.dueDate ? new Date(task.dueDate).toISOString().slice(0, 10) : '',
  })
  const [attachments, setAttachments] = useState(task?.attachments || [])
  const [selectedFiles, setSelectedFiles] = useState([])
  const [summary, setSummary] = useState('')
  const [question, setQuestion] = useState('')
  const [answer, setAnswer] = useState(null)
  const [error, setError] = useState('')
  const [isSaving, setIsSaving] = useState(false)
  const [isSummarizing, setIsSummarizing] = useState(false)
  const [isAsking, setIsAsking] = useState(false)

  function updateField(event) {
    setFields((current) => ({ ...current, [event.target.name]: event.target.value }))
  }

  function acceptFiles(fileList) {
    const files = Array.from(fileList)
    const valid = files.filter((file) => {
      const extension = file.name.toLowerCase().split('.').pop()
      return (
        ['png', 'jpg', 'jpeg'].includes(extension) &&
        ['image/png', 'image/jpeg'].includes(file.type) &&
        file.size <= 5 * 1024 * 1024
      )
    })
    if (valid.length !== files.length) {
      setError('Only PNG or JPG images up to 5 MB each are accepted.')
    }
    setSelectedFiles((current) => [...current, ...valid])
  }

  async function saveTask(event) {
    event.preventDefault()
    setError('')
    setIsSaving(true)
    let persistedTaskId = taskId
    try {
      const payload = {
        ...fields,
        dueDate: fields.dueDate || null,
      }
      const result = taskId
        ? await api(`/tasks/${taskId}`, { method: 'PUT', body: payload })
        : await api('/tasks', { method: 'POST', body: payload })
      const savedId = result.task._id
      persistedTaskId = savedId
      setTaskId(savedId)

      let updatedTask = result.task
      if (selectedFiles.length) {
        const formData = new FormData()
        selectedFiles.forEach((file) => formData.append('files', file))
        const uploadResult = await api(`/tasks/${savedId}/attachments`, {
          method: 'POST',
          body: formData,
        })
        updatedTask = uploadResult.task
        setSelectedFiles([])
      }

      setAttachments(updatedTask.attachments || [])
      await onSaved()
      onClose()
    } catch (saveError) {
      setError(saveError.message)
      if (persistedTaskId) await onSaved()
    } finally {
      setIsSaving(false)
    }
  }

  async function removeAttachment(attachmentId) {
    setError('')
    try {
      const result = await api(
        `/tasks/${taskId}/attachments/${attachmentId}`,
        { method: 'DELETE' },
      )
      setAttachments(result.task.attachments || [])
      await onSaved()
    } catch (removeError) {
      setError(removeError.message)
    }
  }

  async function createSummary() {
    setIsSummarizing(true)
    setError('')
    try {
      const result = await api(`/tasks/${taskId}/summary`, { method: 'POST' })
      setSummary(result.summary)
    } catch (summaryError) {
      setError(summaryError.message)
    } finally {
      setIsSummarizing(false)
    }
  }

  async function askQuestion(event) {
    event.preventDefault()
    setIsAsking(true)
    setError('')
    try {
      const result = await api(`/tasks/${taskId}/ask`, {
        method: 'POST',
        body: { question },
      })
      setAnswer(result)
    } catch (questionError) {
      setError(questionError.message)
    } finally {
      setIsAsking(false)
    }
  }

  return (
    <div className="modal-backdrop" role="presentation">
      <section
        className="task-editor modal-card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="task-editor-title"
      >
        <header className="modal-header">
          <div>
            <p className="section-eyebrow">{taskId ? 'Task details' : 'New task'}</p>
            <h2 id="task-editor-title">{taskId ? fields.title : 'Create a task'}</h2>
          </div>
          <button type="button" className="icon-button" onClick={onClose} aria-label="Close">
            X
          </button>
        </header>

        <form className="task-form" onSubmit={saveTask}>
          <label htmlFor="task-title">Title</label>
          <input
            id="task-title"
            name="title"
            value={fields.title}
            onChange={updateField}
            minLength={3}
            maxLength={120}
            required
          />

          <label htmlFor="task-description">Description</label>
          <textarea
            id="task-description"
            name="description"
            value={fields.description}
            onChange={updateField}
            rows={4}
          />

          <div className="form-row">
            <div>
              <label htmlFor="task-status">Status</label>
              <select id="task-status" name="status" value={fields.status} onChange={updateField}>
                {status_options.map((option) => (
                  <option value={option.value} key={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="task-priority">Priority</label>
              <select
                id="task-priority"
                name="priority"
                value={fields.priority}
                onChange={updateField}
              >
                {priority_options.map((priority) => (
                  <option value={priority} key={priority}>
                    {priority}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <label htmlFor="task-due-date">Due date</label>
          <input
            id="task-due-date"
            name="dueDate"
            type="date"
            value={fields.dueDate}
            onChange={updateField}
          />

          <div className="attachment-section">
            <div className="section-heading compact-heading">
              <div>
                <p className="section-eyebrow">Task files</p>
                <h3>Attachments</h3>
              </div>
            </div>
            <label
              className="drop-zone"
              onDragOver={(event) => event.preventDefault()}
              onDrop={(event) => {
                event.preventDefault()
                acceptFiles(event.dataTransfer.files)
              }}
            >
              <input
                type="file"
                accept="image/png,image/jpeg,.png,.jpg,.jpeg"
                multiple
                onChange={(event) => {
                  acceptFiles(event.target.files)
                  event.target.value = ''
                }}
              />
              <strong>Drop images here or browse</strong>
              <span>PNG or JPG, maximum 5 MB per file</span>
            </label>
            {attachments.length > 0 && (
              <ul className="attachment-list">
                {attachments.map((attachment) => (
                  <li key={attachment._id}>
                    <a
                      href={`${API_URL}/api/tasks/${taskId}/attachments/${attachment._id}`}
                      target="_blank"
                      rel="noreferrer"
                    >
                      <span>{attachment.originalName}</span>
                      <small>{format_size(attachment.size)}</small>
                    </a>
                    <button
                      type="button"
                      className="button-danger-quiet"
                      onClick={() => removeAttachment(attachment._id)}
                    >
                      Remove
                    </button>
                  </li>
                ))}
              </ul>
            )}
            {selectedFiles.length > 0 && (
              <p className="pending-files">
                {selectedFiles.map((file) => file.name).join(', ')} - upload when saved
              </p>
            )}
          </div>

          {taskId && (
            <section className="ai-card">
              <div className="section-heading compact-heading">
                <div>
                  <p className="section-eyebrow">AI tools | demo</p>
                  <h3>AI Summary</h3>
                </div>
                <button
                  type="button"
                  className="button-secondary"
                  onClick={createSummary}
                  disabled={isSummarizing}
                >
                  {isSummarizing ? 'Summarizing...' : 'Summarize'}
                </button>
              </div>
              {summary && <p className="ai-response">{summary}</p>}
              <p className="ai-disclaimer">
                Simulated answers use task notes and filenames, not image contents.
              </p>
              <form className="ask-form" onSubmit={askQuestion}>
                <label htmlFor="document-question">Ask your documents</label>
                <div className="ask-input-row">
                  <input
                    id="document-question"
                    value={question}
                    onChange={(event) => setQuestion(event.target.value)}
                    placeholder="Ask a question about this task"
                    required
                  />
                  <button className="button-primary" type="submit" disabled={isAsking}>
                    {isAsking ? 'Asking...' : 'Ask'}
                  </button>
                </div>
              </form>
              {answer && (
                <div className="ai-response" aria-live="polite">
                  <strong>{answer.question}</strong>
                  <p>{answer.answer}</p>
                  {answer.sources.length > 0 && (
                    <p className="source-list">
                      Sources:{' '}
                      {answer.sources.map((source, index) => (
                        <span key={source.attachmentId}>
                          {index > 0 ? ', ' : ''}
                          <a
                            href={`${API_URL}/api/tasks/${taskId}/attachments/${source.attachmentId}`}
                            target="_blank"
                            rel="noreferrer"
                          >
                            {source.name}
                          </a>
                        </span>
                      ))}
                    </p>
                  )}
                </div>
              )}
            </section>
          )}

          {error && <p className="form-error" role="alert">{error}</p>}
          <footer className="modal-actions">
            <button type="button" className="button-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="button-primary" disabled={isSaving}>
              {isSaving ? 'Saving...' : 'Save task'}
            </button>
          </footer>
        </form>
      </section>
    </div>
  )
}

export default function TasksPage({ tasks, activities, refresh, search }) {
  const [statusFilter, setStatusFilter] = useState('all')
  const [selectedTask, setSelectedTask] = useState(null)
  const [pageError, setPageError] = useState('')

  const filteredTasks = tasks.filter((task) => {
    const matchesStatus = statusFilter === 'all' || task.status === statusFilter
    const text = `${task.title} ${task.description}`.toLowerCase()
    return matchesStatus && text.includes(search.toLowerCase())
  })

  async function deleteTask(task) {
    if (!window.confirm(`Delete "${task.title}" and its uploaded files?`)) return
    setPageError('')
    try {
      await api(`/tasks/${task._id}`, { method: 'DELETE' })
      await refresh()
    } catch (deleteError) {
      setPageError(deleteError.message)
    }
  }

  return (
    <div className="page-stack">
      <header className="page-heading">
        <div>
          <p className="section-eyebrow">Your workspace</p>
          <h1>Tasks</h1>
          <p className="page-subtitle">Plan, prioritize, and track your work.</p>
        </div>
        <button className="button-primary" type="button" onClick={() => setSelectedTask('new')}>
          + New task
        </button>
      </header>

      <div className="filter-row" aria-label="Task status filters">
        {[
          { value: 'all', label: 'All' },
          ...status_options,
        ].map((option) => (
          <button
            type="button"
            key={option.value}
            className={statusFilter === option.value ? 'filter-chip selected' : 'filter-chip'}
            aria-pressed={statusFilter === option.value}
            onClick={() => setStatusFilter(option.value)}
          >
            {option.label}
            <span>
              {option.value === 'all'
                ? tasks.length
                : tasks.filter((task) => task.status === option.value).length}
            </span>
          </button>
        ))}
      </div>

      {pageError && <p className="form-error" role="alert">{pageError}</p>}
      {filteredTasks.length ? (
        <div className="task-grid">
          {filteredTasks.map((task) => (
            <TaskCard
              task={task}
              key={task._id}
              onEdit={() => setSelectedTask(task)}
              onDelete={() => deleteTask(task)}
            />
          ))}
        </div>
      ) : (
        <section className="empty-state">
          <span className="empty-icon">TASKS</span>
          <h2>{search ? 'No matching tasks' : 'No tasks yet'}</h2>
          <p>
            {search
              ? 'Try another search or status filter.'
              : 'Create a task to start organizing your workspace.'}
          </p>
        </section>
      )}

      <ActivityFeed activities={activities} />

      {selectedTask && (
        <TaskEditor
          key={selectedTask === 'new' ? 'new-task' : selectedTask._id}
          task={selectedTask === 'new' ? null : selectedTask}
          onClose={() => setSelectedTask(null)}
          onSaved={refresh}
        />
      )}
    </div>
  )
}


import { useCallback, useEffect, useRef, useState } from 'react'
import axios from 'axios'
import {
  LayoutDashboard, Settings, CalendarDays, ClipboardCheck,
  MessageSquare, Users, GraduationCap, Cake, Shield,
  BookOpen, FileText, BarChart3, Bell, ChevronDown,
  ChevronRight, Search, RefreshCw, Plus, Menu, X,
  Clock3, Library, Store, Wallet, Mail, ThumbsUp,
  ArrowUpDown, Briefcase, Building2, Pencil, Trash2,
  UserRound, CheckCircle2, Calendar, FileSpreadsheet,
  SlidersHorizontal, LockKeyhole, Eye, EyeOff, LogOut,
  Send, Phone, Inbox
} from 'lucide-react'
import './App.css'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  withCredentials: true
})

const initialForm = {
  studentId: '',
  fullName: '',
  email: '',
  department: '',
  year: '1',
  phone: '',
  status: 'Active'
}

const quickLinks = [
  { label: 'Students', icon: Users, color: 'green' },
  { label: 'Settings', icon: Settings, color: 'dark' },
  { label: 'Subjects', icon: BookOpen, color: 'blue' },
  { label: 'SMS', icon: Mail, color: 'red' },
  { label: 'WASSCE Analysis', icon: ArrowUpDown, color: 'orange' },
  { label: 'E-Voter', icon: ThumbsUp, color: 'blue' },
  { label: 'Collect Fees', icon: Wallet, color: 'green' }
]

const tabs = ['GENERAL', 'EXEAT', 'LIBRARY', 'STORES']

const resultSamples = [
  { name: 'Core ICT', className: '1 Bus 1', date: '31st Jul 2024', teacher: 'TWUM, AUGUSTINE' },
  { name: 'English Language', className: '1 Bus 1', date: '31st Jul 2024', teacher: 'Academic Department' }
]

function LoginPage({ onLogin, initialMessage }) {
  const [loginType, setLoginType] = useState('admin')
  const [setupMode, setSetupMode] = useState(false)
  const [setupRequested, setSetupRequested] = useState(false)
  const [email, setEmail] = useState('')
  const [studentId, setStudentId] = useState('')
  const [setupCode, setSetupCode] = useState('')
  const [password, setPassword] = useState('')
  const [passwordVisible, setPasswordVisible] = useState(false)
  const [message, setMessage] = useState(initialMessage || '')
  const [submitting, setSubmitting] = useState(false)
  const [cooldown, setCooldown] = useState(0)

  useEffect(() => {
    if (cooldown <= 0) return undefined

    const timer = window.setTimeout(() => {
      setCooldown(remaining => Math.max(remaining - 1, 0))
    }, 1000)

    return () => window.clearTimeout(timer)
  }, [cooldown])

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (submitting || cooldown > 0) return

    setSubmitting(true)
    setMessage('')

    try {
      const response = loginType === 'admin'
        ? await api.post('/auth/login', { email, password })
        : await api.post('/auth/student/login', { studentId, password })
      onLogin(response.data.user)
    } catch (error) {
      const errorMessage = error.response?.data?.message
      if (error.response?.status === 429) {
        const retryAfter = Number(error.response.headers?.['retry-after'])
        setCooldown(Number.isFinite(retryAfter) ? Math.max(0, Math.ceil(retryAfter)) : 0)
        setMessage(errorMessage || 'Too many login attempts. Please wait before trying again.')
      } else {
        setMessage(
          errorMessage ||
          'Unable to reach the login service. Check that the backend is running.'
        )
      }
    } finally {
      setSubmitting(false)
    }
  }

  const handleRequestSetupCode = async (event) => {
    event.preventDefault()
    if (submitting || cooldown > 0) return

    setSubmitting(true)
    setMessage('')

    try {
      const response = await api.post('/auth/student/password/request-code', { studentId })
      setSetupRequested(true)
      setMessage(response.data.message)
    } catch (error) {
      const errorMessage = error.response?.data?.message
      if (error.response?.status === 429) {
        const retryAfter = Number(error.response.headers?.['retry-after'])
        setCooldown(Number.isFinite(retryAfter) ? Math.max(0, Math.ceil(retryAfter)) : 0)
      }
      setMessage(errorMessage || 'Unable to send a verification code. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  const handleCompleteSetup = async (event) => {
    event.preventDefault()
    if (submitting) return

    setSubmitting(true)
    setMessage('')

    try {
      const response = await api.post('/auth/student/password/complete', {
        studentId,
        code: setupCode,
        password
      })
      onLogin(response.data.user)
    } catch (error) {
      setMessage(
        error.response?.data?.message ||
        'Unable to set your password. Please try again.'
      )
    } finally {
      setSubmitting(false)
    }
  }

  const changeLoginType = (type) => {
    setLoginType(type)
    setSetupMode(false)
    setSetupRequested(false)
    setMessage('')
  }

  return (
    <main className="login-screen">
      <div className="login-card">
        <section className="login-welcome">
          <div className="login-brand">
            <span className="login-brand-mark">S</span>
            <span>Student Management System</span>
          </div>
          <div className="login-welcome-copy">
            <span className="login-eyebrow">WELCOME BACK</span>
            <h1>Manage your school from one place.</h1>
            <p>Access student records and your academic overview with a clean, simple workspace.</p>
          </div>
          <div className="login-welcome-footer">StudentHub · School administration</div>
        </section>

        <section className="login-panel">
          <div className="login-mode-switch" role="tablist" aria-label="Sign-in type">
            <button
              type="button"
              role="tab"
              aria-selected={loginType === 'admin'}
              className={loginType === 'admin' ? 'active' : ''}
              onClick={() => changeLoginType('admin')}
            >
              Administrator
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={loginType === 'student'}
              className={loginType === 'student' ? 'active' : ''}
              onClick={() => changeLoginType('student')}
            >
              Student
            </button>
          </div>

          <div className="login-panel-heading">
            <span className="login-lock-icon"><LockKeyhole size={20} /></span>
            <span className="login-eyebrow">
              {setupMode ? 'STUDENT ACCOUNT SETUP' : loginType === 'admin' ? 'ADMIN PORTAL' : 'STUDENT PORTAL'}
            </span>
            <h2>{setupMode ? setupRequested ? 'Set your password' : 'Verify your email' : 'Login'}</h2>
            <p>
              {setupMode
                ? setupRequested
                  ? 'Enter the six-digit code sent to your registered email and choose a password.'
                  : 'We will send a verification code to the email address registered by your school.'
                : loginType === 'admin'
                  ? 'Enter your email and password to continue.'
                  : 'Enter your student ID and password to continue.'}
            </p>
          </div>

          {setupMode ? (
            <form className="login-form" onSubmit={setupRequested ? handleCompleteSetup : handleRequestSetupCode}>
              <label className="login-field">
                <span>Student ID</span>
                <input
                  name="studentId"
                  autoComplete="username"
                  placeholder="Enter your student ID"
                  value={studentId}
                  onChange={event => setStudentId(event.target.value)}
                  required
                />
              </label>

              {setupRequested && (
                <>
                  <label className="login-field">
                    <span>Email verification code</span>
                    <input
                      name="setupCode"
                      inputMode="numeric"
                      autoComplete="one-time-code"
                      maxLength={6}
                      placeholder="Six-digit code"
                      value={setupCode}
                      onChange={event => setSetupCode(event.target.value.replace(/\D/g, '').slice(0, 6))}
                      required
                    />
                  </label>
                  <div className="login-field">
                    <label htmlFor="setup-password">New password</label>
                    <span className="login-password-wrap">
                      <input
                        id="setup-password"
                        type={passwordVisible ? 'text' : 'password'}
                        name="new-password"
                        autoComplete="new-password"
                        minLength={12}
                        placeholder="At least 12 characters"
                        value={password}
                        onChange={event => setPassword(event.target.value)}
                        required
                      />
                      <button
                        className="login-password-toggle"
                        type="button"
                        aria-label={passwordVisible ? 'Hide password' : 'Show password'}
                        onClick={() => setPasswordVisible(visible => !visible)}
                      >
                        {passwordVisible ? <EyeOff size={17} /> : <Eye size={17} />}
                      </button>
                    </span>
                  </div>
                </>
              )}

              <button className="login-submit" type="submit" disabled={submitting || cooldown > 0}>
                {submitting
                  ? setupRequested ? 'Setting password...' : 'Sending code...'
                  : cooldown > 0
                    ? `Try again in ${Math.floor(cooldown / 60)}:${String(cooldown % 60).padStart(2, '0')}`
                    : setupRequested ? 'Set password' : 'Send email code'}
                {cooldown === 0 && <span>→</span>}
              </button>
              {setupRequested && (
                <button
                  className="login-secondary-action"
                  type="button"
                  onClick={handleRequestSetupCode}
                  disabled={submitting || cooldown > 0}
                >
                  Send another code
                </button>
              )}
              <button
                className="login-secondary-action"
                type="button"
                onClick={() => {
                  setSetupMode(false)
                  setSetupRequested(false)
                  setMessage('')
                }}
              >
                Back to student login
              </button>
              {message && <p className="login-message" role="status">{message}</p>}
            </form>
          ) : (
            <form className="login-form" onSubmit={handleSubmit}>
              {loginType === 'admin' ? (
                <label className="login-field">
                  <span>Email address</span>
                  <input
                    type="email"
                    name="email"
                    autoComplete="username"
                    placeholder="you@school.edu"
                    value={email}
                    onChange={event => setEmail(event.target.value)}
                    required
                  />
                </label>
              ) : (
                <label className="login-field">
                  <span>Student ID</span>
                  <input
                    name="studentId"
                    autoComplete="username"
                    placeholder="Enter your student ID"
                    value={studentId}
                    onChange={event => setStudentId(event.target.value)}
                    required
                  />
                </label>
              )}

              <div className="login-field">
                <label htmlFor="login-password">Password</label>
                <span className="login-password-wrap">
                  <input
                    id="login-password"
                    type={passwordVisible ? 'text' : 'password'}
                    name="password"
                    autoComplete="current-password"
                    placeholder="Enter your password"
                    value={password}
                    onChange={event => setPassword(event.target.value)}
                    required
                  />
                  <button
                    className="login-password-toggle"
                    type="button"
                    aria-label={passwordVisible ? 'Hide password' : 'Show password'}
                    onClick={() => setPasswordVisible(visible => !visible)}
                  >
                    {passwordVisible ? <EyeOff size={17} /> : <Eye size={17} />}
                  </button>
                </span>
              </div>

              <button className="login-submit" type="submit" disabled={submitting || cooldown > 0}>
                {submitting
                  ? 'Logging in...'
                  : cooldown > 0
                    ? `Try again in ${Math.floor(cooldown / 60)}:${String(cooldown % 60).padStart(2, '0')}`
                    : 'Login'}
                {cooldown === 0 && <span>→</span>}
              </button>
              {loginType === 'student' && (
                <button
                  className="login-secondary-action"
                  type="button"
                  onClick={() => {
                    setSetupMode(true)
                    setSetupRequested(false)
                    setMessage('')
                  }}
                >
                  First-time login or forgot your password?
                </button>
              )}
              {message && (
                <p className="login-message" role="status">
                  {message}
                  {cooldown > 0 && ` Try again in ${Math.floor(cooldown / 60)}:${String(cooldown % 60).padStart(2, '0')}.`}
                </p>
              )}
            </form>
          )}
        </section>
      </div>
    </main>
  )
}

const getTodayDate = () => {
  const date = new Date()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${date.getFullYear()}-${month}-${day}`
}

function AttendancePage({ onUnauthorized }) {
  const [date, setDate] = useState(getTodayDate)
  const [records, setRecords] = useState([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const loadAttendance = useCallback(async () => {
    setLoading(true)
    setError('')
    setNotice('')

    try {
      const response = await api.get('/attendance', { params: { date } })
      setRecords(response.data.data || [])
      return true
    } catch (requestError) {
      if (!onUnauthorized(requestError)) {
        setError(
          requestError.response?.data?.message ||
          'Unable to load attendance. Please try again.'
        )
      }
      return false
    } finally {
      setLoading(false)
    }
  }, [date, onUnauthorized])

  useEffect(() => {
    loadAttendance()
  }, [loadAttendance])

  const updateStatus = (studentId, status) => {
    setRecords(previous => previous.map(record => (
      record._id === studentId ? { ...record, status } : record
    )))
    setNotice('')
  }

  const markAllPresent = () => {
    setRecords(previous => previous.map(record => ({
      ...record,
      status: 'Present'
    })))
    setNotice('')
  }

  const saveAttendance = async () => {
    setSaving(true)
    setError('')
    setNotice('')

    try {
      await api.put('/attendance', {
        date,
        records: records.map(record => ({
          studentId: record._id,
          status: record.status
        }))
      })
      setNotice('Attendance saved successfully.')
    } catch (requestError) {
      if (!onUnauthorized(requestError)) {
        setError(
          requestError.response?.data?.message ||
          'Unable to save attendance. Please try again.'
        )
      }
    } finally {
      setSaving(false)
    }
  }

  const countStatus = (status) => records.filter(record => record.status === status).length
  const markedCount = records.filter(record => record.status !== 'Not marked').length

  return (
    <section className="attendance-page">
      <header className="attendance-heading">
        <div>
          <h1><ClipboardCheck size={23} /> Attendance</h1>
          <p>Take and review the daily student register.</p>
        </div>
        <label className="attendance-date">
          <CalendarDays size={17} />
          <span>Date</span>
          <input
            type="date"
            value={date}
            onChange={event => setDate(event.target.value)}
          />
        </label>
      </header>

      <div className="attendance-summary">
        <article className="attendance-summary-card">
          <span className="attendance-summary-icon total"><Users size={18} /></span>
          <div><small>STUDENTS</small><strong>{records.length}</strong></div>
        </article>
        <article className="attendance-summary-card">
          <span className="attendance-summary-icon present"><CheckCircle2 size={18} /></span>
          <div><small>PRESENT</small><strong>{countStatus('Present')}</strong></div>
        </article>
        <article className="attendance-summary-card">
          <span className="attendance-summary-icon absent"><X size={18} /></span>
          <div><small>ABSENT</small><strong>{countStatus('Absent')}</strong></div>
        </article>
        <article className="attendance-summary-card">
          <span className="attendance-summary-icon late"><Clock3 size={18} /></span>
          <div><small>LATE</small><strong>{countStatus('Late')}</strong></div>
        </article>
        <article className="attendance-summary-card">
          <span className="attendance-summary-icon excused"><Calendar size={18} /></span>
          <div><small>EXCUSED</small><strong>{countStatus('Excused')}</strong></div>
        </article>
        <article className="attendance-summary-card">
          <span className="attendance-summary-icon unmarked"><ClipboardCheck size={18} /></span>
          <div><small>NOT MARKED</small><strong>{records.length - markedCount}</strong></div>
        </article>
      </div>

      {notice && <div className="attendance-feedback success" role="status">{notice}</div>}
      {error && <div className="attendance-feedback error" role="alert">{error}</div>}

      <section className="attendance-panel">
        <div className="attendance-panel-heading">
          <div>
            <h2>Daily register</h2>
            <p>{markedCount} of {records.length} students marked</p>
          </div>
          <button
            className="attendance-mark-all"
            type="button"
            onClick={markAllPresent}
            disabled={loading || records.length === 0}
          >
            <CheckCircle2 size={15} /> Mark all present
          </button>
        </div>

        <div className="attendance-table-wrap">
          <table className="attendance-table">
            <thead>
              <tr>
                <th>STUDENT</th>
                <th>STUDENT ID</th>
                <th>DEPARTMENT</th>
                <th>ATTENDANCE</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td className="attendance-empty" colSpan="4">Loading attendance...</td></tr>
              ) : records.length === 0 ? (
                <tr><td className="attendance-empty" colSpan="4">No students are registered yet.</td></tr>
              ) : records.map(record => (
                <tr key={record._id}>
                  <td>
                    <div className="attendance-student">
                      <span className="attendance-avatar">
                        {(record.fullName || 'S').charAt(0).toUpperCase()}
                      </span>
                      <span>
                        <strong>{record.fullName}</strong>
                        <small>Year {record.year || '-'}</small>
                      </span>
                    </div>
                  </td>
                  <td>{record.studentId}</td>
                  <td>{record.department}</td>
                  <td>
                    <select
                      className={`attendance-status status-${record.status.toLowerCase().replace(' ', '-')}`}
                      aria-label={`Attendance for ${record.fullName}`}
                      value={record.status}
                      onChange={event => updateStatus(record._id, event.target.value)}
                    >
                      <option>Not marked</option>
                      <option>Present</option>
                      <option>Absent</option>
                      <option>Late</option>
                      <option>Excused</option>
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <footer className="attendance-panel-footer">
          <span>Attendance is saved per student and date.</span>
          <button
            className="attendance-save"
            type="button"
            onClick={saveAttendance}
            disabled={loading || saving || records.length === 0}
          >
            {saving ? 'Saving...' : 'Save attendance'}
          </button>
        </footer>
      </section>
    </section>
  )
}

function SmsPage({ onUnauthorized }) {
  const [students, setStudents] = useState([])
  const [messages, setMessages] = useState([])
  const [selectedIds, setSelectedIds] = useState([])
  const [recipientSearch, setRecipientSearch] = useState('')
  const [text, setText] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const loadSmsData = useCallback(async () => {
    setLoading(true)
    setError('')

    try {
      const [studentsResponse, messagesResponse] = await Promise.all([
        api.get('/students'),
        api.get('/messages')
      ])
      setStudents(studentsResponse.data.data || [])
      setMessages(messagesResponse.data.data || [])
    } catch (requestError) {
      if (!onUnauthorized(requestError)) {
        setError(
          requestError.response?.data?.message ||
          'Unable to load SMS recipients and outbox.'
        )
      }
    } finally {
      setLoading(false)
    }
  }, [onUnauthorized])

  useEffect(() => {
    loadSmsData()
  }, [loadSmsData])

  const recipients = students.filter(student => student.phone?.trim())
  const visibleStudents = students.filter(student => {
    const keyword = recipientSearch.trim().toLowerCase()
    return !keyword ||
      student.fullName?.toLowerCase().includes(keyword) ||
      student.studentId?.toLowerCase().includes(keyword) ||
      student.phone?.toLowerCase().includes(keyword)
  })
  const allRecipientsSelected = recipients.length > 0 &&
    selectedIds.length === recipients.length

  const toggleRecipient = (studentId) => {
    setSelectedIds(previous => (
      previous.includes(studentId)
        ? previous.filter(id => id !== studentId)
        : [...previous, studentId]
    ))
    setNotice('')
  }

  const toggleAllRecipients = () => {
    setSelectedIds(allRecipientsSelected ? [] : recipients.map(student => student._id))
    setNotice('')
  }

  const queueSms = async (event) => {
    event.preventDefault()
    setSaving(true)
    setError('')
    setNotice('')

    try {
      const response = await api.post('/messages', {
        text,
        studentIds: selectedIds
      })
      setMessages(previous => [response.data.data, ...previous].slice(0, 50))
      setSelectedIds([])
      setText('')
      setNotice(response.data.message)
    } catch (requestError) {
      if (!onUnauthorized(requestError)) {
        setError(
          requestError.response?.data?.message ||
          'Unable to add this message to the outbox.'
        )
      }
    } finally {
      setSaving(false)
    }
  }

  const deleteMessage = async (message) => {
    if (!window.confirm('Remove this message from the outbox?')) return

    setError('')
    setNotice('')

    try {
      await api.delete(`/messages/${message._id}`)
      setMessages(previous => previous.filter(item => item._id !== message._id))
      setNotice('Message removed from the outbox.')
    } catch (requestError) {
      if (!onUnauthorized(requestError)) {
        setError(
          requestError.response?.data?.message ||
          'Unable to remove this message.'
        )
      }
    }
  }

  return (
    <section className="sms-module">
      <header className="sms-module-heading">
        <div>
          <h1><MessageSquare size={22} /> SMS Messaging</h1>
          <p>Compose a message and add it to the delivery outbox.</p>
        </div>
        <button
          className="sms-refresh-button"
          type="button"
          onClick={loadSmsData}
          disabled={loading}
        >
          <RefreshCw size={15} /> {loading ? 'Refreshing...' : 'Refresh'}
        </button>
      </header>

      <div className="sms-provider-notice">
        <Inbox size={18} />
        <p><strong>Africa&apos;s Talking:</strong> messages are sent when gateway credentials are configured. Otherwise, they remain in the outbox.</p>
      </div>

      {notice && <div className="sms-module-feedback success" role="status">{notice}</div>}
      {error && <div className="sms-module-feedback error" role="alert">{error}</div>}

      <div className="sms-module-grid">
        <section className="panel sms-compose-panel">
          <div className="sms-module-panel-heading">
            <div>
              <h2>Compose message</h2>
              <p>Choose recipients who have a phone number.</p>
            </div>
            <span className="sms-recipient-count">{selectedIds.length} selected</span>
          </div>

          <div className="sms-recipient-list">
            <div className="sms-recipient-list-heading">
              <strong>Recipients</strong>
              <div className="sms-recipient-actions">
                <input
                  type="search"
                  value={recipientSearch}
                  onChange={event => setRecipientSearch(event.target.value)}
                  placeholder="Search"
                  aria-label="Search recipients"
                />
                <button
                  type="button"
                  onClick={toggleAllRecipients}
                  disabled={loading || recipients.length === 0}
                >
                  {allRecipientsSelected ? 'Clear selection' : 'Select all'}
                </button>
              </div>
            </div>

            {loading ? (
              <p className="sms-recipient-empty">Loading students...</p>
            ) : students.length === 0 ? (
              <p className="sms-recipient-empty">No students are registered yet.</p>
            ) : visibleStudents.length === 0 ? (
              <p className="sms-recipient-empty">No matching recipients.</p>
            ) : (
              visibleStudents.map(student => {
                const hasPhone = Boolean(student.phone?.trim())
                return (
                  <label
                    className={`sms-recipient ${hasPhone ? '' : 'without-phone'}`}
                    key={student._id}
                  >
                    <input
                      type="checkbox"
                      checked={selectedIds.includes(student._id)}
                      disabled={!hasPhone}
                      onChange={() => toggleRecipient(student._id)}
                    />
                    <span className="sms-recipient-avatar">
                      {(student.fullName || 'S').charAt(0).toUpperCase()}
                    </span>
                    <span className="sms-recipient-info">
                      <strong>{student.fullName}</strong>
                      <small>{hasPhone ? student.phone : 'Add a phone number first'}</small>
                    </span>
                    <Phone size={14} />
                  </label>
                )
              })
            )}
          </div>

          <form className="sms-compose-form" onSubmit={queueSms}>
            <label htmlFor="sms-message-text">Message</label>
            <textarea
              id="sms-message-text"
              maxLength={500}
              placeholder="Type your message..."
              value={text}
              onChange={event => {
                setText(event.target.value)
                setNotice('')
              }}
              required
            />
            <div className="sms-compose-footer">
              <small>{text.length}/500 characters</small>
              <button
                type="submit"
                disabled={saving || loading || selectedIds.length === 0 || !text.trim()}
              >
                <Send size={15} /> {saving ? 'Sending...' : 'Send / Queue SMS'}
              </button>
            </div>
          </form>
        </section>

        <section className="panel sms-outbox-panel">
          <div className="sms-module-panel-heading">
            <div>
              <h2>Message outbox</h2>
              <p>Latest 50 queued messages</p>
            </div>
            <button
              className="sms-outbox-refresh"
              type="button"
              onClick={loadSmsData}
              disabled={loading}
              title="Refresh outbox"
              aria-label="Refresh outbox"
            >
              <RefreshCw size={15} />
            </button>
          </div>

          {loading ? (
            <p className="sms-outbox-empty">Loading outbox...</p>
          ) : messages.length === 0 ? (
            <p className="sms-outbox-empty">No messages queued yet.</p>
          ) : (
            <div className="sms-outbox-list">
              {messages.map(message => (
                <article className="sms-outbox-item" key={message._id}>
                  <div className="sms-outbox-item-top">
                    {(() => {
                      const statuses = message.recipients.map(recipient => recipient.status)
                      const allSent = statuses.length > 0 && statuses.every(status => status === 'Sent')
                      const allFailed = statuses.length > 0 && statuses.every(status => status === 'Failed')
                      const badge = allSent ? 'Sent' : allFailed ? 'Failed' : 'Queued · Not sent'
                      return <span className={`sms-queued-badge sms-status-${badge.toLowerCase().split(' ')[0]}`}>{badge}</span>
                    })()}
                    <time>{new Date(message.createdAt).toLocaleString()}</time>
                  </div>
                  <p>{message.text}</p>
                  <div className="sms-outbox-item-footer">
                    <small>{message.recipients.length} recipient{message.recipients.length === 1 ? '' : 's'}</small>
                    <button
                      type="button"
                      onClick={() => deleteMessage(message)}
                      title="Delete message"
                      aria-label={`Delete message: ${message.text}`}
                    >
                      <Trash2 size={13} /> Delete
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </section>
  )
}

function ModulePage({ name, onDashboard }) {
  const configs = {
    Settings: { description: 'Configure system preferences and academic options.', fields: ['Preference', 'Value'] },
    Timetables: { description: 'Create and review class timetables.', fields: ['Class', 'Subject', 'Day', 'Time'] },
    Staffs: { description: 'Add, edit, search, and organize staff records.', fields: ['Name', 'Role', 'Email', 'Phone'] },
    Birthdays: { description: 'Track upcoming birthdays.', fields: ['Name', 'Date', 'Group'] },
    'Super Users': { description: 'Manage administrator accounts and roles.', fields: ['Name', 'Email', 'Role'] },
    Examinations: { description: 'Create and manage examinations.', fields: ['Title', 'Subject', 'Date', 'Status'] },
    'Student Records': { description: 'Manage student academic records.', fields: ['Student', 'Student ID', 'Subject', 'Grade'] },
    'Dispatch Reports': { description: 'Generate and export academic reports.', fields: ['Report', 'Type', 'Date', 'Status'] },
    'Exams Analysis': { description: 'Analyze examination performance.', fields: ['Exam', 'Average', 'Pass Rate', 'Top Score'] },
    'WASSCE Analysis': { description: 'Analyze WASSCE performance.', fields: ['Subject', 'Year', 'Pass Rate', 'Candidates'] },
    Subjects: { description: 'Add, edit, search, and organize subjects.', fields: ['Subject', 'Code', 'Department'] },
    Classes: { description: 'Add, edit, search, and organize classes.', fields: ['Class', 'Year', 'Track', 'Capacity'] },
    'Published Results': { description: 'Publish and view academic results.', fields: ['Title', 'Subject', 'Status', 'Published Date'] },
    'E-Voter': { description: 'Manage configured school voting events.', fields: ['Election', 'Candidates', 'Status'] },
    'Collect Fees': { description: 'Record and review fee collections.', fields: ['Student', 'Amount', 'Category', 'Status'] }
  }
  const config = configs[name] || { description: 'Manage this module workspace.', fields: ['Name', 'Description', 'Status'] }
  const storageKey = `sms-module-${name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`
  const [records, setRecords] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(storageKey) || '[]')
    } catch {
      return []
    }
  })
  const [search, setSearch] = useState('')
  const [editingIndex, setEditingIndex] = useState(null)
  const [form, setForm] = useState(() => Object.fromEntries(config.fields.map(field => [field, ''])))

  useEffect(() => {
    localStorage.setItem(storageKey, JSON.stringify(records))
  }, [records, storageKey])

  const saveRecord = (event) => {
    event.preventDefault()
    if (!form[config.fields[0]]?.trim()) return
    const nextRecord = { ...form, _savedAt: new Date().toISOString() }
    setRecords(previous => editingIndex === null
      ? [nextRecord, ...previous]
      : previous.map((record, index) => index === editingIndex ? nextRecord : record)
    )
    setEditingIndex(null)
    setForm(Object.fromEntries(config.fields.map(field => [field, ''])))
  }

  const deleteRecord = (index) => {
    if (window.confirm(`Delete this ${name} record?`)) {
      setRecords(previous => previous.filter((_, recordIndex) => recordIndex !== index))
    }
  }

  const editRecord = (record, index) => {
    setEditingIndex(index)
    setForm(Object.fromEntries(config.fields.map(field => [field, record[field] || ''])))
  }

  const exportCsv = () => {
    const headers = config.fields
    const rows = records.map(record => headers.map(field => `"${String(record[field] || '').replace(/"/g, '""')}"`).join(','))
    const csv = [headers.join(','), ...rows].join('\n')
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }))
    const link = document.createElement('a')
    link.href = url
    link.download = `${name.toLowerCase().replace(/\s+/g, '-')}.csv`
    link.click()
    URL.revokeObjectURL(url)
  }

  const visibleRecords = records.filter(record =>
    config.fields.some(field => String(record[field] || '').toLowerCase().includes(search.toLowerCase()))
  )

  return (
    <section className="module-page">
      <header className="module-page-heading">
        <div><h1>{name}</h1><p>{config.description}</p></div>
        <button type="button" onClick={onDashboard}>Back to dashboard</button>
      </header>

      <div className="module-toolbar">
        <div className="sms-search">
          <Search size={16} />
          <input
            type="search"
            value={search}
            onChange={event => setSearch(event.target.value)}
            placeholder={`Search ${name.toLowerCase()}...`}
          />
        </div>
        {records.length > 0 && (
          <button type="button" className="module-export" onClick={exportCsv}>
            Export CSV
          </button>
        )}
      </div>

      <div className="module-workgrid">
        <form className="module-form-card" onSubmit={saveRecord}>
          <h2>{editingIndex === null ? `Add ${name}` : `Edit ${name}`}</h2>
          {config.fields.map(field => (
            <label key={field}>
              {field}
              {field.toLowerCase().includes('date') ? (
                <input
                  type="date"
                  value={form[field]}
                  onChange={event => setForm(previous => ({ ...previous, [field]: event.target.value }))}
                  required={config.fields.indexOf(field) === 0}
                />
              ) : (
                <input
                  value={form[field]}
                  onChange={event => setForm(previous => ({ ...previous, [field]: event.target.value }))}
                  required={config.fields.indexOf(field) === 0}
                />
              )}
            </label>
          ))}
          <div className="module-form-actions">
            {editingIndex !== null && (
              <button type="button" onClick={() => {
                setEditingIndex(null)
                setForm(Object.fromEntries(config.fields.map(field => [field, ''])))
              }}>
                Cancel
              </button>
            )}
            <button type="submit">{editingIndex === null ? 'Save' : 'Update'}</button>
          </div>
        </form>

        <div className="module-record-card">
          <div className="module-record-heading">
            <h2>{name} records</h2>
            <span>{visibleRecords.length}</span>
          </div>
          {visibleRecords.length === 0 ? (
            <p className="module-empty">{search ? 'No matching records.' : `No ${name.toLowerCase()} records yet.`}</p>
          ) : (
            <div className="module-record-list">
              {visibleRecords.map((record, index) => (
                <article key={`${record._savedAt}-${index}`}>
                  <div>
                    <strong>{record[config.fields[0]]}</strong>
                    {config.fields.slice(1, 3).map(field => record[field] && (
                      <small key={field}>{field}: {record[field]}</small>
                    ))}
                  </div>
                  <div className="module-record-actions">
                    <button type="button" title="Edit" onClick={() => editRecord(record, records.indexOf(record))}>
                      <Pencil size={14} />
                    </button>
                    <button type="button" title="Delete" onClick={() => deleteRecord(records.indexOf(record))}>
                      <Trash2 size={14} />
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  )
}

function ExamSheetsPage({ isAdmin, onDashboard, onUnauthorized }) {
  const [sheets, setSheets] = useState([])
  const [title, setTitle] = useState('')
  const [subject, setSubject] = useState('')
  const [file, setFile] = useState(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const fileInputRef = useRef(null)

  const loadSheets = useCallback(async () => {
    setLoading(true)
    setError('')

    try {
      const response = await api.get('/exam-sheets')
      setSheets(response.data.sheets || [])
    } catch (requestError) {
      if (!onUnauthorized(requestError)) {
        setError(
          requestError.response?.data?.message ||
          'Unable to load exam sheets. Please try again.'
        )
      }
    } finally {
      setLoading(false)
    }
  }, [onUnauthorized])

  useEffect(() => {
    loadSheets()
  }, [loadSheets])

  const uploadSheet = async (event) => {
    event.preventDefault()
    if (!file || saving) return

    setSaving(true)
    setError('')
    setNotice('')
    const formData = new FormData()
    formData.append('title', title.trim())
    formData.append('subject', subject.trim())
    formData.append('file', file)

    try {
      await api.post('/exam-sheets', formData)
      setTitle('')
      setSubject('')
      setFile(null)
      if (fileInputRef.current) fileInputRef.current.value = ''
      setNotice('Exam sheet uploaded successfully.')
      await loadSheets()
    } catch (requestError) {
      if (!onUnauthorized(requestError)) {
        setError(
          requestError.response?.data?.message ||
          'Unable to upload exam sheet. Please try again.'
        )
      }
    } finally {
      setSaving(false)
    }
  }

  const openSheet = (sheet) => {
    const url = api.getUri({ url: `/exam-sheets/${sheet._id}/view` })
    const openedWindow = window.open(url, '_blank')
    if (!openedWindow) {
      setError('Allow pop-ups to open this exam sheet.')
    } else {
      openedWindow.opener = null
    }
  }

  const downloadSheet = async (sheet) => {
    setError('')

    try {
      const response = await api.get(`/exam-sheets/${sheet._id}/download`, {
        responseType: 'blob'
      })
      const objectUrl = URL.createObjectURL(response.data)
      const link = document.createElement('a')
      link.href = objectUrl
      link.download = sheet.originalName || sheet.title
      document.body.appendChild(link)
      link.click()
      link.remove()
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000)
    } catch (requestError) {
      if (!onUnauthorized(requestError)) {
        setError(
          requestError.response?.data?.message ||
          'Unable to download exam sheet. Please try again.'
        )
      }
    }
  }

  return (
    <section className="exam-sheets-page">
      <header className="module-page-heading">
        <div>
          <h1>Exam Sheets</h1>
          <p>
            {isAdmin
              ? 'Upload and share exam documents with students.'
              : 'Open or download exam documents shared by your school.'}
          </p>
        </div>
        {isAdmin && (
          <button type="button" onClick={onDashboard}>Back to dashboard</button>
        )}
      </header>

      {notice && <div className="sms-alert success-alert">{notice}</div>}
      {error && <div className="sms-alert error-alert" role="alert">{error}</div>}

      <div className={`exam-sheets-grid ${isAdmin ? 'admin' : 'student'}`}>
        {isAdmin && (
          <form className="exam-upload-card" onSubmit={uploadSheet}>
            <h2>Upload exam sheet</h2>
            <label>
              Title
              <input
                value={title}
                onChange={event => setTitle(event.target.value)}
                maxLength={150}
                required
              />
            </label>
            <label>
              Subject
              <input
                value={subject}
                onChange={event => setSubject(event.target.value)}
                maxLength={100}
                required
              />
            </label>
            <label>
              File
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.jpg,.jpeg,.png"
                onChange={event => setFile(event.target.files?.[0] || null)}
                required
              />
              <small>PDF, Word, Excel, PowerPoint or image, up to 10 MB.</small>
            </label>
            <button type="submit" disabled={saving || !file}>
              {saving ? 'Uploading...' : 'Upload sheet'}
            </button>
          </form>
        )}

        <section className="exam-sheet-list">
          <div className="exam-sheet-list-heading">
            <div>
              <h2>Available exam sheets</h2>
              <p>{sheets.length} shared document{sheets.length === 1 ? '' : 's'}</p>
            </div>
            <button type="button" onClick={loadSheets} disabled={loading} aria-label="Refresh exam sheets">
              <RefreshCw size={16} />
            </button>
          </div>

          {loading ? (
            <p className="exam-sheet-empty">Loading exam sheets...</p>
          ) : sheets.length === 0 ? (
            <p className="exam-sheet-empty">No exam sheets have been uploaded yet.</p>
          ) : (
            <div className="exam-sheet-items">
              {sheets.map(sheet => (
                <article className="exam-sheet-item" key={sheet._id}>
                  <div className="exam-sheet-icon"><FileSpreadsheet size={20} /></div>
                  <div className="exam-sheet-info">
                    <strong>{sheet.title}</strong>
                    <span>{sheet.subject} · {sheet.originalName}</span>
                    <small>{new Date(sheet.createdAt).toLocaleDateString()}</small>
                  </div>
                  <div className="exam-sheet-actions">
                    <button type="button" onClick={() => openSheet(sheet)}>Open</button>
                    <button type="button" onClick={() => downloadSheet(sheet)}>Download</button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </section>
  )
}

function StudentDashboard({ user, onLogout, onUnauthorized, error }) {
  return (
    <div className="student-portal">
      <header className="student-portal-header">
        <div className="top-brand">
          <div className="sms-logo">S</div>
          <div>
            <strong>StudentHub</strong>
            <span>Student portal</span>
          </div>
        </div>
        <div className="student-portal-account">
          <div>
            <strong>{user.name || 'Student'}</strong>
            <span>{user.studentId}</span>
          </div>
          <button type="button" onClick={onLogout} aria-label="Log out">
            <LogOut size={17} /> Log out
          </button>
        </div>
      </header>
      <main className="student-portal-main">
        <section className="student-portal-welcome">
          <span>STUDENT DASHBOARD</span>
          <h1>Welcome, {user.name || 'Student'}</h1>
          <p>Your school's shared exam sheets are available below.</p>
        </section>
        {error && <div className="sms-alert error-alert" role="alert">{error}</div>}
        <ExamSheetsPage
          isAdmin={false}
          onUnauthorized={onUnauthorized}
        />
      </main>
    </div>
  )
}

function App() {
  const [user, setUser] = useState(null)
  const [authChecked, setAuthChecked] = useState(false)
  const [authMessage, setAuthMessage] = useState('')
  const [students, setStudents] = useState([])
  const [allStudents, setAllStudents] = useState([])
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const [modalOpen, setModalOpen] = useState(false)
  const [editingStudent, setEditingStudent] = useState(null)
  const [formData, setFormData] = useState(initialForm)
  const modalErrorRef = useRef(null)

  const [activeNav, setActiveNav] = useState('Dashboard')
  const [activeTab, setActiveTab] = useState('GENERAL')
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [menuSearch, setMenuSearch] = useState('')
  const [notificationsOpen, setNotificationsOpen] = useState(false)
  const [accountOpen, setAccountOpen] = useState(false)
  const [expanded, setExpanded] = useState({
    Administration: true,
    People: true,
    Academics: true
  })

  useEffect(() => {
    if (modalOpen && error) {
      modalErrorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
    }
  }, [error, modalOpen])

  useEffect(() => {
    let active = true

    api.get('/auth/me')
      .then(response => {
        if (active) setUser(response.data.user)
      })
      .catch(error => {
        if (active && error.response?.status !== 401) {
          setAuthMessage('Cannot verify your session. Check that the backend is running.')
        }
      })
      .finally(() => {
        if (active) setAuthChecked(true)
      })

    return () => {
      active = false
    }
  }, [])

  const handleUnauthorized = useCallback((error) => {
    if (error.response?.status !== 401) return false

    setUser(null)
    setAuthMessage('Your session has expired. Please log in again.')
    return true
  }, [])

  const loadStudents = useCallback(async (keyword = '') => {
    setLoading(true)
    setError('')

    try {
      const allResponse = await api.get('/students')
      const allData = allResponse.data.data || []
      setAllStudents(allData)

      if (keyword.trim()) {
        const searchResponse = await api.get('/students/search', {
          params: { q: keyword.trim() }
        })
        setStudents(searchResponse.data.data || [])
      } else {
        setStudents(allData)
      }
    } catch (err) {
      if (handleUnauthorized(err)) return

      setError(
        err.response?.data?.message ||
        'Cannot connect to backend. Check that the server is running on port 5000.'
      )
    } finally {
      setLoading(false)
    }
  }, [handleUnauthorized])

  useEffect(() => {
    if (!user || user.role !== 'admin') return undefined

    const timer = setTimeout(() => loadStudents(search), 300)
    return () => clearTimeout(timer)
  }, [search, loadStudents, user])

  const totalStudents = allStudents.length
  const activeStudents = allStudents.filter(s => s.status === 'Active').length
  const inactiveStudents = allStudents.filter(s => s.status === 'Inactive').length
  const totalDepartments = new Set(
    allStudents.map(s => s.department).filter(Boolean)
  ).size

  const showNotice = (message) => {
    setNotice(message)
    setError('')
  }

  const chooseNavigation = (name) => {
    if (name === 'Messaging') name = 'SMS'

    setActiveNav(name)
    setSidebarOpen(false)
    setNotificationsOpen(false)
    setAccountOpen(false)

    if (
      name === 'Dashboard' ||
      name === 'Students' ||
      name === 'Attendance' ||
      name === 'SMS'
    ) {
      if (name === 'Students') {
        document.getElementById('recent-students')?.scrollIntoView({
          behavior: 'smooth'
        })
      }
      return
    }

    setNotice('')
    setError('')
  }

  const handleQuickLink = (name) => {
    if (name === 'Students') {
      chooseNavigation('Students')
    } else {
      chooseNavigation(name)
    }
  }

  const toggleSection = (name) => {
    setExpanded(previous => ({
      ...previous,
      [name]: !previous[name]
    }))
  }

  const openAddModal = () => {
    setEditingStudent(null)
    setFormData(initialForm)
    setError('')
    setModalOpen(true)
  }

  const openEditModal = (student) => {
    setEditingStudent(student)
    setFormData({
      studentId: student.studentId || '',
      fullName: student.fullName || '',
      email: student.email || '',
      department: student.department || '',
      year: String(student.year || 1),
      phone: student.phone || '',
      status: student.status || 'Active'
    })
    setError('')
    setModalOpen(true)
  }

  const handleChange = (event) => {
    const { name, value } = event.target
    setFormData(previous => ({
      ...previous,
      [name]: value
    }))
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    setSaving(true)
    setError('')
    setNotice('')

    const payload = {
      ...formData,
      studentId: formData.studentId.trim(),
      fullName: formData.fullName.trim(),
      email: formData.email.trim(),
      department: formData.department.trim(),
      year: Number(formData.year)
    }

    try {
      if (editingStudent) {
        await api.put(`/students/${editingStudent._id}`, payload)
        showNotice('Student updated successfully.')
      } else {
        await api.post('/students', payload)
        showNotice('Student added successfully.')
      }

      setModalOpen(false)
      setEditingStudent(null)
      setFormData(initialForm)
      await loadStudents(search)
    } catch (err) {
      if (handleUnauthorized(err)) return

      const validationErrors = err.response?.data?.errors
      setError(
        (Array.isArray(validationErrors) && validationErrors.length
          ? validationErrors.join(', ')
          : err.response?.data?.message) ||
        'Unable to save student. Please check the information and try again.'
      )
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (student) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete ${student.fullName}?`
    )

    if (!confirmed) return

    setError('')
    setNotice('')

    try {
      await api.delete(`/students/${student._id}`)
      showNotice(`${student.fullName} was deleted successfully.`)
      await loadStudents(search)
    } catch (err) {
      if (handleUnauthorized(err)) return

      setError(err.response?.data?.message || 'Unable to delete student.')
    }
  }

  const handleLogout = async () => {
    try {
      await api.post('/auth/logout')
      setUser(null)
      setSearch('')
      setError('')
      setNotice('')
      setAuthMessage('')
    } catch (error) {
      setAuthMessage(
        error.response?.data?.message ||
        'Unable to sign out. Please try again.'
      )
    }
  }

  const closeModal = () => {
    setModalOpen(false)
    setEditingStudent(null)
    setFormData(initialForm)
    setError('')
  }

  const formatDate = (date) => {
    if (!date) return '-'
    return new Date(date).toLocaleDateString()
  }

  const NavItem = ({ name, icon: Icon, expandable = false }) => (
    <button
      className={`sidebar-item ${activeNav === name ? 'selected' : ''}`}
      onClick={() => expandable ? toggleSection(name) : chooseNavigation(name)}
      type="button"
    >
      <Icon size={17} />
      <span>{name}</span>
      {expandable && (
        expanded[name]
          ? <ChevronDown size={15} className="nav-arrow" />
          : <ChevronRight size={15} className="nav-arrow" />
      )}
    </button>
  )

  const renderNavSection = (title, items) => (
    <div className="nav-group" key={title}>
      <button
        className="nav-section-heading"
        onClick={() => toggleSection(title)}
        type="button"
      >
        {title}
        {expanded[title]
          ? <ChevronDown size={13} />
          : <ChevronRight size={13} />}
      </button>

      {expanded[title] && items.map(item => (
        <NavItem
          key={item.name}
          name={item.name}
          icon={item.icon}
        />
      ))}
    </div>
  )

  if (!authChecked) {
    return <main className="auth-loading">Checking your session...</main>
  }

  if (!user) {
    return (
      <LoginPage
        initialMessage={authMessage}
        onLogin={(authenticatedUser) => {
          setUser(authenticatedUser)
          setAuthMessage('')
        }}
      />
    )
  }

  if (user.role === 'student') {
    return (
      <StudentDashboard
        user={user}
        onLogout={handleLogout}
        onUnauthorized={handleUnauthorized}
        error={authMessage}
      />
    )
  }

  return (
    <div className="sms-app">

      {/* TOP NAVIGATION */}
      <header className="topbar">
        <div className="top-brand">
          <div className="sms-logo">S</div>
          <div>
            <strong>SMS</strong>
            <span>2025–2026 • Sem: 1</span>
          </div>
        </div>

        <div className="topbar-actions">
          <div className="top-popover-wrap">
            <button
              className="top-icon-button"
              title="Notifications"
              type="button"
              aria-expanded={notificationsOpen}
              onClick={() => {
                setNotificationsOpen(open => !open)
                setAccountOpen(false)
              }}
            >
              <Bell size={18} />
              {notice && <span className="notification-dot" />}
            </button>
            {notificationsOpen && (
              <div className="top-popover notification-popover">
                <strong>Notifications</strong>
                <p>{notice || 'No new notifications.'}</p>
                {notice && (
                  <button type="button" onClick={() => setNotice('')}>
                    Mark as read
                  </button>
                )}
              </div>
            )}
          </div>

          <div className="top-popover-wrap">
          <button
            className="account-button"
            type="button"
            aria-expanded={accountOpen}
            onClick={() => {
              setAccountOpen(open => !open)
              setNotificationsOpen(false)
            }}
          >
            <span className="account-avatar">
              <UserRound size={17} />
            </span>
            <span>{user.email}</span>
            <ChevronDown size={15} />
          </button>
          {accountOpen && (
            <div className="top-popover account-popover">
              <strong>Signed in</strong>
              <p>{user.email}</p>
              <button type="button" onClick={() => chooseNavigation('Settings')}>
                Account settings
              </button>
            </div>
          )}
          </div>
          <button
            className="top-icon-button"
            type="button"
            title="Log out"
            aria-label="Log out"
            onClick={handleLogout}
          >
            <LogOut size={17} />
          </button>
        </div>
      </header>

      <div className="sms-body">

        {/* SIDEBAR */}
        <aside className={`sms-sidebar ${sidebarOpen ? 'sidebar-visible' : ''}`}>
          <div className="sidebar-mobile-heading">
            <strong>MENU</strong>
            <button onClick={() => setSidebarOpen(false)}><X size={19}/></button>
          </div>

          <div className="sidebar-search">
            <Search size={15} />
            <input
              placeholder="Search menu..."
              value={menuSearch}
              onChange={(event) => setMenuSearch(event.target.value)}
              onKeyDown={(event) => {
                if (event.key !== 'Enter') return

                const menuNames = [
                  'Dashboard', 'Settings', 'Timetables', 'Attendance', 'Messaging',
                  'Students', 'Staffs', 'Birthdays', 'Super Users', 'Examinations',
                  'Student Records', 'Exam Sheets', 'Dispatch Reports',
                  'Exams Analysis', 'WASSCE Analysis'
                ]
                const match = menuNames.find(name =>
                  name.toLowerCase().includes(menuSearch.trim().toLowerCase())
                )
                if (match) chooseNavigation(match)
              }}
            />
          </div>

          <div className="nav-category">HOME</div>
          <NavItem name="Dashboard" icon={LayoutDashboard} />

          {renderNavSection('Administration', [
            { name: 'Settings', icon: Settings },
            { name: 'Timetables', icon: CalendarDays },
            { name: 'Attendance', icon: ClipboardCheck },
            { name: 'Messaging', icon: MessageSquare }
          ])}

          {renderNavSection('People', [
            { name: 'Students', icon: Users },
            { name: 'Staffs', icon: Briefcase },
            { name: 'Birthdays', icon: Cake },
            { name: 'Super Users', icon: Shield }
          ])}

          {renderNavSection('Academics', [
            { name: 'Examinations', icon: GraduationCap },
            { name: 'Student Records', icon: BookOpen },
            { name: 'Exam Sheets', icon: FileSpreadsheet },
            { name: 'Dispatch Reports', icon: FileText },
            { name: 'Exams Analysis', icon: BarChart3 },
            { name: 'WASSCE Analysis', icon: ArrowUpDown }
          ])}

          <div className="sidebar-footer">
            <span>◇</span> Student Management System
          </div>
        </aside>

        {sidebarOpen && (
          <button
            className="sidebar-backdrop"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close menu"
          />
        )}

        {/* MAIN PANEL */}
        <main className="sms-main">

          <div className="academic-strip">
            <span><Clock3 size={14}/> Academic year 2025–2026</span>
            <span>Track: <strong>Single</strong></span>
          </div>

          <div className="mobile-menu">
            <button onClick={() => setSidebarOpen(true)}>
              <Menu size={21}/> Menu
            </button>
          </div>

          {activeNav === 'Attendance' ? (
            <AttendancePage onUnauthorized={handleUnauthorized} />
          ) : activeNav === 'SMS' ? (
            <SmsPage onUnauthorized={handleUnauthorized} />
          ) : activeNav === 'Exam Sheets' ? (
            <ExamSheetsPage
              isAdmin
              onUnauthorized={handleUnauthorized}
              onDashboard={() => chooseNavigation('Dashboard')}
            />
          ) : !['Dashboard', 'Students'].includes(activeNav) ? (
            <ModulePage
              name={activeNav}
              onDashboard={() => chooseNavigation('Dashboard')}
            />
          ) : (
          <div className="sms-content">

            {/* DASHBOARD BANNER */}
            <section className="dashboard-banner">
              <div className="banner-icon">
                <LayoutDashboard size={23}/>
              </div>

              <div className="banner-details">
                <h1>{activeNav === 'Students' ? 'Students' : 'Dashboard'}</h1>
                <div className="banner-meta">
                  <Calendar size={14}/>
                  <span>{new Date().toLocaleDateString(undefined, {
                    weekday: 'long',
                    day: 'numeric',
                    month: 'long',
                    year: 'numeric'
                  })}</span>
                  <span className="meta-dot">•</span>
                  <span className="blue-time">{new Date().toLocaleTimeString([], {
                    hour: '2-digit',
                    minute: '2-digit'
                  })}</span>
                  <span className="timezone-pill">Africa/Addis Ababa</span>
                </div>
              </div>

              <button
                className="banner-refresh"
                onClick={() => loadStudents(search)}
              >
                <RefreshCw size={16}/> Refresh
              </button>
            </section>

            {/* NOTIFICATIONS */}
            {notice && (
              <div className="sms-alert success-alert">
                <CheckCircle2 size={17}/>
                <span>{notice}</span>
                <button onClick={() => setNotice('')}><X size={16}/></button>
              </div>
            )}

            {error && !modalOpen && (
              <div className="sms-alert error-alert">
                <span>{error}</span>
                <button onClick={() => setError('')}><X size={16}/></button>
              </div>
            )}

            {/* QUICK ACCESS */}
            <section className="quick-access panel">
              <div className="panel-title">
                <span className="quick-icon"><Plus size={18}/></span>
                <h2>Quick Access</h2>
              </div>

              <div className="quick-buttons">
                {quickLinks.map(link => {
                  const Icon = link.icon
                  return (
                    <button
                      key={link.label}
                      className={`quick-button ${link.color}`}
                      onClick={() => handleQuickLink(link.label)}
                    >
                      <Icon size={16}/>
                      {link.label}
                    </button>
                  )
                })}
              </div>
            </section>

            {/* DASHBOARD TABS */}
            <section className="dashboard-tabs panel">
              {tabs.map(tab => (
                <button
                  key={tab}
                  className={activeTab === tab ? 'tab active-tab' : 'tab'}
                  onClick={() => {
                    setActiveTab(tab)
                    if (tab !== 'GENERAL') {
                      showNotice(`${tab} section is currently a visual preview. Its backend module has not been added yet.`)
                    } else {
                      setNotice('')
                    }
                  }}
                >
                  {tab}
                </button>
              ))}
            </section>

            {/* STATISTICS */}
            <section className="sms-stats-grid">

              <div className="sms-stat-card">
                <div className="sms-stat-icon stat-blue"><Users size={21}/></div>
                <div>
                  <span>STUDENTS</span>
                  <h2>{totalStudents}</h2>
                  <small>Live database count</small>
                </div>
              </div>

              <div className="sms-stat-card">
                <div className="sms-stat-icon stat-orange"><Briefcase size={21}/></div>
                <div>
                  <span>STAFF</span>
                  <h2>4</h2>
                  <small><span className="teaching-pill">3 Teaching</span> Demo data</small>
                </div>
              </div>

              <div className="sms-stat-card">
                <div className="sms-stat-icon stat-cyan"><Building2 size={21}/></div>
                <div>
                  <span>CLASSES</span>
                  <h2>26</h2>
                  <small>Demo data</small>
                </div>
              </div>

              <div className="sms-stat-card">
                <div className="sms-stat-icon stat-purple"><BookOpen size={21}/></div>
                <div>
                  <span>SUBJECTS</span>
                  <h2>20</h2>
                  <small>Demo data</small>
                </div>
              </div>

            </section>

            {/* LOWER DASHBOARD PANELS */}
            <section className="dashboard-lower">

              {/* RECENT STUDENTS */}
              <div className="panel recent-panel" id="recent-students">
                <div className="lower-panel-heading">
                  <div>
                    <h2><Users size={17}/> Recent Students Added</h2>
                    <p>Student records retrieved from MongoDB</p>
                  </div>
                  <span className="count-chip">{students.length}</span>
                </div>

                <div className="student-toolbar">
                  <div className="sms-search">
                    <Search size={16}/>
                    <input
                      type="search"
                      placeholder="Search student name or ID..."
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                    />
                  </div>

                  <button
                    className="add-small-button"
                    onClick={openAddModal}
                  >
                    <Plus size={15}/> Add
                  </button>
                </div>

                <div className="recent-table-wrap">
                  <table className="recent-table">
                    <thead>
                      <tr>
                        <th>NAME</th>
                        <th>DEPARTMENT</th>
                        <th>ADDED ON</th>
                        <th>STATUS</th>
                        <th>ACTIONS</th>
                      </tr>
                    </thead>
                    <tbody>
                      {loading ? (
                        <tr><td colSpan="5" className="table-empty">Loading students...</td></tr>
                      ) : students.length === 0 ? (
                        <tr><td colSpan="5" className="table-empty">
                          {search ? 'No matching student found.' : 'No students available.'}
                        </td></tr>
                      ) : students.slice(0, 10).map(student => (
                        <tr key={student._id}>
                          <td>
                            <div className="recent-student-name">
                              <span className="recent-avatar">
                                {(student.fullName || 'S').charAt(0).toUpperCase()}
                              </span>
                              <span>
                                <strong>{student.fullName}</strong>
                                <small>{student.studentId}</small>
                              </span>
                            </div>
                          </td>
                          <td>{student.department}</td>
                          <td>{formatDate(student.createdAt)}</td>
                          <td>
                            <span className={`mini-status ${
                              student.status === 'Active' ? 'mini-active' : 'mini-inactive'
                            }`}>
                              {student.status}
                            </span>
                          </td>
                          <td>
                            <div className="table-actions">
                              <button title="Edit" onClick={() => openEditModal(student)}>
                                <Pencil size={14}/>
                              </button>
                              <button title="Delete" onClick={() => handleDelete(student)}>
                                <Trash2 size={14}/>
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="recent-footer">
                  Showing {Math.min(students.length, 10)} of {allStudents.length} students
                  <button onClick={() => chooseNavigation('Students')}>View all students <ChevronRight size={14}/></button>
                </div>
              </div>

              {/* PUBLISHED RESULTS */}
              <div className="panel results-panel">
                <div className="lower-panel-heading">
                  <div>
                    <h2>Published Results</h2>
                    <p>Latest academic result summaries</p>
                  </div>
                  <span className="result-count">2</span>
                </div>

                {resultSamples.map((result, index) => (
                  <div className="published-result" key={result.name}>
                    <div className="result-check">
                      <CheckCircle2 size={21}/>
                    </div>
                    <div className="result-detail">
                      <strong>{result.name}</strong>
                      <span className="class-chip">
                        <Building2 size={12}/> {result.className}
                      </span>
                      <small><CalendarDays size={13}/> {result.date}</small>
                      <small><UserRound size={13}/> {result.teacher}</small>
                    </div>
                  </div>
                ))}

                <div className="demo-note">
                  <span>Demo content</span>
                  Results management API will be connected in a later module.
                </div>

                <button
                  className="view-results-button"
                  onClick={() => chooseNavigation('Student Records')}
                >
                  View Student Records <ChevronRight size={15}/>
                </button>
              </div>

            </section>

            <footer className="sms-footer">
              <span>Student Management System</span>
              <span>Academic Year 2025–2026</span>
            </footer>

          </div>
          )}
        </main>
      </div>

      {/* ADD / EDIT STUDENT MODAL */}
      {modalOpen && (
        <div className="sms-modal-overlay" onClick={closeModal}>
          <div
            className="sms-modal"
            onClick={event => event.stopPropagation()}
          >
            <div className="modal-top">
              <div>
                <h2>{editingStudent ? 'Edit Student' : 'Add New Student'}</h2>
                <p>Enter the student information below.</p>
              </div>
              <button className="modal-close" onClick={closeModal}>
                <X size={19}/>
              </button>
            </div>

            {error && (
              <div ref={modalErrorRef} className="error-alert modal-error" role="alert">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit}>
              <div className="sms-form-grid">

                <label>
                  Student ID *
                  <input
                    name="studentId"
                    value={formData.studentId}
                    onChange={handleChange}
                    placeholder="Example: MAU1600156"
                    required
                  />
                </label>

                <label>
                  Full Name *
                  <input
                    name="fullName"
                    value={formData.fullName}
                    onChange={handleChange}
                    placeholder="Enter full name"
                    required
                  />
                </label>

                <label>
                  Email address *
                  <input
                    name="email"
                    type="email"
                    value={formData.email}
                    onChange={handleChange}
                    placeholder="student@example.com"
                    required
                  />
                </label>

                <label>
                  Department *
                  <input
                    name="department"
                    value={formData.department}
                    onChange={handleChange}
                    placeholder="Enter department"
                    required
                  />
                </label>

                <label>
                  Academic Year *
                  <input
                    name="year"
                    type="number"
                    min="1"
                    value={formData.year}
                    onChange={handleChange}
                    required
                  />
                </label>

                <label>
                  Phone Number
                  <input
                    name="phone"
                    value={formData.phone}
                    onChange={handleChange}
                    placeholder="09XXXXXXXX"
                  />
                </label>

                <label className="form-full-width">
                  Student Status
                  <select
                    name="status"
                    value={formData.status}
                    onChange={handleChange}
                  >
                    <option value="Active">Active</option>
                    <option value="Inactive">Inactive</option>
                  </select>
                </label>

              </div>

              <div className="modal-bottom">
                <button type="button" className="cancel-button" onClick={closeModal}>
                  Cancel
                </button>
                <button type="submit" className="save-button" disabled={saving}>
                  {saving ? 'Saving...' : editingStudent ? 'Update Student' : 'Save Student'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  )
}

export default App

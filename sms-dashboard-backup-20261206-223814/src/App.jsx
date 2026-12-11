
import { useCallback, useEffect, useState } from 'react'
import axios from 'axios'
import './App.css'

const api = axios.create({
  baseURL: 'http://localhost:5000/api'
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

function LoginPage({ onOpenPreview }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [message, setMessage] = useState('')

  const handleSubmit = (event) => {
    event.preventDefault()
    setMessage(
      'Authentication is not configured. Your credentials were not sent or saved. Use the dashboard preview to continue.'
    )
  }

  return (
    <main className="login-page">
      <div className="login-shell">
        <section className="login-intro">
          <div className="login-brand">
            <span className="login-brand-icon">S</span>
            <span>StudentHub</span>
          </div>
          <div className="login-intro-copy">
            <span className="login-eyebrow">STUDENT MANAGEMENT SYSTEM</span>
            <h1>Welcome back to a clearer view of your school.</h1>
            <p>Keep student records organized and your academic overview close at hand.</p>
          </div>
          <div className="login-feature-list">
            <div><span>✓</span> Student records in one place</div>
            <div><span>✓</span> Enrollment status at a glance</div>
            <div><span>✓</span> Quick access to key information</div>
          </div>
          <div className="login-intro-footer">A simpler way to manage student information.</div>
        </section>

        <section className="login-form-panel">
          <div className="login-form-content">
            <div className="login-lock-icon">↗</div>
            <span className="login-form-eyebrow">ADMIN PORTAL</span>
            <h2>Sign in to your account</h2>
            <p className="login-form-subtitle">Enter your email and password to continue.</p>

            <form className="login-form" onSubmit={handleSubmit}>
              <div className="login-field">
                <label htmlFor="login-email">Email address</label>
                <input
                  autoComplete="username"
                  id="login-email"
                  name="email"
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="you@school.edu"
                  required
                />
              </div>
              <div className="login-field">
                <label htmlFor="login-password">Password</label>
                <div className="login-password-input">
                  <input
                    autoComplete="current-password"
                    id="login-password"
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    placeholder="Enter your password"
                    required
                  />
                  <button
                    type="button"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    onClick={() => setShowPassword(value => !value)}
                  >
                    {showPassword ? 'Hide' : 'Show'}
                  </button>
                </div>
              </div>
              <button className="login-submit" type="submit">Sign in <span>→</span></button>
              {message && <p className="login-message" role="status">{message}</p>}
            </form>

            <div className="login-notice">
              <span>i</span>
              <p>This project does not have a sign-in service yet. Credentials are not verified or stored.</p>
            </div>
            <button className="dashboard-preview-button" type="button" onClick={onOpenPreview}>
              Open dashboard preview
            </button>
          </div>
          <footer className="login-footer">© 2026 StudentHub · Student Management</footer>
        </section>
      </div>
    </main>
  )
}

function App() {
  const [showDashboard, setShowDashboard] = useState(false)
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

  // Load students from MongoDB through the backend API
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
      setError(
        err.response?.data?.message ||
        'Cannot connect to backend. Make sure the server is running on port 5000.'
      )
    } finally {
      setLoading(false)
    }
  }, [])

  // Initial loading and search
  useEffect(() => {
    if (!showDashboard) return undefined

    const timer = window.setTimeout(() => {
      loadStudents(search)
    }, 300)

    return () => window.clearTimeout(timer)
  }, [search, loadStudents, showDashboard])

  // Dashboard statistics
  const totalStudents = allStudents.length

  const activeStudents = allStudents.filter(
    student => student.status === 'Active'
  ).length

  const inactiveStudents = allStudents.filter(
    student => student.status === 'Inactive'
  ).length

  const totalDepartments = new Set(
    allStudents.map(student => student.department).filter(Boolean)
  ).size
  const activePercentage = totalStudents
    ? Math.round((activeStudents / totalStudents) * 100)
    : 0
  const inactivePercentage = totalStudents
    ? Math.round((inactiveStudents / totalStudents) * 100)
    : 0

  // Open Add Student form
  const openAddModal = () => {
    setEditingStudent(null)
    setFormData(initialForm)
    setError('')
    setModalOpen(true)
  }

  // Open Edit Student form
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

  // Handle form fields
  const handleChange = (event) => {
    const { name, value } = event.target

    setFormData(previous => ({
      ...previous,
      [name]: value
    }))
  }

  // Add or Update Student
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
        await api.put(
          `/students/${editingStudent._id}`,
          payload
        )

        setNotice('Student updated successfully!')
      } else {
        await api.post('/students', payload)

        setNotice('Student added successfully!')
      }

      setModalOpen(false)
      setEditingStudent(null)
      setFormData(initialForm)

      await loadStudents(search)
    } catch (err) {
      setError(
        err.response?.data?.message ||
        err.response?.data?.errors?.join(', ') ||
        'Unable to save student. Please try again.'
      )
    } finally {
      setSaving(false)
    }
  }

  // Delete Student
  const handleDelete = async (student) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete ${student.fullName}?`
    )

    if (!confirmed) return

    setError('')
    setNotice('')

    try {
      await api.delete(`/students/${student._id}`)

      setNotice(`${student.fullName} deleted successfully!`)

      await loadStudents(search)
    } catch (err) {
      setError(
        err.response?.data?.message ||
        'Unable to delete student.'
      )
    }
  }

  // Close modal
  const closeModal = () => {
    setModalOpen(false)
    setEditingStudent(null)
    setFormData(initialForm)
    setError('')
  }

  if (!showDashboard) {
    return <LoginPage onOpenPreview={() => setShowDashboard(true)} />
  }

  return (
    <div className="app-layout">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-icon">S</div>
          <div>
            <h2>StudentHub</h2>
            <span>Student Management</span>
          </div>
        </div>

        <div className="sidebar-search">
          <span>⌕</span>
          <input aria-label="Search menu" placeholder="Search menu..." />
        </div>

        <div className="sidebar-label">MAIN MENU</div>
        <nav className="side-nav" aria-label="Main navigation">
          <a href="#dashboard" className="nav-item active">
            <span>▦</span> Dashboard
          </a>
        </nav>

        <div className="sidebar-label">PEOPLE</div>
        <nav className="side-nav" aria-label="People">
          <a href="#students" className="nav-item">
            <span>♙</span> Students
          </a>
          <a href="#statistics" className="nav-item">
            <span>▤</span> Departments
          </a>
        </nav>

        <div className="sidebar-bottom">
          <div className="profile-avatar">AD</div>
          <div className="profile-info">
            <strong>Administrator</strong>
            <span>System Admin</span>
          </div>
          <span className="profile-menu">•••</span>
        </div>
      </aside>

      <main className="main-content">
        <header className="top-header">
          <div className="header-context">
            <span className="header-caption">STUDENT MANAGEMENT SYSTEM</span>
            <span className="header-subtitle">Student records and enrollment</span>
          </div>
          <div className="header-right">
            <button className="notification-button" aria-label="Notifications">♧</button>
            <div className="organization">
              <div className="header-avatar">SH</div>
              <div>
                <strong>StudentHub</strong>
                <span>Administrator</span>
              </div>
              <span className="organization-chevron">⌄</span>
            </div>
          </div>
        </header>

        <section className="dashboard-content" id="dashboard">
          <section className="welcome-section">
            <div>
              <div className="welcome-title">
                <span className="welcome-icon">▦</span>
                <div>
                  <h1>Dashboard</h1>
                  <p>
                    <span>◷</span> {new Intl.DateTimeFormat('en', {
                      weekday: 'long',
                      day: 'numeric',
                      month: 'long',
                      year: 'numeric'
                    }).format(new Date())}
                    <span className="timezone-badge">Academic overview</span>
                  </p>
                </div>
              </div>
            </div>
            <button className="refresh-button" onClick={() => loadStudents(search)}>
              ↻ <span>Refresh</span>
            </button>
          </section>

          {notice && (
            <div className="success-message">
              <span>✓</span> {notice}
              <button onClick={() => setNotice('')}>×</button>
            </div>
          )}

          {error && !modalOpen && (
            <div className="error-message">
              {error}
              <button onClick={() => setError('')}>×</button>
            </div>
          )}

          <section className="quick-access-card" aria-label="Quick access">
            <div className="quick-access-heading">
              <span className="quick-access-icon">ϟ</span>
              <div>
                <h2>Quick Access</h2>
                <p>Jump to the tools you use most</p>
              </div>
            </div>
            <div className="quick-links">
              <a className="quick-link green" href="#students">♙ <span>Students</span></a>
              <button className="quick-link slate" onClick={openAddModal}>＋ <span>Add student</span></button>
              <a className="quick-link blue" href="#statistics">▤ <span>Departments</span></a>
              <a className="quick-link teal" href="#student-status">✓ <span>Student status</span></a>
            </div>
          </section>

          <div className="stats-grid" id="statistics">
            <article className="stat-card">
              <div className="stat-icon blue">♙</div>
              <div className="stat-copy">
                <span className="stat-label">STUDENTS</span>
                <h2>{totalStudents}</h2>
                <p>Total registered</p>
              </div>
            </article>
            <article className="stat-card">
              <div className="stat-icon orange">✓</div>
              <div className="stat-copy">
                <span className="stat-label">ACTIVE</span>
                <h2>{activeStudents}</h2>
                <p>Currently enrolled</p>
              </div>
            </article>
            <article className="stat-card">
              <div className="stat-icon cyan">◷</div>
              <div className="stat-copy">
                <span className="stat-label">INACTIVE</span>
                <h2>{inactiveStudents}</h2>
                <p>Not currently active</p>
              </div>
            </article>
            <article className="stat-card">
              <div className="stat-icon purple">▤</div>
              <div className="stat-copy">
                <span className="stat-label">DEPARTMENTS</span>
                <h2>{totalDepartments}</h2>
                <p>Represented in records</p>
              </div>
            </article>
          </div>

          <div className="dashboard-panels">
            <section className="student-section" id="students">
              <div className="table-heading">
                <div>
                  <h2>Recent Students</h2>
                  <p>Manage and review your student records.</p>
                </div>
                <span className="record-count">{students.length} Records</span>
              </div>

              <div className="table-toolbar">
                <div className="search-box">
                  <span>⌕</span>
                  <input
                    type="search"
                    placeholder="Search by student name or ID..."
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                  />
                </div>
                <button className="primary-button add-student-button" onClick={openAddModal}>
                  <span>＋</span> Add Student
                </button>
              </div>

              <div className="table-responsive">
                <table>
                  <thead>
                    <tr>
                      <th>STUDENT</th>
                      <th>STUDENT ID</th>
                      <th>DEPARTMENT</th>
                      <th>STATUS</th>
                      <th>ACTIONS</th>
                    </tr>
                  </thead>
                  <tbody>
                    {loading ? (
                      <tr><td colSpan="5" className="empty-state">Loading students...</td></tr>
                    ) : students.length === 0 ? (
                      <tr>
                        <td colSpan="5" className="empty-state">
                          {search ? 'No matching students found.' : 'No students registered yet.'}
                        </td>
                      </tr>
                    ) : (
                      students.map(student => (
                        <tr key={student._id}>
                          <td>
                            <div className="student-name">
                              <div className="student-avatar">
                                {(student.fullName || 'S').charAt(0).toUpperCase()}
                              </div>
                              <div>
                                <strong>{student.fullName}</strong>
                                <span>{student.email || 'No email'}</span>
                              </div>
                            </div>
                          </td>
                          <td><span className="student-id">{student.studentId}</span></td>
                          <td>{student.department}</td>
                          <td>
                            <span className={`status-badge ${
                              student.status === 'Active' ? 'active-status' : 'inactive-status'
                            }`}>
                              {student.status}
                            </span>
                          </td>
                          <td>
                            <div className="action-buttons">
                              <button
                                className="edit-button"
                                title="Edit Student"
                                aria-label={`Edit ${student.fullName}`}
                                onClick={() => openEditModal(student)}
                              >✎</button>
                              <button
                                className="delete-button"
                                title="Delete Student"
                                aria-label={`Delete ${student.fullName}`}
                                onClick={() => handleDelete(student)}
                              >⌫</button>
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
              <div className="table-footer">Showing {students.length} of {totalStudents} students</div>
            </section>

            <aside className="status-panel" id="student-status">
              <div className="panel-heading">
                <div>
                  <h2>Student Status</h2>
                  <p>Enrollment at a glance</p>
                </div>
                <span className="panel-heading-icon">◉</span>
              </div>
              <div className="status-total">
                <span>Total students</span>
                <strong>{totalStudents}</strong>
              </div>
              <div className="status-track" aria-label={`${activePercentage}% active students`}>
                <span style={{ width: `${activePercentage}%` }} />
              </div>
              <div className="status-breakdown">
                <div className="status-row">
                  <span><i className="legend-dot active-dot" />Active students</span>
                  <strong>{activeStudents}<small>{activePercentage}%</small></strong>
                </div>
                <div className="status-row">
                  <span><i className="legend-dot inactive-dot" />Inactive students</span>
                  <strong>{inactiveStudents}<small>{inactivePercentage}%</small></strong>
                </div>
              </div>
              <button className="panel-link" onClick={() => {
                setSearch('')
                document.getElementById('students')?.scrollIntoView({ behavior: 'smooth' })
              }}>
                View student records <span>→</span>
              </button>
            </aside>
          </div>

          <footer className="page-footer">
            StudentHub Student Management System <span>© 2026</span>
          </footer>

        </section>
      </main>

      {modalOpen && (
        <div className="modal-overlay" onClick={closeModal}>
          <div
            className="student-modal"
            onClick={(event) => event.stopPropagation()}
          >

            <div className="modal-heading">
              <div>
                <h2>
                  {editingStudent ? 'Edit Student' : 'Add New Student'}
                </h2>
                <p>
                  {editingStudent
                    ? 'Update student information.'
                    : 'Enter the student information below.'}
                </p>
              </div>

              <button
                className="close-button"
                onClick={closeModal}
                type="button"
              >
                ×
              </button>
            </div>

            {error && (
              <div className="error-message">{error}</div>
            )}

            <form onSubmit={handleSubmit}>

              <div className="form-grid">

                <div className="form-group">
                  <label htmlFor="studentId">Student ID *</label>
                  <input
                    id="studentId"
                    name="studentId"
                    value={formData.studentId}
                    onChange={handleChange}
                    placeholder="Example: MAU160001"
                    required
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="fullName">Full Name *</label>
                  <input
                    id="fullName"
                    name="fullName"
                    value={formData.fullName}
                    onChange={handleChange}
                    placeholder="Enter full name"
                    required
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="email">Email</label>
                  <input
                    id="email"
                    name="email"
                    type="email"
                    value={formData.email}
                    onChange={handleChange}
                    placeholder="student@example.com"
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="department">Department *</label>
                  <input
                    id="department"
                    name="department"
                    value={formData.department}
                    onChange={handleChange}
                    placeholder="Enter department"
                    required
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="year">Academic Year *</label>
                  <input
                    id="year"
                    name="year"
                    type="number"
                    min="1"
                    value={formData.year}
                    onChange={handleChange}
                    required
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="phone">Phone Number</label>
                  <input
                    id="phone"
                    name="phone"
                    value={formData.phone}
                    onChange={handleChange}
                    placeholder="09XXXXXXXX"
                  />
                </div>

                <div className="form-group full-width">
                  <label htmlFor="status">Student Status</label>
                  <select
                    id="status"
                    name="status"
                    value={formData.status}
                    onChange={handleChange}
                  >
                    <option value="Active">Active</option>
                    <option value="Inactive">Inactive</option>
                  </select>
                </div>

              </div>

              <div className="modal-actions">
                <button
                  type="button"
                  className="secondary-button"
                  onClick={closeModal}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="primary-button"
                  disabled={saving}
                >
                  {saving
                    ? 'Saving...'
                    : editingStudent
                      ? 'Update Student'
                      : 'Save Student'}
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

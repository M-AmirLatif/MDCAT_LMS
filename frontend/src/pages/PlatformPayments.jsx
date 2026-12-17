import { useEffect, useMemo, useState } from 'react'
import toast from 'react-hot-toast'
import { useAuth } from '../context/AuthContext'
import API, { getUserFriendlyErrorMessage } from '../services/api'
import './PlatformPages.css'

const fallbackSubjects = ['Biology', 'Chemistry', 'Physics', 'English']
const fallbackMethods = [
  { id: 'JazzCash', name: 'JazzCash', number: '03006575463', accountName: 'Muhammad Shafiq' },
  { id: 'Easypaisa', name: 'Easypaisa', number: '03350631487', accountName: 'Muhammad Amir' },
]
const SUBJECT_FEE = 250

function formatDate(value) {
  if (!value) return 'Not set'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return 'Not set'
  return date.toLocaleDateString()
}

function StatusBadge({ status }) {
  const normalized = String(status || 'pending').toLowerCase()
  const className =
    normalized === 'approved'
      ? 'ace-badge ace-badge--emerald'
      : normalized === 'rejected'
        ? 'ace-badge ace-badge--coral'
        : 'ace-badge ace-badge--gold'

  return <span className={className}>{normalized}</span>
}

function PaymentMethod({ method }) {
  const isJazzCash = method === 'JazzCash'
  return (
    <span className={`ace-badge ${isJazzCash ? 'ace-badge--blue' : 'ace-badge--emerald'}`}>
      {method}
    </span>
  )
}

function StudentPayments() {
  const [subjects, setSubjects] = useState(fallbackSubjects)
  const [methods, setMethods] = useState(fallbackMethods)
  const [subjectFee] = useState(SUBJECT_FEE)
  const [selectedSubjects, setSelectedSubjects] = useState([])
  const [paymentMethod, setPaymentMethod] = useState('JazzCash')
  const [transactionId, setTransactionId] = useState('')
  const [screenshot, setScreenshot] = useState(null)
  const [requests, setRequests] = useState([])
  const [subscriptions, setSubscriptions] = useState([])
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)

  const totalAmount = selectedSubjects.length * subjectFee
  const canSubmit = selectedSubjects.length > 0 && transactionId.trim() && screenshot && !submitting
  const activeSubjects = subscriptions
    .filter((subscription) => subscription.active)
    .map((subscription) => subscription.subjectId)

  const load = async () => {
    setLoading(true)
    try {
      const [methodsRes, requestsRes, subscriptionsRes] = await Promise.all([
        API.get('/payments/methods'),
        API.get('/payments/my-requests', { skipQueryCache: true }),
        API.get('/subscriptions/my-subscriptions', { skipQueryCache: true }),
      ])
      setSubjects(methodsRes.data.subjects || fallbackSubjects)
      setMethods(methodsRes.data.methods || fallbackMethods)
      setRequests(requestsRes.data.requests || [])
      setSubscriptions(subscriptionsRes.data.subscriptions || [])
      setPaymentMethod((current) => current || methodsRes.data.methods?.[0]?.id || 'JazzCash')
    } catch (error) {
      toast.error(getUserFriendlyErrorMessage(error, 'We could not load payment details right now.'))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [])

  const toggleSubject = (subject) => {
    setSelectedSubjects((current) =>
      current.includes(subject)
        ? current.filter((item) => item !== subject)
        : [...current, subject],
    )
  }

  const submit = async (event) => {
    event.preventDefault()
    if (!selectedSubjects.length) {
      toast.error('Please select at least one subject.')
      return
    }
    if (!transactionId.trim()) {
      toast.error('Enter transaction ID/reference number.')
      return
    }
    if (!screenshot) {
      toast.error('Upload payment screenshot.')
      return
    }

    const formData = new FormData()
    selectedSubjects.forEach((subject) => formData.append('selectedSubjects', subject))
    formData.append('paymentMethod', paymentMethod)
    formData.append('transactionId', transactionId.trim())
    formData.append('screenshot', screenshot)

    setSubmitting(true)
    try {
      await API.post('/payments/submit', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      toast.success('Payment request submitted for admin review.')
      setSelectedSubjects([])
      setTransactionId('')
      setScreenshot(null)
      event.target.reset()
      load()
    } catch (error) {
      toast.error(getUserFriendlyErrorMessage(error, 'We could not submit your payment request.'))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="ace-page">
      <section className="ace-card ace-page-hero">
        <div className="ace-page-hero-copy">
          <div className="ace-kicker">Subject Subscription</div>
          <h1 className="ace-page-title">Rs {subjectFee} per subject per month</h1>
          <p className="ace-page-sub">Select the subjects you paid for, upload proof, and wait for admin approval.</p>
        </div>
        <span className="ace-badge ace-badge--emerald">{activeSubjects.length} active</span>
      </section>

      <section className="ace-card ace-panel">
        <div className="ace-panel-head">
          <h2 className="ace-panel-title">Subscription Status</h2>
        </div>
        <div className="ace-stat-grid">
          {subjects.map((subject) => {
            const isActive = activeSubjects.includes(subject)
            const isPicked = selectedSubjects.includes(subject)
            return (
              <button
                type="button"
                onClick={() => !isActive && toggleSubject(subject)}
                className={`ace-card ace-stat-card ${isActive ? 'ace-stat-card--emerald' : ''}`}
                key={subject}
                style={{
                  textAlign: 'left',
                  cursor: isActive ? 'default' : 'pointer',
                  outline: isPicked && !isActive ? '2px solid #004B3A' : 'none',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', width: '100%' }}>
                  <span>{subject}</span>
                  <span className={`ace-badge ${isActive ? 'ace-badge--emerald' : isPicked ? 'ace-badge--gold' : 'ace-badge--neutral'}`}>
                    {isActive ? 'Active' : isPicked ? 'Selected' : 'Rs ' + subjectFee}
                  </span>
                </div>
                <strong>{isActive ? 'Unlocked' : isPicked ? 'Added to Cart' : 'Not active'}</strong>
                <small>{isActive ? 'Full access unlocked' : isPicked ? 'Click to remove' : 'Click to select below'}</small>
              </button>
            )
          })}
        </div>
      </section>

      <div className="ace-grid-2">
        <section className="ace-card ace-panel">
          <div className="ace-panel-head">
            <div>
              <div className="ace-kicker">Manual Payment</div>
              <h2 className="ace-panel-title">Submit payment request</h2>
            </div>
            <span className="ace-badge ace-badge--gold">Rs {subjectFee} / subject</span>
          </div>

          <form className="ace-form" onSubmit={submit}>
            <div className="ace-field">
              <label id="payment-account-details">Account details (send payment to one of these accounts)</label>
              <div className="ace-form-grid">
                {methods.map((method) => (
                  <div className="ace-method-card" key={method.id}>
                    <span className="ace-kicker">{method.name}</span>
                    <strong>{method.number}</strong>
                    <span>{method.accountName}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="ace-field">
              <label id="payment-subjects">Subjects</label>
              <div className="ace-tabs" aria-labelledby="payment-subjects">
                {subjects.map((subject) => (
                  <button
                    className={`ace-tab ${selectedSubjects.includes(subject) ? 'is-active' : ''}`}
                    key={subject}
                    type="button"
                    onClick={() => toggleSubject(subject)}
                  >
                    {subject}
                  </button>
                ))}
              </div>
            </div>

            <div className="ace-form-grid">
              <div className="ace-field">
                <label htmlFor="payment-method">Payment Method</label>
                <select className="ace-input" id="payment-method" value={paymentMethod} onChange={(event) => setPaymentMethod(event.target.value)}>
                  {methods.map((method) => <option key={method.id} value={method.id}>{method.name}</option>)}
                </select>
              </div>
              <div className="ace-field">
                <label htmlFor="transaction-id">Transaction ID / Reference</label>
                <input className="ace-input" id="transaction-id" value={transactionId} onChange={(event) => setTransactionId(event.target.value)} placeholder="Enter reference number" />
              </div>
            </div>

            <div className="ace-field">
              <label htmlFor="payment-screenshot">Payment Screenshot</label>
              <input className="ace-input" id="payment-screenshot" type="file" accept="image/*" onChange={(event) => setScreenshot(event.target.files?.[0] || null)} />
            </div>

            <div className="ace-amount-box">
              <div>
                <div className="ace-kicker">Total Amount</div>
                <small>{selectedSubjects.length} subject{selectedSubjects.length === 1 ? '' : 's'} x Rs {subjectFee}</small>
              </div>
              <strong>Rs {totalAmount}</strong>
            </div>

            <button className="ace-btn ace-btn--emerald" type="submit" disabled={!canSubmit}>
              {submitting ? 'Submitting...' : 'Submit payment request'}
            </button>
          </form>
        </section>

        <section className="ace-card ace-panel">
          <div className="ace-panel-head">
            <div>
              <div className="ace-kicker">History</div>
              <h2 className="ace-panel-title">My payment requests</h2>
            </div>
          </div>
          <div className="ace-table-wrap">
            <table className="ace-table">
              <thead><tr><th>Date</th><th>Subjects</th><th>Amount</th><th>Method</th><th>Status</th></tr></thead>
              <tbody>
                {loading ? (
                  <tr><td colSpan="5">Loading...</td></tr>
                ) : requests.length ? requests.map((request) => (
                  <tr key={request._id}>
                    <td>{formatDate(request.createdAt)}</td>
                    <td>{request.selectedSubjects?.join(', ')}</td>
                    <td>Rs {request.amount}</td>
                    <td><PaymentMethod method={request.paymentMethod} /></td>
                    <td><StatusBadge status={request.status} /></td>
                  </tr>
                )) : (
                  <tr><td colSpan="5"><div className="ace-empty"><h3>No requests yet</h3><p>Your submitted payment requests will appear here.</p></div></td></tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  )
}

function AdminPayments() {
  const [requests, setRequests] = useState([])
  const [statusFilter, setStatusFilter] = useState('all')
  const [loading, setLoading] = useState(true)
  const [savingId, setSavingId] = useState('')

  const totals = useMemo(() => {
    return requests.reduce(
      (acc, request) => {
        acc.total += 1
        acc[request.status] = (acc[request.status] || 0) + 1
        if (request.status === 'approved') acc.revenue += Number(request.amount) || 0
        return acc
      },
      { total: 0, pending: 0, approved: 0, rejected: 0, revenue: 0 },
    )
  }, [requests])

  const load = async () => {
    setLoading(true)
    try {
      const endpoint = statusFilter === 'pending' ? '/admin/payments/pending' : '/admin/payments/all'
      const res = await API.get(endpoint, {
        params: statusFilter !== 'all' && statusFilter !== 'pending' ? { status: statusFilter } : {},
        skipQueryCache: true,
      })
      setRequests(res.data.requests || [])
    } catch (error) {
      toast.error(getUserFriendlyErrorMessage(error, 'We could not load payment requests.'))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [statusFilter])

  const approve = async (request) => {
    setSavingId(request._id)
    try {
      await API.patch(`/admin/payments/${request._id}/approve`)
      toast.success('Payment approved.')
      load()
    } catch (error) {
      toast.error(getUserFriendlyErrorMessage(error, 'Could not approve payment.'))
    } finally {
      setSavingId('')
    }
  }

  const reject = async (request) => {
    const adminNote = window.prompt('Optional rejection note:', request.adminNote || '')
    if (adminNote === null) return
    setSavingId(request._id)
    try {
      await API.patch(`/admin/payments/${request._id}/reject`, { adminNote })
      toast.success('Payment rejected.')
      load()
    } catch (error) {
      toast.error(getUserFriendlyErrorMessage(error, 'Could not reject payment.'))
    } finally {
      setSavingId('')
    }
  }

  return (
    <div className="ace-page">
      <section className="ace-card ace-page-hero">
        <div className="ace-page-hero-copy">
          <div className="ace-kicker">Admin Review</div>
          <h1 className="ace-page-title">Payments &amp; Subscriptions</h1>
          <p className="ace-page-sub">Verify student payment proofs, approve subject access, and track manual revenue.</p>
        </div>
      </section>

      <div className="ace-stat-grid">
        <div className="ace-card ace-stat-card ace-stat-card--blue"><span>Total Requests</span><strong>{loading ? '...' : totals.total}</strong><small>Manual submissions</small></div>
        <div className="ace-card ace-stat-card ace-stat-card--gold"><span>Pending</span><strong>{loading ? '...' : totals.pending}</strong><small>Need verification</small></div>
        <div className="ace-card ace-stat-card ace-stat-card--emerald"><span>Approved</span><strong>{loading ? '...' : totals.approved}</strong><small>Subscriptions activated</small></div>
        <div className="ace-card ace-stat-card ace-stat-card--emerald"><span>Approved Revenue</span><strong>{loading ? '...' : `Rs ${totals.revenue}`}</strong><small>Manual verified amount</small></div>
      </div>

      <section className="ace-card ace-panel">
        <div className="ace-panel-head">
          <div>
            <div className="ace-kicker">Queue</div>
            <h2 className="ace-panel-title">Payment requests</h2>
          </div>
          <div className="ace-tabs">
            {['all', 'pending', 'approved', 'rejected'].map((status) => (
              <button key={status} className={`ace-tab ${statusFilter === status ? 'is-active' : ''}`} type="button" onClick={() => setStatusFilter(status)}>
                {status}
              </button>
            ))}
          </div>
        </div>
        <div className="ace-table-wrap">
          <table className="ace-table">
            <thead><tr><th>Student</th><th>Subjects</th><th>Amount</th><th>Method</th><th>Txn ID</th><th>Screenshot</th><th>Status</th><th>Action</th></tr></thead>
            <tbody>
              {loading ? (
                <tr><td colSpan="8">Loading...</td></tr>
              ) : requests.length ? requests.map((request) => {
                const student = request.studentId || {}
                return (
                  <tr key={request._id}>
                    <td>{[student.firstName, student.lastName].filter(Boolean).join(' ') || 'Student'}<br /><small style={{ color: 'var(--ace-text-muted)' }}>{student.email}</small></td>
                    <td>{request.selectedSubjects?.join(', ')}</td>
                    <td>Rs {request.amount}</td>
                    <td><PaymentMethod method={request.paymentMethod} /></td>
                    <td>{request.transactionId}</td>
                    <td><a className="ace-btn ace-btn--glass ace-btn--sm" href={request.screenshotUrl} target="_blank" rel="noreferrer">Open</a></td>
                    <td><StatusBadge status={request.status} /></td>
                    <td>
                      {request.status === 'pending' ? (
                        <div className="ace-actions">
                          <button className="ace-btn ace-btn--emerald ace-btn--sm" type="button" disabled={savingId === request._id} onClick={() => approve(request)}>Approve</button>
                          <button className="ace-btn ace-btn--ghost ace-btn--sm" type="button" disabled={savingId === request._id} onClick={() => reject(request)}>Reject</button>
                        </div>
                      ) : (
                        <small style={{ color: 'var(--ace-text-muted)' }}>{request.adminNote || formatDate(request.approvedAt || request.rejectedAt)}</small>
                      )}
                    </td>
                  </tr>
                )
              }) : (
                <tr><td colSpan="8"><div className="ace-empty"><h3>No payment requests</h3><p>Student payment requests will appear here.</p></div></td></tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  )
}

export default function PlatformPayments() {
  const { user } = useAuth()
  if (user?.role === 'admin') return <AdminPayments />
  return <StudentPayments />
}

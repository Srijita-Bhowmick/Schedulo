import React, { useEffect, useState } from 'react'
import { AlertTriangle, RefreshCw, Settings2 } from 'lucide-react'
import {
  ScheduleBlock,
  TeacherDashboardData,
  commitReschedule,
  getStoredUser,
  getTeacherDashboard,
  updateTeacherAvailability,
  validateReschedule,
} from '../services/api'
import { Badge, Button, Surface } from '../components/ui'
import { WeeklyBoxMatrix } from '../components/WeeklyBoxMatrix'
import { ClassDetailModal } from '../components/modals/ClassDetailModal'
import { RescheduleModal } from '../components/modals/RescheduleModal'
import { DashboardHeader, DashboardShell, LoadingDashboard } from '../components/DashboardShell'

export function TeacherDashboard() {
  const [data, setData] = useState<TeacherDashboardData | null>(null)
  const [loadingData, setLoadingData] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [unavailable, setUnavailable] = useState<string[]>([])
  const [modalOpen, setModalOpen] = useState(false)
  const [selectedBlock, setSelectedBlock] = useState<ScheduleBlock | null>(null)
  const [targetRoom, setTargetRoom] = useState('Room 201')
  const [targetBatch, setTargetBatch] = useState('CSE-5A')
  const [isThisWeekOnly, setIsThisWeekOnly] = useState(true)
  const [validation, setValidation] = useState('')
  const [validationValid, setValidationValid] = useState<boolean | null>(null)
  const [loading, setLoading] = useState(false)
  const [toast, setToast] = useState('')

  const loadData = (silent = false) => {
    if (!silent) setLoadingData(true)
    setError(null)
    getTeacherDashboard()
      .then((result) => {
        setData(result)
        setUnavailable(result.unavailable)
        if (!silent) {
          if (result.rooms.length > 0 && !result.rooms.includes(targetRoom)) {
            setTargetRoom(result.rooms[0])
          }
          if (result.batches.length > 0 && !result.batches.includes(targetBatch)) {
            setTargetBatch(result.batches[0])
          }
        }
        setLoadingData(false)
      })
      .catch((err: unknown) => {
        setError(err instanceof Error ? err.message : 'Unable to connect to Schedulo backend server.')
        setLoadingData(false)
      })
  }

  useEffect(() => {
    loadData()
  }, [])

  if (error) {
    return (
      <div
        className="error-fallback-container"
        style={{
          minHeight: '60vh',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 16,
          color: 'var(--pearl)',
          textAlign: 'center',
          padding: 24,
        }}
      >
        <AlertTriangle size={36} color="var(--ember)" />
        <h3 style={{ fontSize: 18, margin: 0, fontFamily: 'Space Grotesk, sans-serif' }}>Connection Interrupted</h3>
        <p style={{ maxWidth: 440, fontSize: 13, color: '#C7E3F7', margin: 0 }}>{error}</p>
        <Button tone="mist" size="md" onClick={() => loadData(false)}>
          Retry Connection
        </Button>
      </div>
    )
  }

  if (loadingData || !data) return <LoadingDashboard />

  const closeModal = () => {
    // [M-20] Cleanly reset validation state when modal closes
    setModalOpen(false)
    setValidation('')
    setValidationValid(null)
    setSelectedBlock(null)
  }

  const toggleSlot = async (day: string, time: string) => {
    const key = `${day}-${time}`
    const prev = unavailable
    const next = unavailable.includes(key) ? unavailable.filter((item) => item !== key) : [...unavailable, key]
    setUnavailable(next)

    try {
      const ok = await updateTeacherAvailability(getStoredUser()?.teacherId || 't-1', next)
      if (!ok) {
        setUnavailable(prev)
        setToast('Failed to save availability update.')
      } else {
        setToast(next.includes(key) ? `Blocked ${day} ${time} for solver.` : `Unblocked ${day} ${time}.`)
      }
    } catch (err) {
      setUnavailable(prev)
      setToast(err instanceof Error ? err.message : 'Failed to update teacher availability.')
    }
    setTimeout(() => setToast(''), 3000)
  }

  const handleRescheduleBlock = (block: ScheduleBlock) => {
    setSelectedBlock(block)
    setTargetRoom(block.room)
    setTargetBatch(block.batch)
    setValidation('')
    setValidationValid(null)
    setModalOpen(true)
  }

  const openChangeRequest = () => {
    setSelectedBlock(null)
    setValidation('')
    setValidationValid(null)
    setModalOpen(true)
  }

  const validate = async () => {
    setLoading(true)
    try {
      const result = await validateReschedule(
        targetRoom,
        targetBatch,
        isThisWeekOnly,
        selectedBlock?.day
      )
      setValidation(result.message)
      setValidationValid(result.valid)
    } catch (err: unknown) {
      setValidation(err instanceof Error ? err.message : 'Constraint check failed.')
      setValidationValid(false)
    } finally {
      setLoading(false)
    }
  }

  const confirmReschedule = async () => {
    setLoading(true)
    try {
      const res = await commitReschedule({
        targetRoom,
        targetBatch,
        isThisWeekOnly,
        day: selectedBlock?.day || 'Wednesday',
        entryId: selectedBlock?.id,
      })
      closeModal()
      setToast(
        res.message ||
          `Class reschedule recorded (${isThisWeekOnly ? 'This Week Only' : 'Permanent'}). Alert dispatched.`
      )
      const refreshed = await getTeacherDashboard()
      setData(refreshed)
      setUnavailable(refreshed.unavailable)
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Reschedule failed.'
      setToast(message)
    } finally {
      setLoading(false)
      setTimeout(() => setToast(''), 4000)
    }
  }

  return (
    <DashboardShell role="teacher" collegeName={data.collegeName}>
      <main className="dashboard-main">
        <DashboardHeader
          eyebrow={`FACULTY / ${data.faculty.toUpperCase()} · ${data.departments.join(' & ')}`}
          title="Teaching Availability Matrix"
          body="Cross-department teaching schedule · Click empty boxes to toggle Blocked/Unavailable, or click assigned classes to reschedule"
          actions={
            <Button tone="ember" size="sm" icon={RefreshCw} onClick={openChangeRequest}>
              Reschedule Class
            </Button>
          }
        />

        <div className="teacher-grid">
          <div className="dashboard-stack">
            <div className="instruction-strip">
              <strong>Interactive Availability Matrix</strong> · Click any open free box to toggle{' '}
              <strong>Blocked / Unavailable</strong> for future solver runs. Click any assigned class box to inspect
              details or trigger a temporary <strong>This Week Only</strong> reschedule.
            </div>

            <Surface>
              <div className="card-heading">
                <div>
                  <h3>Unified Teaching Matrix · {data.faculty}</h3>
                  <p>
                    Classes across departments ({data.departments.join(', ')}) · 13:00–14:00 Lunch Recess locked
                  </p>
                </div>
                <Badge tone="mist">INTERACTIVE</Badge>
              </div>
              <div style={{ padding: '16px 20px' }}>
                <WeeklyBoxMatrix
                  blocks={data.blocks}
                  mode="teacher"
                  unavailableSlots={unavailable}
                  onToggleSlot={toggleSlot}
                  onSelectBlock={(b) => setSelectedBlock(b)}
                  secondaryLabel="batch"
                />
              </div>
            </Surface>
          </div>

          <div className="dashboard-stack">
            <Surface className="surface--dark solver-card">
              <h3>Availability Register</h3>
              <p>These blocked exclusions are applied deterministically before the next solver run.</p>
              <div className="solver-stats">
                <div className="solver-stat">
                  <strong>{unavailable.length.toString().padStart(2, '0')}</strong>
                  <span>BLOCKED SLOTS</span>
                </div>
                <div className="solver-stat">
                  <strong>{data.blocks.length.toString().padStart(2, '0')}</strong>
                  <span>ASSIGNED CLASSES</span>
                </div>
                <div className="solver-stat">
                  <strong>{data.batches.length.toString().padStart(2, '0')}</strong>
                  <span>BATCHES</span>
                </div>
              </div>
              <div className="mono" style={{ color: '#90C2E7', fontSize: 9, lineHeight: 1.8 }}>
                SYNC / LIVE REST API
                <br />
                FACULTY / {data.faculty.toUpperCase()}
              </div>
            </Surface>

            <Surface className="publish-card">
              <h3>Operational Note</h3>
              <p>
                Room and batch conflicts are checked in real-time. No change is published without pure constraint
                validation.
              </p>
              <Button tone="light" icon={Settings2} onClick={openChangeRequest}>
                Open Change Request
              </Button>
            </Surface>
          </div>
        </div>

        {selectedBlock && !modalOpen && (
          <ClassDetailModal
            block={selectedBlock}
            mode="teacher"
            onClose={() => setSelectedBlock(null)}
            onReschedule={handleRescheduleBlock}
          />
        )}

        {modalOpen && (
          <RescheduleModal
            selectedBlock={selectedBlock}
            room={targetRoom}
            batch={targetBatch}
            rooms={data.rooms}
            batches={data.batches}
            isThisWeekOnly={isThisWeekOnly}
            setIsThisWeekOnly={setIsThisWeekOnly}
            setRoom={setTargetRoom}
            setBatch={setTargetBatch}
            validation={validation}
            validationValid={validationValid}
            loading={loading}
            onValidate={validate}
            onConfirm={confirmReschedule}
            onClose={closeModal}
          />
        )}

        {toast && <div className="toast">{toast}</div>}
      </main>
    </DashboardShell>
  )
}

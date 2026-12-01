import type {
  CollegeConfig,
  DepartmentData,
  HodDashboardData,
  LiveAlert,
  Role,
  ScheduleBlock,
  SolverResult,
  StudentDashboardData,
  TeacherDashboardData,
} from './api'
import { computeLiveScheduleStatus } from './api'

interface SandboxRoom {
  id: string
  roomNumber: string
  capacity: number
  building: string
  isShared: boolean
}

interface SandboxFaculty {
  id: string
  name: string
  shortCode: string
  email: string
  department: string
  departmentIds: string[]
  isShared: boolean
  unavailable: string[]
}

interface SandboxBatch {
  id: string
  name: string
  semester: number
  section: string
  studentCount: number
  departmentId: string
  department: string
}

interface SandboxSubject {
  id: string
  code: string
  name: string
  hours: number
  teacherId: string
  teacher: string
  isDoubleBlock: boolean
  departmentId: string
}

interface SandboxState {
  collegeName: string
  workingDays: string[]
  startTime: string
  periodDurationMinutes: number
  departments: DepartmentData[]
  rooms: SandboxRoom[]
  faculty: SandboxFaculty[]
  batches: SandboxBatch[]
  subjects: SandboxSubject[]
  blocks: ScheduleBlock[]
  alerts: LiveAlert[]
  lastRun: { time: string; duration: string; backtracks: number } | null
}

const STORAGE_KEY = 'schedulo_static_sandbox_v1'
export const DEMO_TOKEN_PREFIX = 'schedulo-demo-token-'

const DAY_ABBRS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'] as const
const PERIOD_SLOTS = [
  { index: 0, start: '09:00', end: '10:00' },
  { index: 1, start: '10:00', end: '11:00' },
  { index: 2, start: '11:00', end: '12:00' },
  { index: 3, start: '12:00', end: '13:00' },
  // 13:00–14:00 is locked Campus Lunch Recess
  { index: 4, start: '14:00', end: '15:00' },
  { index: 5, start: '15:00', end: '16:00' },
]

function createInitialState(): SandboxState {
  return {
    collegeName: 'Apex Institute of Technology & Science',
    workingDays: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
    startTime: '09:00',
    periodDurationMinutes: 60,
    departments: [
      {
        id: 'dept-cse',
        name: 'Computer Science & Engineering',
        code: 'CSE',
        facultyJoinCode: 'CSE-FAC-482',
        batches: [
          { id: 'batch-1', name: 'CSE-5A', semester: 5, section: 'A', studentCount: 60 },
          { id: 'batch-2', name: 'CSE-5B', semester: 5, section: 'B', studentCount: 58 },
        ],
      },
      {
        id: 'dept-ece',
        name: 'Electronics & Communication Engineering',
        code: 'ECE',
        facultyJoinCode: 'ECE-FAC-719',
        batches: [
          { id: 'batch-3', name: 'ECE-5A', semester: 5, section: 'A', studentCount: 55 },
        ],
      },
    ],
    rooms: [
      { id: 'r-101', roomNumber: 'Room 101', capacity: 65, building: 'Academic Block 1', isShared: false },
      { id: 'r-102', roomNumber: 'Room 102', capacity: 60, building: 'Academic Block 1', isShared: false },
      { id: 'r-201', roomNumber: 'Room 201', capacity: 120, building: 'Central Lecture Hall', isShared: true },
      { id: 'r-302', roomNumber: 'Room 302', capacity: 70, building: 'Academic Block 2', isShared: false },
    ],
    faculty: [
      {
        id: 't-1',
        name: 'Dr. Debabrata Roy',
        shortCode: 'DR',
        email: 'dr.roy@schedulo.edu',
        department: 'Computer Science & Engineering',
        departmentIds: ['dept-cse', 'dept-ece'],
        isShared: true,
        unavailable: ['Fri-15:00'],
      },
      {
        id: 't-2',
        name: 'Prof. Ananya Sen',
        shortCode: 'AS',
        email: 'ananya.sen@schedulo.edu',
        department: 'Computer Science & Engineering',
        departmentIds: ['dept-cse'],
        isShared: false,
        unavailable: ['Mon-15:00'],
      },
      {
        id: 't-3',
        name: 'Dr. Subhashish Mukherjee',
        shortCode: 'SM',
        email: 'subhashish@schedulo.edu',
        department: 'Computer Science & Engineering',
        departmentIds: ['dept-cse'],
        isShared: false,
        unavailable: [],
      },
      {
        id: 't-4',
        name: 'Dr. Priya Banerjee',
        shortCode: 'PB',
        email: 'priya.b@schedulo.edu',
        department: 'Computer Science & Engineering',
        departmentIds: ['dept-cse'],
        isShared: false,
        unavailable: [],
      },
    ],
    batches: [
      {
        id: 'batch-1',
        name: 'CSE-5A',
        semester: 5,
        section: 'A',
        studentCount: 60,
        departmentId: 'dept-cse',
        department: 'Computer Science & Engineering',
      },
      {
        id: 'batch-2',
        name: 'CSE-5B',
        semester: 5,
        section: 'B',
        studentCount: 58,
        departmentId: 'dept-cse',
        department: 'Computer Science & Engineering',
      },
    ],
    subjects: [
      {
        id: 'sub-cs501',
        code: 'CS501',
        name: 'Operating Systems',
        hours: 3,
        teacherId: 't-1',
        teacher: 'Dr. Debabrata Roy',
        isDoubleBlock: false,
        departmentId: 'dept-cse',
      },
      {
        id: 'sub-cs502',
        code: 'CS502',
        name: 'Database Management Systems',
        hours: 3,
        teacherId: 't-2',
        teacher: 'Prof. Ananya Sen',
        isDoubleBlock: false,
        departmentId: 'dept-cse',
      },
      {
        id: 'sub-cs503',
        code: 'CS503',
        name: 'Computer Networks',
        hours: 3,
        teacherId: 't-3',
        teacher: 'Dr. Subhashish Mukherjee',
        isDoubleBlock: true,
        departmentId: 'dept-cse',
      },
      {
        id: 'sub-cs504',
        code: 'CS504',
        name: 'Software Engineering',
        hours: 3,
        teacherId: 't-4',
        teacher: 'Dr. Priya Banerjee',
        isDoubleBlock: false,
        departmentId: 'dept-cse',
      },
    ],
    blocks: [
      {
        id: 'blk-1',
        code: 'CS501',
        subject: 'Operating Systems',
        faculty: 'Dr. Debabrata Roy',
        room: 'Room 101',
        batch: 'CSE-5A',
        department: 'CSE',
        day: 'Mon',
        start: '09:00',
        end: '10:00',
        status: 'upcoming',
      },
      {
        id: 'blk-2',
        code: 'CS502',
        subject: 'Database Management Systems',
        faculty: 'Prof. Ananya Sen',
        room: 'Room 102',
        batch: 'CSE-5A',
        department: 'CSE',
        day: 'Tue',
        start: '10:00',
        end: '11:00',
        status: 'upcoming',
      },
      {
        id: 'blk-3',
        code: 'CS503',
        subject: 'Computer Networks',
        faculty: 'Dr. Subhashish Mukherjee',
        room: 'Room 201',
        batch: 'CSE-5A',
        department: 'CSE',
        day: 'Wed',
        start: '11:00',
        end: '12:00',
        status: 'live',
      },
      {
        id: 'blk-4',
        code: 'CS504',
        subject: 'Software Engineering',
        faculty: 'Dr. Priya Banerjee',
        room: 'Room 302',
        batch: 'CSE-5A',
        department: 'CSE',
        day: 'Thu',
        start: '14:00',
        end: '15:00',
        status: 'upcoming',
      },
      {
        id: 'blk-5',
        code: 'CS501',
        subject: 'Operating Systems',
        faculty: 'Dr. Debabrata Roy',
        room: 'Room 101',
        batch: 'CSE-5A',
        department: 'CSE',
        day: 'Thu',
        start: '10:00',
        end: '11:00',
        status: 'upcoming',
      },
      {
        id: 'blk-6',
        code: 'CS502',
        subject: 'Database Management Systems',
        faculty: 'Prof. Ananya Sen',
        room: 'Room 102',
        batch: 'CSE-5A',
        department: 'CSE',
        day: 'Fri',
        start: '11:00',
        end: '12:00',
        status: 'upcoming',
      },
      {
        id: 'blk-7',
        code: 'CS503',
        subject: 'Computer Networks',
        faculty: 'Dr. Subhashish Mukherjee',
        room: 'Room 201',
        batch: 'CSE-5B',
        department: 'CSE',
        day: 'Mon',
        start: '10:00',
        end: '11:00',
        status: 'upcoming',
      },
      {
        id: 'blk-8',
        code: 'CS504',
        subject: 'Software Engineering',
        faculty: 'Dr. Priya Banerjee',
        room: 'Room 302',
        batch: 'CSE-5B',
        department: 'CSE',
        day: 'Wed',
        start: '14:00',
        end: '15:00',
        status: 'upcoming',
      },
      {
        id: 'blk-9',
        code: 'CS501',
        subject: 'Operating Systems',
        faculty: 'Dr. Debabrata Roy',
        room: 'Room 101',
        batch: 'CSE-5B',
        department: 'CSE',
        day: 'Fri',
        start: '09:00',
        end: '10:00',
        status: 'upcoming',
      },
    ],
    alerts: [
      {
        id: 'alert-demo-1',
        kind: 'rescheduled',
        title: 'Deterministic CSP Solver Active',
        detail:
          'Interactive browser CSP (MRV) engine ready. Lunch Recess (13:00–14:00) is locked campus-wide.',
        time: '09:00',
        type: 'info',
      },
      {
        id: 'alert-demo-2',
        kind: 'room',
        title: 'Shared Faculty Sync · Dr. Debabrata Roy',
        detail: 'Cross-department interval lock enabled across CSE and ECE schedules.',
        time: '09:15',
        type: 'reschedule',
      },
    ],
    lastRun: { time: 'Ready', duration: '18ms', backtracks: 0 },
  }
}

function loadState(): SandboxState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) {
      return JSON.parse(raw) as SandboxState
    }
  } catch {}
  const initial = createInitialState()
  saveState(initial)
  return initial
}

function saveState(state: SandboxState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
  } catch {}
}

export function isDemoToken(token: string | null): boolean {
  return Boolean(token && token.startsWith(DEMO_TOKEN_PREFIX))
}

export function createSandboxDemoSession(role: Role, customName?: string, customEmail?: string) {
  const state = loadState()
  const normalizedRole = role === 'admin' ? 'hod' : role
  const backendRole = normalizedRole === 'hod' ? 'ADMIN' : normalizedRole.toUpperCase()
  const firstBatch = state.batches[0]
  const firstTeacher = state.faculty[0]

  const demoUser = {
    id: `demo-usr-${normalizedRole}`,
    email:
      customEmail ||
      (normalizedRole === 'hod'
        ? 'hod.cse@schedulo.edu'
        : normalizedRole === 'teacher'
        ? firstTeacher?.email || 'dr.roy@schedulo.edu'
        : 'student.cse5a@schedulo.edu'),
    role: backendRole,
    name:
      customName ||
      (normalizedRole === 'hod'
        ? 'Prof. Arindam Chatterjee (HOD)'
        : normalizedRole === 'teacher'
        ? firstTeacher?.name || 'Dr. Debabrata Roy'
        : 'Aarav Sen (CSE-5A)'),
    departmentId: 'dept-cse',
    departmentCode: 'CSE',
    department: 'Computer Science & Engineering',
    teacherId: normalizedRole === 'teacher' ? firstTeacher?.id || 't-1' : undefined,
    batchId: normalizedRole === 'student' ? firstBatch?.id || 'batch-1' : undefined,
  }

  return {
    token: `${DEMO_TOKEN_PREFIX}${normalizedRole}-${Date.now()}`,
    user: demoUser,
    role: normalizedRole as Role,
    facultyJoinCode: state.departments[0]?.facultyJoinCode || 'CSE-FAC-482',
  }
}

export function sandboxGetDepartments(): { collegeName: string; departments: DepartmentData[] } {
  const state = loadState()
  return {
    collegeName: state.collegeName,
    departments: state.departments.map((d) => ({
      id: d.id,
      name: d.name,
      code: d.code,
      batches: d.batches,
    })),
  }
}

export function sandboxGetStudentDashboard(): StudentDashboardData {
  const state = loadState()
  let activeBatch = state.batches[0]?.name || 'CSE-5A'
  try {
    const rawUser = localStorage.getItem('schedulo_user')
    if (rawUser) {
      const u = JSON.parse(rawUser)
      const matched = state.batches.find((b) => b.id === u.batchId || b.name === u.batchId)
      if (matched) activeBatch = matched.name
    }
  } catch {}

  const batchBlocks = state.blocks.filter((b) => b.batch === activeBatch)
  const finalBlocks = batchBlocks.length > 0 ? batchBlocks : state.blocks
  const { current, next, blocksWithStatus } = computeLiveScheduleStatus(finalBlocks)

  return {
    role: 'student',
    activeBatch,
    collegeName: state.collegeName,
    department: 'Computer Science & Engineering',
    current,
    next,
    blocks: blocksWithStatus,
    alerts: state.alerts,
    updatedAt: `${new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })} · Sandbox Live`,
  }
}

export function sandboxGetTeacherDashboard(): TeacherDashboardData {
  const state = loadState()
  let teacher = state.faculty[0]
  try {
    const rawUser = localStorage.getItem('schedulo_user')
    if (rawUser) {
      const u = JSON.parse(rawUser)
      const matched = state.faculty.find((f) => f.id === u.teacherId || f.name === u.name)
      if (matched) teacher = matched
    }
  } catch {}

  const teacherName = teacher?.name || 'Dr. Debabrata Roy'
  const blocks = state.blocks.filter((b) => b.faculty === teacherName)

  return {
    role: 'teacher',
    faculty: teacherName,
    collegeName: state.collegeName,
    departments: teacher?.isShared
      ? ['Computer Science & Engineering', 'Electronics & Communication']
      : [teacher?.department || 'Computer Science & Engineering'],
    blocks,
    batches: state.batches.map((b) => b.name),
    rooms: state.rooms.map((r) => r.roomNumber),
    unavailable: teacher?.unavailable || [],
  }
}

export function sandboxGetHodDashboard(): HodDashboardData {
  const state = loadState()
  return {
    role: 'hod',
    department: 'Computer Science & Engineering',
    departmentCode: 'CSE',
    facultyJoinCode: state.departments[0]?.facultyJoinCode || 'CSE-FAC-482',
    collegeName: state.collegeName,
    workingDays: state.workingDays,
    startTime: state.startTime,
    periodDurationMinutes: state.periodDurationMinutes,
    departments: state.departments.map((d) => ({ id: d.id, name: d.name, code: d.code })),
    rooms: state.rooms.map((r) => ({
      id: r.id,
      roomNumber: r.roomNumber,
      capacity: r.capacity,
      building: r.building,
      isShared: r.isShared,
    })),
    faculty: state.faculty.map((f) => ({
      id: f.id,
      name: f.name,
      shortCode: f.shortCode,
      department: f.department,
      isShared: f.isShared,
    })),
    batches: state.batches.map((b) => ({
      id: b.id,
      name: b.name,
      semester: b.semester,
      section: b.section,
      studentCount: b.studentCount,
    })),
    subjects: state.subjects.map((s) => ({
      id: s.id,
      code: s.code,
      name: s.name,
      hours: s.hours,
      teacher: s.teacher,
      isDoubleBlock: s.isDoubleBlock,
    })),
    lastRun: state.lastRun,
    blocks: state.blocks,
  }
}

interface SolverTask {
  batch: SandboxBatch
  subject: SandboxSubject
  teacher: SandboxFaculty | undefined
  durationSlots: number
}

/**
 * Pure TypeScript Backtracking CSP + MRV Solver for browser Live Demo Sandbox.
 * Enforces hard constraints: no teacher/room/batch overlap, teacher blackout slots,
 * 13:00–14:00 locked lunch break, and continuous 2-hour block preservation.
 */
export function sandboxRunSolver(): SolverResult {
  const startMs = performance.now()
  const state = loadState()

  if (state.rooms.length === 0 || state.batches.length === 0 || state.subjects.length === 0) {
    return {
      success: false,
      conflicts: 1,
      solveTime: '2ms',
      algorithm: 'Pure Backtracking CSP (MRV)',
      backtracks: 0,
      diagnostics: ['At least 1 Theory Room, 1 Student Batch, and 1 Subject are required to run the solver.'],
      log: ['[BOTTLENECK] Missing rooms, batches, or subjects in department workspace.'],
    }
  }

  const tasks: SolverTask[] = []
  for (const batch of state.batches) {
    let totalBatchHours = 0
    for (const sub of state.subjects) {
      totalBatchHours += sub.hours
      const teacher = state.faculty.find((f) => f.id === sub.teacherId) || state.faculty[0]
      let remaining = sub.hours
      if (sub.isDoubleBlock && remaining >= 2) {
        tasks.push({ batch, subject: sub, teacher, durationSlots: 2 })
        remaining -= 2
      }
      while (remaining > 0) {
        tasks.push({ batch, subject: sub, teacher, durationSlots: 1 })
        remaining -= 1
      }
    }

    if (totalBatchHours > DAY_ABBRS.length * PERIOD_SLOTS.length) {
      return {
        success: false,
        conflicts: 1,
        solveTime: `${Math.max(1, Math.round(performance.now() - startMs))}ms`,
        algorithm: 'Pure Backtracking CSP (MRV)',
        backtracks: 0,
        diagnostics: [
          `Pigeonhole contradiction for ${batch.name}: ${totalBatchHours} weekly hours exceed ${
            DAY_ABBRS.length * PERIOD_SLOTS.length
          } available slots.`,
        ],
        log: [`[BOTTLENECK] ${batch.name} requires ${totalBatchHours} hrs > capacity.`],
      }
    }
  }

  // Sort by Minimum Remaining Values proxy (2-hour blocks and busiest teachers first)
  const teacherLoad = new Map<string, number>()
  for (const t of tasks) {
    const tid = t.teacher?.id || 'none'
    teacherLoad.set(tid, (teacherLoad.get(tid) || 0) + t.durationSlots)
  }
  tasks.sort((a, b) => {
    if (b.durationSlots !== a.durationSlots) return b.durationSlots - a.durationSlots
    return (teacherLoad.get(b.teacher?.id || '') || 0) - (teacherLoad.get(a.teacher?.id || '') || 0)
  })

  const batchBusy = new Set<string>()
  const teacherBusy = new Set<string>()
  const roomBusy = new Set<string>()
  const placed: ScheduleBlock[] = []
  let backtracks = 0

  const isSlotValid = (task: SolverTask, day: string, slotPos: number, room: SandboxRoom): boolean => {
    if (task.durationSlots === 2) {
      // Cannot span across lunch recess (slotPos 3 is 12:00, slotPos 4 is 14:00) or overflow day
      if (slotPos === 3 || slotPos + 1 >= PERIOD_SLOTS.length) return false
    }

    for (let offset = 0; offset < task.durationSlots; offset++) {
      const slot = PERIOD_SLOTS[slotPos + offset]
      const bKey = `${task.batch.id}:${day}:${slot.start}`
      const rKey = `${room.id}:${day}:${slot.start}`
      const tKey = `${task.teacher?.id || 't-0'}:${day}:${slot.start}`

      if (batchBusy.has(bKey) || roomBusy.has(rKey) || teacherBusy.has(tKey)) return false
      if (task.teacher?.unavailable.includes(`${day}-${slot.start}`)) return false
    }
    return true
  }

  const toggleOccupation = (
    task: SolverTask,
    day: string,
    slotPos: number,
    room: SandboxRoom,
    occupy: boolean
  ) => {
    for (let offset = 0; offset < task.durationSlots; offset++) {
      const slot = PERIOD_SLOTS[slotPos + offset]
      const bKey = `${task.batch.id}:${day}:${slot.start}`
      const rKey = `${room.id}:${day}:${slot.start}`
      const tKey = `${task.teacher?.id || 't-0'}:${day}:${slot.start}`
      if (occupy) {
        batchBusy.add(bKey)
        roomBusy.add(rKey)
        teacherBusy.add(tKey)
      } else {
        batchBusy.delete(bKey)
        roomBusy.delete(rKey)
        teacherBusy.delete(tKey)
      }
    }
  }

  const backtrack = (idx: number): boolean => {
    if (idx >= tasks.length) return true
    if (backtracks > 5000) return false

    const task = tasks[idx]
    const eligibleRooms = state.rooms.filter((r) => r.capacity >= task.batch.studentCount)
    const roomsToTry = eligibleRooms.length > 0 ? eligibleRooms : state.rooms

    // Spread lectures evenly by rotating start day based on idx
    for (let dOffset = 0; dOffset < DAY_ABBRS.length; dOffset++) {
      const day = DAY_ABBRS[(idx + dOffset) % DAY_ABBRS.length]
      for (let slotPos = 0; slotPos < PERIOD_SLOTS.length; slotPos++) {
        for (const room of roomsToTry) {
          if (isSlotValid(task, day, slotPos, room)) {
            toggleOccupation(task, day, slotPos, room, true)
            const startSlot = PERIOD_SLOTS[slotPos]
            const endSlot = PERIOD_SLOTS[slotPos + task.durationSlots - 1]
            placed.push({
              id: `blk-csp-${idx}-${day}-${startSlot.start}`,
              code: task.subject.code,
              subject: task.subject.name,
              faculty: task.teacher?.name || task.subject.teacher,
              room: room.roomNumber,
              batch: task.batch.name,
              department: 'CSE',
              day,
              start: startSlot.start,
              end: endSlot.end,
              status: 'upcoming',
              isDoubleBlock: task.durationSlots >= 2,
            })

            if (backtrack(idx + 1)) return true

            placed.pop()
            toggleOccupation(task, day, slotPos, room, false)
            backtracks++
          }
        }
      }
    }
    return false
  }

  const ok = backtrack(0)
  const elapsedMs = Math.max(2, Math.round(performance.now() - startMs))

  if (!ok) {
    return {
      success: false,
      conflicts: 1,
      solveTime: `${elapsedMs}ms`,
      algorithm: 'Pure Backtracking CSP (MRV)',
      backtracks,
      diagnostics: [
        'Unable to satisfy all constraints simultaneously with current rooms/faculty blackout windows. Try adding a theory room or freeing faculty slots.',
      ],
      log: [`[${new Date().toLocaleTimeString()}] Backtracking halted after ${backtracks} backtracks.`],
    }
  }

  state.blocks = placed
  state.lastRun = { time: 'Just now', duration: `${elapsedMs}ms`, backtracks }
  saveState(state)

  return {
    success: true,
    conflicts: 0,
    solveTime: `${elapsedMs}ms`,
    algorithm: 'Pure Backtracking CSP (Minimum Remaining Values)',
    backtracks,
    log: [
      `[${new Date().toLocaleTimeString()}] Initialized browser CSP constraints for ${state.batches.length} batches (${placed.length} sessions)`,
      `[${new Date().toLocaleTimeString()}] Protected campus lunch break (13:00–14:00) locked across Mon–Fri`,
      `[${new Date().toLocaleTimeString()}] MRV variable ordering placed 2-hour theory blocks first`,
      `[${new Date().toLocaleTimeString()}] Zero teacher, room, or batch overlaps verified in ${elapsedMs}ms (${backtracks} backtracks)`,
    ],
  }
}

export function sandboxPublishTimetable(): { publishedAt: string; recipients: number } {
  const state = loadState()
  const nowStr = `${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} IST`
  const recipients = state.batches.reduce((acc, b) => acc + b.studentCount, 0) + state.faculty.length

  state.alerts.unshift({
    id: `alert-pub-${Date.now()}`,
    kind: 'rescheduled',
    title: 'Live Timetable Published',
    detail: `Department schedule published by Head of Department at ${nowStr}. Shared faculty & room intervals locked.`,
    time: nowStr,
    type: 'info',
  })
  saveState(state)
  return { publishedAt: nowStr, recipients }
}

export function sandboxUpdateCollegeConfig(config: Partial<CollegeConfig>): boolean {
  const state = loadState()
  if (config.collegeName) state.collegeName = config.collegeName
  if (config.workingDays) state.workingDays = config.workingDays
  if (config.startTime) state.startTime = config.startTime
  if (config.periodDurationMinutes) state.periodDurationMinutes = config.periodDurationMinutes
  saveState(state)
  return true
}

export function sandboxUpdateTeacherAvailability(teacherId: string, unavailableSlots: string[]): boolean {
  const state = loadState()
  const t = state.faculty.find((f) => f.id === teacherId) || state.faculty[0]
  if (t) {
    t.unavailable = unavailableSlots
    saveState(state)
  }
  return true
}

export function sandboxValidateReschedule(
  targetRoom: string,
  targetBatch: string,
  isThisWeekOnly = true,
  day?: string
): { valid: boolean; message: string } {
  const state = loadState()
  const targetDay = (day || 'Wed').slice(0, 3)
  const conflict = state.blocks.find(
    (b) => b.day === targetDay && b.start === '14:00' && (b.room === targetRoom || b.batch === targetBatch)
  )
  if (conflict) {
    return {
      valid: false,
      message: `Interval collision detected on ${targetDay} 14:00 with ${conflict.code} (${conflict.room}, ${conflict.batch}).`,
    }
  }
  return {
    valid: true,
    message: `${targetRoom} and ${targetBatch} are verified conflict-free for ${targetDay} 14:00 (${
      isThisWeekOnly ? 'This Week Only' : 'Permanent'
    }).`,
  }
}

export function sandboxCommitReschedule(params: {
  targetRoom: string
  targetBatch: string
  day?: string
  isThisWeekOnly?: boolean
  entryId?: string
}): { valid: boolean; message: string; alert?: LiveAlert } {
  const state = loadState()
  const day = (params.day || 'Wed').slice(0, 3)
  const existingIdx = params.entryId ? state.blocks.findIndex((b) => b.id === params.entryId) : -1
  const existing = existingIdx >= 0 ? state.blocks[existingIdx] : null

  const alert: LiveAlert = {
    id: `alert-resched-${Date.now()}`,
    kind: 'rescheduled',
    title: `Class Rescheduled · ${params.targetBatch}`,
    detail: `${existing ? `${existing.code} (${existing.subject})` : 'Scheduled lecture'} moved to ${params.targetRoom} on ${day} 14:00 (${
      params.isThisWeekOnly ? 'This Week Only' : 'Permanent'
    }).`,
    time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    type: 'reschedule',
  }

  const movedBlock: ScheduleBlock = {
    id: existing?.id || `blk-res-${Date.now()}`,
    code: existing?.code || 'CS501',
    subject: existing?.subject || 'Operating Systems (Rescheduled)',
    faculty: existing?.faculty || state.faculty[0]?.name || 'Dr. Debabrata Roy',
    room: params.targetRoom,
    batch: params.targetBatch,
    department: existing?.department || 'CSE',
    day,
    start: '14:00',
    end: '15:00',
    status: 'upcoming',
  }

  if (existingIdx >= 0) {
    state.blocks[existingIdx] = movedBlock
  } else {
    state.blocks.push(movedBlock)
  }
  state.alerts.unshift(alert)
  saveState(state)

  return {
    valid: true,
    message: `Rescheduled to ${params.targetRoom} for ${params.targetBatch} (${
      params.isThisWeekOnly ? 'This Week Only' : 'Permanent'
    }). Alert dispatched.`,
    alert,
  }
}

export function sandboxCreateRoom(room: {
  roomNumber: string
  capacity: number
  building?: string
  isShared?: boolean
}): boolean {
  const state = loadState()
  state.rooms.push({
    id: `r-${Date.now()}`,
    roomNumber: room.roomNumber,
    capacity: Number(room.capacity) || 60,
    building: room.building || 'Academic Block',
    isShared: Boolean(room.isShared),
  })
  saveState(state)
  return true
}

export function sandboxDeleteRoom(id: string): boolean {
  const state = loadState()
  state.rooms = state.rooms.filter((r) => r.id !== id)
  saveState(state)
  return true
}

export function sandboxCreateFaculty(faculty: {
  name: string
  shortCode: string
  email?: string
  department?: string
}): boolean {
  const state = loadState()
  state.faculty.push({
    id: `t-${Date.now()}`,
    name: faculty.name,
    shortCode: faculty.shortCode.toUpperCase(),
    email: faculty.email || `${faculty.shortCode.toLowerCase()}@schedulo.edu`,
    department: faculty.department || 'Computer Science & Engineering',
    departmentIds: ['dept-cse'],
    isShared: false,
    unavailable: [],
  })
  saveState(state)
  return true
}

export function sandboxShareFaculty(id: string, targetDeptId: string): boolean {
  const state = loadState()
  const f = state.faculty.find((t) => t.id === id)
  if (f) {
    f.isShared = true
    if (!f.departmentIds.includes(targetDeptId)) f.departmentIds.push(targetDeptId)
    saveState(state)
  }
  return true
}

export function sandboxDeleteFaculty(id: string): boolean {
  const state = loadState()
  state.faculty = state.faculty.filter((f) => f.id !== id)
  saveState(state)
  return true
}

export function sandboxCreateBatch(batch: {
  name: string
  semester: number
  section: string
  studentCount: number
}): boolean {
  const state = loadState()
  state.batches.push({
    id: `batch-${Date.now()}`,
    name: batch.name,
    semester: Number(batch.semester) || 5,
    section: batch.section || 'A',
    studentCount: Number(batch.studentCount) || 60,
    departmentId: 'dept-cse',
    department: 'Computer Science & Engineering',
  })
  saveState(state)
  return true
}

export function sandboxDeleteBatch(id: string): boolean {
  const state = loadState()
  state.batches = state.batches.filter((b) => b.id !== id)
  saveState(state)
  return true
}

export function sandboxCreateSubject(subject: {
  code: string
  name: string
  weeklyHours: number
  assignedTeacherId: string
  allowTwoHourBlock?: boolean
}): boolean {
  const state = loadState()
  const t = state.faculty.find((f) => f.id === subject.assignedTeacherId) || state.faculty[0]
  state.subjects.push({
    id: `sub-${Date.now()}`,
    code: subject.code.toUpperCase(),
    name: subject.name,
    hours: Number(subject.weeklyHours) || 3,
    teacherId: t?.id || 't-1',
    teacher: t?.name || 'Assigned Professor',
    isDoubleBlock: Boolean(subject.allowTwoHourBlock),
    departmentId: 'dept-cse',
  })
  saveState(state)
  return true
}

export function sandboxDeleteSubject(id: string): boolean {
  const state = loadState()
  state.subjects = state.subjects.filter((s) => s.id !== id)
  saveState(state)
  return true
}

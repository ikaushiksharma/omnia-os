import { create } from 'zustand'
import { habitsApi } from '@repo/api-client'

export type HabitType = 'boolean' | 'numeric'
export type FrequencyType = 'daily' | 'specific_days' | 'times_per_week'
export type TimeOfDay = 'morning' | 'afternoon' | 'evening' | 'anytime'
export type LogStatus = 'completed' | 'skipped' | 'failed'

export interface Habit {
  id: string
  name: string
  type: HabitType
  targetValue?: number
  frequencyType: FrequencyType
  frequencyValues: number[] | number
  timeOfDay: TimeOfDay
  createdAt: string
}

export interface HabitLog {
  id: string
  habitId: string
  date: string
  status: LogStatus
  value?: number
  note?: string
}

export interface HabitState {
  habits: Habit[]
  logs: HabitLog[]
  fetchHabits: () => Promise<void>
  addHabit: (habit: Omit<Habit, 'id' | 'createdAt'>) => Promise<void>
  updateHabit: (id: string, habit: Partial<Habit>) => Promise<void>
  deleteHabit: (id: string) => Promise<void>
  addLog: (log: Omit<HabitLog, 'id'>) => Promise<void>
  updateLog: (id: string, log: Partial<HabitLog>) => Promise<void>
  deleteLog: (id: string) => Promise<void>
}

export const useHabitStore = create<HabitState>((set, get) => ({
  habits: [],
  logs: [],

  fetchHabits: async () => {
    try {
      const data = await habitsApi.findAll()
      // Data contains habits and nested logs
      const habits: Habit[] = []
      const logs: HabitLog[] = []

      for (const item of data as any) {
        habits.push({
          id: item.id,
          name: item.name,
          type: item.type as HabitType,
          targetValue: item.targetValue,
          frequencyType: item.frequencyType as FrequencyType,
          frequencyValues: item.frequencyValues,
          timeOfDay: item.timeOfDay as TimeOfDay,
          createdAt: item.createdAt
        })
        if (item.logs) {
          logs.push(
            ...item.logs.map((l: any) => ({
              id: l.id,
              habitId: l.habitId,
              date: l.date,
              status: l.status as LogStatus,
              value: l.value,
              note: l.note
            }))
          )
        }
      }

      set({ habits, logs })
    } catch (e) {
      console.error('Failed to fetch habits', e)
    }
  },

  addHabit: async (habitData) => {
    try {
      const newHabit = await habitsApi.create(habitData)
      set((state) => ({ habits: [...state.habits, newHabit as any] }))
    } catch (e) {
      console.error('Failed to create habit', e)
    }
  },

  updateHabit: async (id, updatedData) => {
    try {
      const updated = await habitsApi.update(id, updatedData)
      set((state) => ({
        habits: state.habits.map((h) => (h.id === id ? { ...h, ...updatedData } : h))
      }))
    } catch (e) {
      console.error('Failed to update habit', e)
    }
  },

  deleteHabit: async (id) => {
    try {
      await habitsApi.remove(id)
      set((state) => ({
        habits: state.habits.filter((h) => h.id !== id),
        logs: state.logs.filter((l) => l.habitId !== id)
      }))
    } catch (e) {
      console.error('Failed to delete habit', e)
    }
  },

  addLog: async (logData) => {
    try {
      const newLog = await habitsApi.logHabit(logData.habitId, logData)

      set((state) => {
        const existingLogIndex = state.logs.findIndex(
          (l) => l.habitId === logData.habitId && l.date === logData.date
        )

        if (existingLogIndex >= 0) {
          const newLogs = [...state.logs]
          newLogs[existingLogIndex] = { ...newLogs[existingLogIndex], ...(newLog as any) }
          return { logs: newLogs }
        }

        return { logs: [...state.logs, newLog as any] }
      })
    } catch (e) {
      console.error('Failed to log habit', e)
    }
  },

  updateLog: async (id, logData) => {
    // We can just call logHabit again since it's an upsert on backend, or update the local state directly
    set((state) => ({
      logs: state.logs.map((l) => (l.id === id ? { ...l, ...logData } : l))
    }))
  },

  deleteLog: async (id) => {
    // If backend doesn't have delete log yet, we just update local state
    set((state) => ({
      logs: state.logs.filter((l) => l.id !== id)
    }))
  }
}))

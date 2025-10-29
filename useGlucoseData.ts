import { useState, useEffect } from 'react'
import { supabase } from '@/integrations/supabase/client'

type GlucoseReading = {
  id: string
  user_id: string
  glucose_level: number
  reading_time: string
  meal_timing: string
  notes?: string
  created_at: string
}

export const useGlucoseData = (days: number = 7) => {
  const [readings, setReadings] = useState<GlucoseReading[]>([])
  const [stats, setStats] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchReadings = async () => {
    try {
      setLoading(true)
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return

      // Fetch ALL readings (no date filter to preserve historical data)
      const { data, error } = await supabase
        .from('glucose_readings')
        .select('*')
        .eq('user_id', user.id)
        .order('reading_time', { ascending: false })

      if (error) throw error

      setReadings(data || [])

      // Fetch statistics from edge function
      const { data: statsData, error: statsError } = await supabase.functions
        .invoke('glucose-stats', {
          body: { days }
        })

      if (statsError) throw statsError
      setStats(statsData)

    } catch (err: any) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchReadings()
  }, [days])

  const refetch = () => fetchReadings()

  return { readings, stats, loading, error, refetch }
}
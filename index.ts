import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from "https://esm.sh/@supabase/supabase-js@2"

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? '',
      { global: { headers: { Authorization: req.headers.get('Authorization')! } } }
    )

    const { data: { user } } = await supabaseClient.auth.getUser()
    if (!user) {
      return new Response('Unauthorized', { status: 401, headers: corsHeaders })
    }

    const url = new URL(req.url)
    const days = parseInt(url.searchParams.get('days') || '7')
    
    // Calculate date range
    const endDate = new Date()
    const startDate = new Date()
    startDate.setDate(startDate.getDate() - days)

    // Get glucose readings for the specified period
    const { data: readings, error } = await supabaseClient
      .from('glucose_readings')
      .select('glucose_level, reading_time')
      .eq('user_id', user.id)
      .gte('reading_time', startDate.toISOString())
      .lte('reading_time', endDate.toISOString())
      .order('reading_time', { ascending: true })

    if (error) {
      throw error
    }

    if (!readings || readings.length === 0) {
      return new Response(JSON.stringify({
        average: 0,
        readings: [],
        timeInRange: { normal: 0, elevated: 0, high: 0, critical: 0 },
        trends: { improving: false, stable: true, worsening: false }
      }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    // Calculate statistics
    const glucoseLevels = readings.map(r => r.glucose_level)
    const average = Math.round(glucoseLevels.reduce((sum, level) => sum + level, 0) / glucoseLevels.length)

    // Time in range calculations
    const timeInRange = {
      normal: readings.filter(r => r.glucose_level >= 70 && r.glucose_level < 140).length,
      elevated: readings.filter(r => r.glucose_level >= 140 && r.glucose_level < 200).length,
      high: readings.filter(r => r.glucose_level >= 200 && r.glucose_level < 250).length,
      critical: readings.filter(r => r.glucose_level >= 250).length,
    }

    // Convert to percentages
    const total = readings.length
    Object.keys(timeInRange).forEach(key => {
      timeInRange[key] = Math.round((timeInRange[key] / total) * 100)
    })

    // Trend analysis (compare first half vs second half)
    const midPoint = Math.floor(readings.length / 2)
    const firstHalf = glucoseLevels.slice(0, midPoint)
    const secondHalf = glucoseLevels.slice(midPoint)
    
    const firstAvg = firstHalf.reduce((sum, level) => sum + level, 0) / firstHalf.length
    const secondAvg = secondHalf.reduce((sum, level) => sum + level, 0) / secondHalf.length
    const difference = secondAvg - firstAvg

    const trends = {
      improving: difference < -10,
      stable: Math.abs(difference) <= 10,
      worsening: difference > 10
    }

    return new Response(JSON.stringify({
      average,
      readings: readings.map(r => ({
        time: new Date(r.reading_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        glucose: r.glucose_level
      })),
      timeInRange,
      trends
    }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })

  } catch (error) {
    return new Response(JSON.stringify({ error: error.message }), {
      status: 400,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }
})
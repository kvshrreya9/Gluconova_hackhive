import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { Calendar } from '@/components/ui/calendar'
import { supabase } from '@/integrations/supabase/client'
import { useToast } from '@/hooks/use-toast'
import { Plus, CalendarIcon } from 'lucide-react'
import { format } from 'date-fns'
import { cn } from '@/lib/utils'

interface GlucoseInputProps {
  onReadingAdded: () => void
}

export const GlucoseInput = ({ onReadingAdded }: GlucoseInputProps) => {
  const [glucose, setGlucose] = useState('')
  const [mealTiming, setMealTiming] = useState('before_food')
  const [readingDate, setReadingDate] = useState<Date | undefined>(new Date())
  const [readingTime, setReadingTime] = useState(() => {
    const now = new Date()
    return `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}`
  })
  const [notes, setNotes] = useState('')
  const [loading, setLoading] = useState(false)
  const { toast } = useToast()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)

    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) throw new Error('Not authenticated')

      // Combine date and time
      const combinedDateTime = readingDate ? new Date(readingDate) : new Date()
      const [hours, minutes] = readingTime.split(':').map(Number)
      combinedDateTime.setHours(hours, minutes, 0, 0)

      const { error } = await supabase
        .from('glucose_readings')
        .insert({
          user_id: user.id,
          glucose_level: parseInt(glucose),
          meal_timing: mealTiming,
          notes: notes.trim() || null,
          reading_time: combinedDateTime.toISOString()
        })

      if (error) throw error

      toast({
        title: "Reading recorded",
        description: `Glucose level of ${glucose} mg/dL (${mealTiming.replace('_', ' ')}) has been saved.`,
      })

      setGlucose('')
      setMealTiming('before_food')
      setReadingDate(new Date())
      const now = new Date()
      setReadingTime(`${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}`)
      setNotes('')
      onReadingAdded()
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Plus className="h-5 w-5" />
          Add New Reading
        </CardTitle>
        <CardDescription>
          Record your current glucose level
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="glucose">Glucose Level (mg/dL)</Label>
              <Input
                id="glucose"
                type="number"
                min="50"
                max="500"
                placeholder="e.g., 120"
                value={glucose}
                onChange={(e) => setGlucose(e.target.value)}
                required
              />
            </div>
            <div className="space-y-2">
              <Label>Meal Timing</Label>
              <Select value={mealTiming} onValueChange={setMealTiming}>
                <SelectTrigger>
                  <SelectValue placeholder="Select timing" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="before_food">Before Food/Fasting</SelectItem>
                  <SelectItem value="after_food">After Food</SelectItem>
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground">
                Normal: Before ≤100 mg/dL, After ≤140 mg/dL
              </p>
            </div>
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label>Date</Label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    variant={"outline"}
                    className={cn(
                      "w-full justify-start text-left font-normal",
                      !readingDate && "text-muted-foreground"
                    )}
                  >
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {readingDate ? format(readingDate, "PPP") : <span>Pick a date</span>}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <Calendar
                    mode="single"
                    selected={readingDate}
                    onSelect={setReadingDate}
                    initialFocus
                    className={cn("p-3 pointer-events-auto")}
                  />
                </PopoverContent>
              </Popover>
            </div>
            <div className="space-y-2">
              <Label htmlFor="time">Time</Label>
              <Input
                id="time"
                type="time"
                value={readingTime}
                onChange={(e) => setReadingTime(e.target.value)}
                required
              />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="notes">Notes (optional)</Label>
            <Textarea
              id="notes"
              placeholder="e.g., After meal, before exercise..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={3}
            />
          </div>
          <Button type="submit" className="w-full" disabled={loading}>
            {loading ? 'Recording...' : 'Record Reading'}
          </Button>
        </form>
      </CardContent>
    </Card>
  )
}
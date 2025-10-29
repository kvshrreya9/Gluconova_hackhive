import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { useToast } from '@/hooks/use-toast'
import { supabase } from '@/integrations/supabase/client'
import { Download, FileSpreadsheet, FileText } from 'lucide-react'
import * as XLSX from 'xlsx'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"

interface ExportButtonProps {
  className?: string
}

export const ExportButton = ({ className }: ExportButtonProps) => {
  const [loading, setLoading] = useState(false)
  const { toast } = useToast()

  const fetchReadings = async () => {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) throw new Error('Not authenticated')

    const { data: readings, error } = await supabase
      .from('glucose_readings')
      .select('*')
      .eq('user_id', user.id)
      .order('reading_time', { ascending: true })

    if (error) throw error

    if (!readings || readings.length === 0) {
      toast({
        title: "No data to export",
        description: "You don't have any glucose readings to export yet.",
        variant: "destructive",
      })
      return null
    }

    return readings
  }

  const exportToCSV = async () => {
    setLoading(true)
    try {
      const readings = await fetchReadings()
      if (!readings) return

      // Separate readings by meal timing
      const beforeFoodReadings = readings.filter(r => r.meal_timing === 'before_food')
      const afterFoodReadings = readings.filter(r => r.meal_timing === 'after_food')

      const headers = ['Date', 'Time', 'Glucose Level (mg/dL)', 'Status', 'Notes']
      
      const formatReadings = (readingsList: typeof readings, isBeforeFood: boolean) => {
        return readingsList.map(reading => {
          const date = new Date(reading.reading_time)
          const glucose = reading.glucose_level
          
          // Determine status based on meal timing
          let status = 'Normal'
          if (glucose >= 250) status = 'Critical'
          else if (glucose >= 200) status = 'High'
          else if (isBeforeFood && glucose > 100) status = 'Elevated'
          else if (!isBeforeFood && glucose > 140) status = 'Elevated'
          else if (glucose < 70) status = 'Low'

          return [
            date.toLocaleDateString(),
            date.toLocaleTimeString(),
            glucose.toString(),
            status,
            reading.notes || ''
          ]
        })
      }

      // Create CSV content with two tables
      const beforeFoodSection = [
        ['BEFORE FOOD / FASTING READINGS'],
        [''],
        headers,
        ...formatReadings(beforeFoodReadings, true)
      ]

      const afterFoodSection = [
        [''],
        [''],
        ['AFTER FOOD READINGS'],
        [''],
        headers,
        ...formatReadings(afterFoodReadings, false)
      ]

      const csvContent = [...beforeFoodSection, ...afterFoodSection]
        .map(row => row.map(field => `"${field}"`).join(','))
        .join('\n')

      // Create and download file
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
      const link = document.createElement('a')
      const url = URL.createObjectURL(blob)
      link.setAttribute('href', url)
      link.setAttribute('download', `glucose-readings-${new Date().toISOString().split('T')[0]}.csv`)
      link.style.visibility = 'hidden'
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)

      toast({
        title: "CSV export successful",
        description: `Downloaded ${readings.length} glucose readings as CSV.`,
      })
    } catch (error: any) {
      toast({
        title: "Export failed",
        description: error.message,
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const exportToExcel = async () => {
    setLoading(true)
    try {
      const readings = await fetchReadings()
      if (!readings) return

      // Group readings by month
      const readingsByMonth = new Map<string, typeof readings>()
      
      readings.forEach(reading => {
        const date = new Date(reading.reading_time)
        const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
        const monthName = date.toLocaleDateString('en-US', { year: 'numeric', month: 'long' })
        
        if (!readingsByMonth.has(monthKey)) {
          readingsByMonth.set(monthKey, [])
        }
        readingsByMonth.get(monthKey)!.push(reading)
      })

      // Create workbook
      const workbook = XLSX.utils.book_new()

      // Sort months chronologically
      const sortedMonths = Array.from(readingsByMonth.keys()).sort()

      sortedMonths.forEach(monthKey => {
        const monthReadings = readingsByMonth.get(monthKey)!
        const date = new Date(monthKey + '-01')
        const sheetName = date.toLocaleDateString('en-US', { year: 'numeric', month: 'short' })

        // Separate by meal timing
        const beforeFood = monthReadings.filter(r => r.meal_timing === 'before_food')
        const afterFood = monthReadings.filter(r => r.meal_timing === 'after_food')

        const formatForSheet = (readingsList: typeof readings, isBeforeFood: boolean) => {
          return readingsList.map(reading => {
            const readingDate = new Date(reading.reading_time)
            const glucose = reading.glucose_level
            
            let status = 'Normal'
            if (glucose >= 250) status = 'Critical'
            else if (glucose >= 200) status = 'High'
            else if (isBeforeFood && glucose > 100) status = 'Elevated'
            else if (!isBeforeFood && glucose > 140) status = 'Elevated'
            else if (glucose < 70) status = 'Low'

            return {
              'Date': readingDate.toLocaleDateString(),
              'Time': readingDate.toLocaleTimeString(),
              'Glucose (mg/dL)': glucose,
              'Status': status,
              'Notes': reading.notes || ''
            }
          })
        }

        // Create sheet data with sections
        const sheetData: any[] = []
        
        // Before Food section
        if (beforeFood.length > 0) {
          sheetData.push({ 'Date': 'BEFORE FOOD / FASTING READINGS' })
          sheetData.push({})
          sheetData.push(...formatForSheet(beforeFood, true))
        }

        // After Food section
        if (afterFood.length > 0) {
          sheetData.push({})
          sheetData.push({ 'Date': 'AFTER FOOD READINGS' })
          sheetData.push({})
          sheetData.push(...formatForSheet(afterFood, false))
        }

        const worksheet = XLSX.utils.json_to_sheet(sheetData)
        XLSX.utils.book_append_sheet(workbook, worksheet, sheetName)
      })

      // Generate and download
      XLSX.writeFile(workbook, `glucose-readings-${new Date().toISOString().split('T')[0]}.xlsx`)

      toast({
        title: "Excel export successful",
        description: `Downloaded ${readings.length} readings across ${sortedMonths.length} months.`,
      })
    } catch (error: any) {
      toast({
        title: "Export failed",
        description: error.message,
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button 
          variant="outline" 
          size="sm" 
          disabled={loading}
          className={className}
        >
          <Download className="h-4 w-4 mr-2" />
          {loading ? 'Exporting...' : 'Export'}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem onClick={exportToCSV} disabled={loading}>
          <FileText className="h-4 w-4 mr-2" />
          Export as CSV
        </DropdownMenuItem>
        <DropdownMenuItem onClick={exportToExcel} disabled={loading}>
          <FileSpreadsheet className="h-4 w-4 mr-2" />
          Export as Excel (Monthly Sheets)
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
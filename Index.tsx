import { useState } from "react";
import { Navigate } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { useGlucoseData } from "@/hooks/useGlucoseData";
import { GlucoseReading } from "@/components/GlucoseReading";
import { GlucoseChart } from "@/components/GlucoseChart";
import { GlucoseAlert } from "@/components/GlucoseAlert";
import { GlucoseInput } from "@/components/GlucoseInput";
import { ExportButton } from "@/components/ExportButton";
import { StatCard } from "@/components/StatCard";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { Activity, Calendar, TrendingUp, Clock, Target, LogOut, Plus, Trash2 } from "lucide-react";

const Index = () => {
  const { user, loading: authLoading, signOut } = useAuth();
  const { readings, stats, loading: dataLoading, refetch } = useGlucoseData(365); // Fetch all data from last year
  const [showInput, setShowInput] = useState(false);
  const [trendView, setTrendView] = useState<'daily' | 'weekly' | 'monthly'>('daily');
  const { toast } = useToast();

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <Activity className="h-8 w-8 animate-pulse mx-auto mb-4" />
          <p>Loading...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/auth" replace />;
  }

  const currentReading = readings[0];
  const previousReading = readings[1];

  // Format data for charts based on selected view
  const dailyData = readings
    .filter(r => {
      const readingDate = new Date(r.reading_time);
      const today = new Date();
      return readingDate.toDateString() === today.toDateString();
    })
    .reverse()
    .map(r => ({
      time: new Date(r.reading_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      glucose: r.glucose_level
    }));

  const weeklyData = readings
    .filter(r => {
      const readingDate = new Date(r.reading_time);
      const weekAgo = new Date();
      weekAgo.setDate(weekAgo.getDate() - 7);
      return readingDate >= weekAgo;
    })
    .reverse()
    .map(r => ({
      time: new Date(r.reading_time).toLocaleDateString([], { month: 'short', day: 'numeric' }),
      glucose: r.glucose_level
    }));

  const monthlyData = readings
    .filter(r => {
      const readingDate = new Date(r.reading_time);
      const monthAgo = new Date();
      monthAgo.setDate(monthAgo.getDate() - 30);
      return readingDate >= monthAgo;
    })
    .reverse()
    .map(r => ({
      time: new Date(r.reading_time).toLocaleDateString([], { month: 'short', day: 'numeric' }),
      glucose: r.glucose_level
    }));

  const handleReadingAdded = () => {
    refetch();
    setShowInput(false);
  };

  const handleDeleteReading = async (readingId: string) => {
    try {
      const { error } = await supabase
        .from('glucose_readings')
        .delete()
        .eq('id', readingId);

      if (error) throw error;

      toast({
        title: "Reading deleted",
        description: "The glucose reading has been successfully deleted.",
      });

      refetch();
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="sticky top-0 z-50 w-full border-b border-border/40 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="container flex h-14 max-w-screen-2xl items-center">
          <div className="flex items-center space-x-2">
            <Activity className="h-6 w-6 text-primary" />
            <span className="font-bold text-xl">GlucoTracker</span>
          </div>
          <div className="ml-auto flex items-center space-x-2">
            <ExportButton />
            <Button 
              variant="outline" 
              size="sm"
              onClick={() => setShowInput(!showInput)}
            >
              <Plus className="h-4 w-4 mr-2" />
              Add Reading
            </Button>
            <Button variant="ghost" size="sm" onClick={signOut}>
              <LogOut className="h-4 w-4 mr-2" />
              Sign Out
            </Button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container py-6 space-y-6">
        {/* Add Reading Form */}
        {showInput && (
          <GlucoseInput onReadingAdded={handleReadingAdded} />
        )}

        {dataLoading ? (
          <div className="text-center py-8">
            <Activity className="h-8 w-8 animate-pulse mx-auto mb-4" />
            <p>Loading your glucose data...</p>
          </div>
        ) : (
          <>
            {/* Current Reading & Alert */}
            {currentReading && (
              <div className="grid gap-6 md:grid-cols-2">
                <GlucoseReading 
                  current={currentReading.glucose_level}
                  previous={previousReading?.glucose_level || currentReading.glucose_level}
                  timestamp={new Date(currentReading.reading_time).toLocaleString()}
                  mealTiming={currentReading.meal_timing}
                />
                <GlucoseAlert glucose={currentReading.glucose_level} />
              </div>
            )}

            {/* Statistics Cards */}
            {stats && (
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                <StatCard
                  title="7-Day Average"
                  value={`${stats.average} mg/dL`}
                  description="Trend analysis"
                  icon={TrendingUp}
                  trend={stats.trends.improving ? { value: 5, label: "improving" } : stats.trends.worsening ? { value: -5, label: "worsening" } : { value: 0, label: "stable" }}
                />
                <StatCard
                  title="Time in Range"
                  value={`${stats.timeInRange.normal}%`}
                  description="Normal range"
                  icon={Target}
                  trend={stats.timeInRange.normal > 70 ? { value: 5, label: "excellent" } : { value: -5, label: "needs improvement" }}
                />
                <StatCard
                  title="Last Reading"
                  value={currentReading ? new Date(currentReading.reading_time).toLocaleTimeString([], { 
                    hour: '2-digit', 
                    minute: '2-digit' 
                  }) : 'No data'}
                  description="Latest entry"
                  icon={Clock}
                />
                <StatCard
                  title="Weekly Readings"
                  value={readings.length.toString()}
                  description="Readings logged"
                  icon={Calendar}
                  trend={readings.length > 20 ? { value: 5, label: "active monitoring" } : { value: -5, label: "log more readings" }}
                />
              </div>
            )}

            {/* Trend Analysis Section */}
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle>Glucose Trend Analysis</CardTitle>
                    <CardDescription>
                      View your glucose patterns over different time periods
                    </CardDescription>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      variant={trendView === 'daily' ? 'default' : 'outline'}
                      size="sm"
                      onClick={() => setTrendView('daily')}
                    >
                      Daily
                    </Button>
                    <Button
                      variant={trendView === 'weekly' ? 'default' : 'outline'}
                      size="sm"
                      onClick={() => setTrendView('weekly')}
                    >
                      Weekly
                    </Button>
                    <Button
                      variant={trendView === 'monthly' ? 'default' : 'outline'}
                      size="sm"
                      onClick={() => setTrendView('monthly')}
                    >
                      Monthly
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                {trendView === 'daily' && dailyData.length > 0 && (
                  <div className="h-[300px]">
                    <GlucoseChart 
                      data={dailyData}
                      title="Today's Readings"
                    />
                  </div>
                )}
                {trendView === 'weekly' && weeklyData.length > 0 && (
                  <div className="h-[300px]">
                    <GlucoseChart 
                      data={weeklyData}
                      title="Last 7 Days"
                    />
                  </div>
                )}
                {trendView === 'monthly' && monthlyData.length > 0 && (
                  <div className="h-[300px]">
                    <GlucoseChart 
                      data={monthlyData}
                      title="Last 30 Days"
                    />
                  </div>
                )}
                {((trendView === 'daily' && dailyData.length === 0) ||
                  (trendView === 'weekly' && weeklyData.length === 0) ||
                  (trendView === 'monthly' && monthlyData.length === 0)) && (
                  <div className="text-center py-8 text-muted-foreground">
                    No readings available for this time period
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Recent Readings */}
            {readings.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle>Recent Readings</CardTitle>
                  <CardDescription>
                    Your latest glucose measurements and notes
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {readings.slice(0, 10).map((reading) => {
                      const getStatus = (glucose: number, mealTiming: string) => {
                        if (glucose >= 250) return { label: 'Critical', class: 'bg-destructive/20 text-destructive' };
                        if (glucose >= 200) return { label: 'High', class: 'bg-warning/20 text-warning' };
                        
                        // Different thresholds based on meal timing
                        if (mealTiming === 'before_food' && glucose > 100) {
                          return { label: 'Elevated', class: 'bg-warning/20 text-warning' };
                        } else if (mealTiming === 'after_food' && glucose > 140) {
                          return { label: 'Elevated', class: 'bg-warning/20 text-warning' };
                        } else if (glucose < 70) {
                          return { label: 'Low', class: 'bg-warning/20 text-warning' };
                        }
                        
                        return { label: 'Normal', class: 'bg-success/20 text-success' };
                      };
                      
                      const status = getStatus(reading.glucose_level, reading.meal_timing);
                      
                      return (
                        <div key={reading.id} className="flex items-center justify-between py-3 border-b border-border last:border-0">
                          <div className="flex items-center space-x-3">
                            <div className="text-sm font-medium">
                              {new Date(reading.reading_time).toLocaleString()}
                            </div>
                            <Separator orientation="vertical" className="h-4" />
                            <div className="text-lg font-semibold text-primary">
                              {reading.glucose_level} mg/dL
                            </div>
                            <span className={`text-xs px-2 py-1 rounded-full ${status.class}`}>
                              {status.label}
                            </span>
                            <span className="text-xs text-muted-foreground">
                              {reading.meal_timing === 'before_food' ? 'Before Food' : 'After Food'}
                            </span>
                          </div>
                          <div className="flex items-center space-x-3">
                            <div className="text-sm text-muted-foreground">
                              {reading.notes || 'No notes'}
                            </div>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleDeleteReading(reading.id)}
                              className="text-destructive hover:text-destructive"
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </CardContent>
              </Card>
            )}
          </>
        )}
      </main>
    </div>
  );
};

export default Index;

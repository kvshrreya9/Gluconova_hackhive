import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Activity, TrendingUp, TrendingDown, Minus } from 'lucide-react';
import { cn } from '@/lib/utils';

interface GlucoseReadingProps {
  current: number;
  previous: number;
  timestamp: string;
  mealTiming?: string;
  className?: string;
}

export const GlucoseReading = ({ current, previous, timestamp, mealTiming, className }: GlucoseReadingProps) => {
  const trend = current - previous;
  const getTrendIcon = () => {
    if (trend > 5) return TrendingUp;
    if (trend < -5) return TrendingDown;
    return Minus;
  };

  const getTrendColor = () => {
    if (trend > 5) return "text-warning";
    if (trend < -5) return "text-success";
    return "text-muted-foreground";
  };

  const getGlucoseStatus = () => {
    if (current >= 250) return { label: 'Critical', variant: 'destructive' as const };
    if (current >= 200) return { label: 'High', variant: 'secondary' as const };
    
    // Different thresholds based on meal timing
    if (mealTiming === 'before_food') {
      if (current > 100) return { label: 'Elevated', variant: 'outline' as const };
      if (current >= 70) return { label: 'Normal', variant: 'default' as const };
    } else {
      if (current > 140) return { label: 'Elevated', variant: 'outline' as const };
      if (current >= 70) return { label: 'Normal', variant: 'default' as const };
    }
    
    return { label: 'Low', variant: 'secondary' as const };
  };

  const status = getGlucoseStatus();
  const TrendIcon = getTrendIcon();

  return (
    <Card className={cn("relative overflow-hidden", className)}>
      <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-primary to-accent" />
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between">
          <span className="flex items-center gap-2">
            <Activity className="h-5 w-5 text-primary" />
            Current Reading
          </span>
          <Badge variant={status.variant}>{status.label}</Badge>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="flex items-center justify-between">
          <div>
            <div className="text-4xl font-bold text-primary">
              {current}
              <span className="text-lg text-muted-foreground ml-1">mg/dL</span>
            </div>
            <div className="flex items-center gap-2 mt-2">
              <TrendIcon className={cn("h-4 w-4", getTrendColor())} />
              <span className={cn("text-sm", getTrendColor())}>
                {trend > 0 ? '+' : ''}{trend} from last reading
              </span>
            </div>
          </div>
          <div className="text-right">
            <div className="text-sm text-muted-foreground">Last updated</div>
            <div className="text-sm font-medium">{timestamp}</div>
            {mealTiming && (
              <div className="text-xs text-muted-foreground mt-1">
                {mealTiming === 'before_food' ? 'Before Food' : 'After Food'}
              </div>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
};
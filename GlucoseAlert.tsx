import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { AlertTriangle, AlertCircle, CheckCircle } from 'lucide-react';
import { cn } from '@/lib/utils';

interface GlucoseAlertProps {
  glucose: number;
  className?: string;
}

export const GlucoseAlert = ({ glucose, className }: GlucoseAlertProps) => {
  const getAlertType = () => {
    if (glucose >= 250) {
      return {
        type: 'danger',
        icon: AlertCircle,
        title: 'High Alert - Immediate Attention Required',
        description: 'Your glucose level is critically high. Please consult your healthcare provider immediately.',
        bgClass: 'bg-high-warning border-danger',
        textClass: 'text-danger'
      };
    }
    
    if (glucose >= 200) {
      return {
        type: 'warning',
        icon: AlertTriangle,
        title: 'Caution - Elevated Glucose Level',
        description: 'Your glucose level is elevated. Monitor closely and consider adjusting your management plan.',
        bgClass: 'bg-mild-warning border-warning',
        textClass: 'text-warning'
      };
    }
    
    return {
      type: 'normal',
      icon: CheckCircle,
      title: 'Normal Range',
      description: 'Your glucose level is within the normal range. Keep up the good work!',
      bgClass: 'bg-normal-range border-success',
      textClass: 'text-success'
    };
  };

  const alert = getAlertType();
  const Icon = alert.icon;

  if (alert.type === 'normal') {
    return null; // Don't show alert for normal readings
  }

  return (
    <Alert className={cn(alert.bgClass, className)}>
      <Icon className={cn("h-4 w-4", alert.textClass)} />
      <AlertTitle className={alert.textClass}>{alert.title}</AlertTitle>
      <AlertDescription className="text-foreground">
        {alert.description}
      </AlertDescription>
    </Alert>
  );
};
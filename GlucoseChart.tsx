import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine } from 'recharts';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

interface GlucoseReading {
  time: string;
  glucose: number;
}

interface GlucoseChartProps {
  data: GlucoseReading[];
  title: string;
}

export const GlucoseChart = ({ data, title }: GlucoseChartProps) => {
  const getLineColor = (value: number) => {
    if (value >= 250) return "hsl(var(--danger))";
    if (value >= 200) return "hsl(var(--warning))";
    return "hsl(var(--success))";
  };

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      const value = payload[0].value;
      return (
        <div className="bg-card border border-border rounded-lg p-3 shadow-lg">
          <p className="text-sm text-muted-foreground">{label}</p>
          <p className="text-lg font-semibold" style={{ color: getLineColor(value) }}>
            {value} mg/dL
          </p>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="h-full">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data}>
          <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
          <XAxis 
            dataKey="time" 
            stroke="hsl(var(--muted-foreground))"
            fontSize={12}
          />
          <YAxis 
            stroke="hsl(var(--muted-foreground))"
            fontSize={12}
            domain={[60, 300]}
          />
          <Tooltip content={<CustomTooltip />} />
          
          {/* Reference lines for glucose ranges */}
          <ReferenceLine 
            y={70} 
            stroke="hsl(var(--success))" 
            strokeDasharray="5 5" 
            label="Normal Low"
          />
          <ReferenceLine 
            y={140} 
            stroke="hsl(var(--success))" 
            strokeDasharray="5 5" 
            label="Normal High"
          />
          <ReferenceLine 
            y={200} 
            stroke="hsl(var(--warning))" 
            strokeDasharray="5 5" 
            label="Caution"
          />
          <ReferenceLine 
            y={250} 
            stroke="hsl(var(--danger))" 
            strokeDasharray="5 5" 
            label="High Alert"
          />
          
          <Line 
            type="monotone" 
            dataKey="glucose" 
            stroke="hsl(var(--primary))" 
            strokeWidth={3}
            dot={{ fill: "hsl(var(--primary))", strokeWidth: 2, r: 4 }}
            activeDot={{ r: 6, stroke: "hsl(var(--primary))", strokeWidth: 2 }}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
};
-- Add meal timing column to glucose_readings table
ALTER TABLE public.glucose_readings 
ADD COLUMN meal_timing TEXT NOT NULL DEFAULT 'before_food' CHECK (meal_timing IN ('before_food', 'after_food'));

-- Add index for better performance on meal_timing queries
CREATE INDEX idx_glucose_readings_meal_timing ON public.glucose_readings(meal_timing);
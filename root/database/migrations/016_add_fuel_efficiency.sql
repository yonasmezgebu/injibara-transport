-- Add efficiency_kml to fuel_logs
ALTER TABLE fuel_logs ADD COLUMN efficiency_kml DECIMAL(10,2) NULL;

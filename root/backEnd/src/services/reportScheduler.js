const cron = require('node-cron');
const pool = require('../config/database');
const PdfService = require('./pdfService');
const EmailService = require('./emailService');

const ReportScheduler = {
    init: () => {
        console.log('🔄 Initializing Report Scheduler...');

        // Schedule to run every Friday at 5:00 PM (17:00)
        // Cron expression: '0 17 * * 5'
        cron.schedule('0 17 * * 5', async () => {
            console.log('📊 Generating Scheduled Weekly Reports...');
            try {
                // Determine date range (last 7 days)
                const end_date = new Date().toISOString().split('T')[0];
                const start_date = new Date(new Date().setDate(new Date().getDate() - 7)).toISOString().split('T')[0];

                // 1. Fetch Operational Data
                const [trips] = await pool.query(`
                    SELECT 
                        COUNT(*) as total_trips,
                        SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) as completed_trips,
                        SUM(CASE WHEN status = 'cancelled' THEN 1 ELSE 0 END) as cancelled_trips,
                        SUM(CASE WHEN status = 'delayed' THEN 1 ELSE 0 END) as delayed_trips,
                        ROUND(SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) / COUNT(*) * 100, 2) as completion_rate
                    FROM trips
                    WHERE trip_date BETWEEN ? AND ?
                `, [start_date, end_date]);

                const [routeBreakdown] = await pool.query(`
                    SELECT route, COUNT(*) as trip_count
                    FROM trips
                    WHERE trip_date BETWEEN ? AND ?
                    GROUP BY route
                `, [start_date, end_date]);

                const operationalData = {
                    summary: trips[0],
                    route_breakdown: routeBreakdown
                };

                // 2. Fetch Financial Data
                const [fuel] = await pool.query(`
                    SELECT 
                        SUM(cost_etb) as total_fuel_cost, 
                        SUM(liters) as total_liters
                    FROM fuel_logs
                    WHERE log_date BETWEEN ? AND ?
                `, [start_date, end_date]);

                const [maintenance] = await pool.query(`
                    SELECT 
                        SUM(cost_etb) as total_maintenance_cost,
                        COUNT(*) as total_maintenance_activities,
                        type,
                        SUM(cost_etb) as cost_by_type
                    FROM maintenance_records
                    WHERE maintenance_date BETWEEN ? AND ?
                    GROUP BY type
                `, [start_date, end_date]);

                const financialData = {
                    fuel: fuel[0],
                    maintenance: maintenance,
                    total: (Number(fuel[0]?.total_fuel_cost) || 0) + (maintenance.reduce((sum, m) => sum + (Number(m.total_maintenance_cost) || 0), 0))
                };

                // 3. Generate PDFs
                const operationalPdfBuffer = await PdfService.generateReportPdf(operationalData, 'Operational');
                const financialPdfBuffer = await PdfService.generateReportPdf(financialData, 'Financial');

                // 4. Get Admin and Transport Manager Users
                const [admins] = await pool.query(`
                    SELECT email, full_name, role_name 
                    FROM users 
                    WHERE role_name IN ('transport_manager', 'university_admin')
                `);

                // 5. Send Emails
                for (const admin of admins) {
                    if (admin.email) {
                        await EmailService.sendScheduledReportEmail(admin.email, admin.full_name, 'Operational', operationalPdfBuffer);
                        await EmailService.sendScheduledReportEmail(admin.email, admin.full_name, 'Financial', financialPdfBuffer);
                        console.log(`✅ Sent automated reports to ${admin.email}`);
                    }
                }

                console.log('✅ Weekly Reports Generation & Dispatch Complete');

            } catch (error) {
                console.error('❌ Failed to execute scheduled reports:', error);
            }
        }, {
            scheduled: true,
            timezone: "Africa/Addis_Ababa"
        });
    }
};

module.exports = ReportScheduler;

const PDFDocument = require('pdfkit');

const PdfService = {
    generateReportPdf: async (reportData, reportType) => {
        return new Promise((resolve, reject) => {
            try {
                const doc = new PDFDocument({ margin: 50 });
                const buffers = [];

                doc.on('data', buffers.push.bind(buffers));
                doc.on('end', () => {
                    const pdfData = Buffer.concat(buffers);
                    resolve(pdfData);
                });

                // --- Build the PDF Content ---
                
                // Header
                doc.fontSize(20).text('Injibara University Transport System', { align: 'center' });
                doc.moveDown(0.5);
                doc.fontSize(14).text(`${reportType} Report`, { align: 'center' });
                doc.moveDown(2);
                
                doc.fontSize(10).text(`Generated On: ${new Date().toLocaleString()}`, { align: 'right' });
                doc.moveDown(2);

                // Body based on reportType
                if (reportType === 'Operational') {
                    doc.fontSize(14).text('Summary Statistics', { underline: true });
                    doc.moveDown();
                    
                    if (reportData.summary) {
                        doc.fontSize(12).text(`Total Trips: ${reportData.summary.total_trips || 0}`);
                        doc.text(`Completed Trips: ${reportData.summary.completed_trips || 0}`);
                        doc.text(`Cancelled Trips: ${reportData.summary.cancelled_trips || 0}`);
                        doc.text(`Delayed Trips: ${reportData.summary.delayed_trips || 0}`);
                        doc.text(`Completion Rate: ${reportData.summary.completion_rate || 0}%`);
                    } else {
                        doc.text('No operational summary available for this period.');
                    }
                    doc.moveDown(2);
                    
                    doc.fontSize(14).text('Route Breakdown', { underline: true });
                    doc.moveDown();
                    if (reportData.route_breakdown && reportData.route_breakdown.length > 0) {
                        reportData.route_breakdown.forEach(route => {
                            doc.fontSize(12).text(`- ${route.route}: ${route.trip_count} trips`);
                        });
                    } else {
                        doc.text('No route breakdown data.');
                    }
                } 
                else if (reportType === 'Financial') {
                    doc.fontSize(14).text('Summary Expenses', { underline: true });
                    doc.moveDown();
                    
                    doc.fontSize(12).text(`Total Overall Cost: ETB ${(reportData.total || 0).toLocaleString()}`);
                    doc.moveDown();

                    doc.fontSize(14).text('Fuel Costs', { underline: true });
                    doc.moveDown();
                    if (reportData.fuel) {
                        doc.fontSize(12).text(`Total Fuel Cost: ETB ${Number(reportData.fuel.total_fuel_cost || 0).toLocaleString()}`);
                        doc.text(`Total Liters: ${Number(reportData.fuel.total_liters || 0).toLocaleString()} L`);
                    } else {
                        doc.text('No fuel logs found.');
                    }
                    doc.moveDown(2);

                    doc.fontSize(14).text('Maintenance Costs', { underline: true });
                    doc.moveDown();
                    if (reportData.maintenance && reportData.maintenance.length > 0) {
                        reportData.maintenance.forEach(m => {
                            doc.fontSize(12).text(`- ${m.type || 'General'}: ETB ${Number(m.cost_by_type || 0).toLocaleString()} (${m.total_maintenance_activities || 0} activities)`);
                        });
                    } else {
                        doc.text('No maintenance records found.');
                    }
                }

                // Footer
                doc.moveDown(3);
                doc.fontSize(10).fillColor('grey').text('--- End of Report ---', { align: 'center' });

                // Finalize PDF file
                doc.end();
            } catch (error) {
                console.error('PDF Generation failed:', error);
                reject(error);
            }
        });
    }
};

module.exports = PdfService;

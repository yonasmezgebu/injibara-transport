const PDFDocument = require('pdfkit');
const fs = require('fs');
const path = require('path');

const docsDir = path.join(__dirname, '../../frontEnd/public/docs');

if (!fs.existsSync(docsDir)) {
    fs.mkdirSync(docsDir, { recursive: true });
}

const createPDF = (filename, title, content) => {
    const doc = new PDFDocument({ margin: 50 });
    const filePath = path.join(docsDir, filename);
    const stream = fs.createWriteStream(filePath);

    doc.pipe(stream);

    // Header
    doc.fontSize(24).font('Helvetica-Bold').fillColor('#1e293b').text(title, { align: 'center' });
    doc.moveDown();
    doc.moveTo(50, doc.y).lineTo(550, doc.y).strokeColor('#e2e8f0').stroke();
    doc.moveDown(2);

    // Content
    doc.fontSize(12).font('Helvetica').fillColor('#475569');
    
    content.forEach(section => {
        doc.fontSize(16).font('Helvetica-Bold').fillColor('#0ea5e9').text(section.heading);
        doc.moveDown(0.5);
        doc.fontSize(12).font('Helvetica').fillColor('#475569').text(section.body, { align: 'justify' });
        doc.moveDown();
    });

    // Footer
    doc.fontSize(10).fillColor('#94a3b8').text('SUTANA Enterprise Transport System v1.0', 50, doc.page.height - 50, { align: 'center' });

    doc.end();
    console.log(`Generated ${filename}`);
};

// 1. User Manual
createPDF('user_manual.pdf', 'User Manual', [
    { heading: '1. Introduction', body: 'Welcome to the Transport Management System. This manual covers the core functionalities available to regular staff and students.' },
    { heading: '2. Requesting a Trip', body: 'To request a trip, navigate to the "New Trip Request" section from your dashboard. Fill in the required dates, times, and destination details. Your request will be routed to the Transport Manager for approval.' },
    { heading: '3. Driver Feedback', body: 'After a trip is completed, you can provide feedback on the driver\'s performance by visiting the "Feedback" section. This helps maintain high service standards.' }
]);

// 2. Quick Start Guide
createPDF('quick_start_guide.pdf', 'Quick Start Guide', [
    { heading: 'Getting Started', body: '1. Login with your university credentials.\n2. View your personalized dashboard.\n3. Use the top navigation bar to access quick actions.' },
    { heading: 'Profile Settings', body: 'Click on your avatar in the top right corner to view your role and manage your session.' },
    { heading: 'Need Help?', body: 'For technical assistance, contact the University IT support desk.' }
]);

// 3. Administrator Guide
createPDF('admin_guide.pdf', 'Administrator Guide', [
    { heading: '1. System Overview', body: 'The Administrator Guide is intended for Transport Managers, Fleet Officers, and University Admins.' },
    { heading: '2. Role-Based Access Control', body: 'The system strictly enforces RBAC. Ensure users are assigned the correct roles during registration. Fleet officers cannot approve their own fuel or maintenance records.' },
    { heading: '3. Generating Reports', body: 'Reports are generated automatically every Friday at 5:00 PM via the background CRON scheduler, and sent as PDF attachments to the designated administrator emails.' }
]);

console.log('All documents generated successfully in public/docs/');

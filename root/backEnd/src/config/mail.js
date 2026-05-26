const nodemailer = require('nodemailer');
const net = require('net');
const dotenv = require('dotenv');

dotenv.config();

// Quick check: can we reach Gmail SMTP before wasting time on timeouts?
const isSmtpReachable = () => {
    return new Promise((resolve) => {
        const socket = net.createConnection({
            host: process.env.SMTP_HOST || 'smtp.gmail.com',
            port: parseInt(process.env.SMTP_PORT) || 587,
            timeout: 3000
        });
        socket.once('connect', () => { socket.destroy(); resolve(true); });
        socket.once('timeout', () => { socket.destroy(); resolve(false); });
        socket.once('error', () => { socket.destroy(); resolve(false); });
    });
};

// Create a fresh transporter each time (prevents stale connection timeout)
const createTransporter = () => {
    return nodemailer.createTransport({
        host: process.env.SMTP_HOST || 'smtp.gmail.com',
        port: parseInt(process.env.SMTP_PORT) || 587,
        secure: process.env.SMTP_SECURE === 'true',
        auth: {
            user: process.env.SMTP_USER,
            pass: process.env.SMTP_PASS
        },
        tls: {
            rejectUnauthorized: false
        },
        connectionTimeout: 5000,
        greetingTimeout: 5000,
        socketTimeout: 5000
    });
};

// Send email (with connectivity pre-check)
const sendEmail = async (to, subject, html, from = null, attachments = []) => {
    // Fast-fail if SMTP is unreachable (no internet)
    const reachable = await isSmtpReachable();
    if (!reachable) {
        console.warn('⚠️  SMTP unreachable (no internet) — email skipped:', Array.isArray(to) ? to.join(', ') : to);
        return { success: false, error: 'SMTP server unreachable (no internet connection)' };
    }

    try {
        const transporter = createTransporter();
        const mailOptions = {
            from: from || `"Injibara Transport System" <${process.env.SMTP_USER}>`,
            to: Array.isArray(to) ? to.join(', ') : to,
            subject,
            html,
            attachments
        };

        const info = await transporter.sendMail(mailOptions);
        console.log(`📧 Email sent to ${Array.isArray(to) ? to.join(', ') : to}: ${info.messageId}`);
        return { success: true, messageId: info.messageId };
    } catch (error) {
        console.error('Email sending failed:', error.message);
        return { success: false, error: error.message };
    }
};

// Send welcome email to new user with their actual credentials
const sendWelcomeEmail = async (email, name, role, password = 'Default@123') => {
    const roleLabel = role.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
    const loginUrl = process.env.FRONTEND_URL || 'http://localhost:5173';
    const subject = '🎉 Welcome to Injibara University Transport System – Your Login Credentials';
    const html = `
        <div style="font-family: 'Segoe UI', Arial, sans-serif; max-width: 620px; margin: 0 auto; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 24px rgba(0,0,0,0.10);">
            <!-- Header -->
            <div style="background: linear-gradient(135deg, #1a56db 0%, #0e9f6e 100%); padding: 36px 28px; text-align: center;">
                <h1 style="color: #fff; margin: 0; font-size: 26px; font-weight: 800; letter-spacing: -0.5px;">🚌 Injibara Transport System</h1>
                <p style="color: rgba(255,255,255,0.85); margin: 8px 0 0; font-size: 14px;">Injibara University — Official Transport Platform</p>
            </div>

            <!-- Body -->
            <div style="padding: 32px 28px; background: #ffffff;">
                <h2 style="color: #111827; font-size: 22px; margin-top: 0;">Welcome, ${name}! 👋</h2>
                <p style="color: #374151; font-size: 15px; line-height: 1.7;">
                    Your account has been created and is now <strong style="color: #0e9f6e;">active</strong>.
                    You have been assigned the role of <strong style="color: #1a56db;">${roleLabel}</strong>.
                    Please find your login credentials below.
                </p>

                <!-- Credentials Box -->
                <div style="background: #f0f9ff; border: 1.5px solid #bae6fd; border-radius: 10px; padding: 24px 20px; margin: 24px 0;">
                    <h3 style="margin: 0 0 16px; color: #0369a1; font-size: 15px; text-transform: uppercase; letter-spacing: 0.05em;">🔐 Your Login Credentials</h3>
                    <table style="width: 100%; border-collapse: collapse;">
                        <tr>
                            <td style="padding: 10px 0; color: #64748b; font-weight: 600; width: 40%;">📧 Email</td>
                            <td style="padding: 10px 0; color: #0f172a; font-weight: 700;">${email}</td>
                        </tr>
                        <tr>
                            <td style="padding: 10px 0; color: #64748b; font-weight: 600;">🔑 Password</td>
                            <td style="padding: 10px 0;">
                                <code style="background: #0f172a; color: #38bdf8; padding: 6px 14px; border-radius: 6px; font-size: 16px; font-weight: 700; letter-spacing: 1px;">${password}</code>
                            </td>
                        </tr>
                        <tr>
                            <td style="padding: 10px 0; color: #64748b; font-weight: 600;">👤 Role</td>
                            <td style="padding: 10px 0; color: #0f172a; font-weight: 700;">${roleLabel}</td>
                        </tr>
                    </table>
                </div>

                <!-- Warning -->
                <div style="background: #fffbeb; border-left: 4px solid #f59e0b; padding: 14px 16px; border-radius: 4px; margin: 20px 0;">
                    <p style="margin: 0; color: #92400e; font-size: 14px;">⚠️ <strong>Important:</strong> Please change your password immediately after your first login for security purposes.</p>
                </div>

                <!-- Login Button -->
                <div style="text-align: center; margin: 28px 0 8px;">
                    <a href="${loginUrl}/login" style="display: inline-block; background: linear-gradient(135deg, #1a56db, #0e9f6e); color: #ffffff; text-decoration: none; padding: 14px 36px; border-radius: 8px; font-size: 16px; font-weight: 700; letter-spacing: 0.5px;">
                        🚀 Login Now
                    </a>
                </div>
                <p style="text-align: center; color: #94a3b8; font-size: 13px; margin-top: 8px;">Or visit: <a href="${loginUrl}/login" style="color: #1a56db;">${loginUrl}/login</a></p>
            </div>

            <!-- Footer -->
            <div style="background: #f8fafc; padding: 18px 28px; text-align: center; border-top: 1px solid #e2e8f0;">
                <p style="margin: 0; font-size: 12px; color: #94a3b8;">Injibara University Transport Office &nbsp;|&nbsp; This is an automated message, please do not reply.</p>
            </div>
        </div>
    `;
    return await sendEmail(email, subject, html);
};


// Send password reset email
const sendResetPasswordEmail = async (email, name, resetToken) => {
    const resetUrl = `${process.env.FRONTEND_URL || 'http://localhost:5173'}/reset-password?token=${resetToken}`;
    const subject = 'Password Reset Request';
    const html = `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h2 style="color: #1a56db;">Password Reset Request</h2>
            <p>Dear ${name},</p>
            <p>You requested to reset your password. Click the link below to set a new password:</p>
            <p><a href="${resetUrl}" style="background: #1a56db; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px;">Reset Password</a></p>
            <p>This link will expire in 1 hour.</p>
            <p>If you didn't request this, please ignore this email.</p>
            <hr>
            <p style="font-size: 12px; color: #666;">Injibara University Transport Office</p>
        </div>
    `;
    return await sendEmail(email, subject, html);
};

// Send trip notification
const sendTripNotification = async (email, name, tripDetails) => {
    const subject = `Trip Update: ${tripDetails.route}`;
    const html = `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h2 style="color: #1a56db;">Trip Schedule Update</h2>
            <p>Dear ${name},</p>
            <p>A trip has been scheduled/updated:</p>
            <table style="width: 100%; border-collapse: collapse;">
                <tr><td style="padding: 8px; background: #f3f4f6;"><strong>Date:</strong></td><td style="padding: 8px;">${tripDetails.date}</td></tr>
                <tr><td style="padding: 8px; background: #f3f4f6;"><strong>Time:</strong></td><td style="padding: 8px;">${tripDetails.time}</td></tr>
                <tr><td style="padding: 8px; background: #f3f4f6;"><strong>Route:</strong></td><td style="padding: 8px;">${tripDetails.route}</td></tr>
                <tr><td style="padding: 8px; background: #f3f4f6;"><strong>Driver:</strong></td><td style="padding: 8px;">${tripDetails.driver || 'TBA'}</td></tr>
                <tr><td style="padding: 8px; background: #f3f4f6;"><strong>Vehicle:</strong></td><td style="padding: 8px;">${tripDetails.vehicle || 'TBA'}</td></tr>
            </table>
            <hr>
            <p style="font-size: 12px; color: #666;">Injibara University Transport Office</p>
        </div>
    `;
    return await sendEmail(email, subject, html);
};

// Send request approval notification
const sendRequestApprovalNotification = async (email, name, requestDetails, status, reason = null) => {
    const subject = `Transport Request ${status.toUpperCase()}`;
    const html = `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h2 style="color: ${status === 'approved' ? '#0e9f6e' : '#e02424'};">Request ${status.toUpperCase()}</h2>
            <p>Dear ${name},</p>
            <p>Your transport request has been ${status}.</p>
            <p><strong>Request Details:</strong></p>
            <ul>
                <li>Date: ${requestDetails.date}</li>
                <li>Time: ${requestDetails.time}</li>
                <li>Destination: ${requestDetails.destination}</li>
                <li>Passengers: ${requestDetails.passengerCount}</li>
            </ul>
            ${reason ? `<p><strong>Reason for rejection:</strong> ${reason}</p>` : ''}
            <hr>
            <p style="font-size: 12px; color: #666;">Injibara University Transport Office</p>
        </div>
    `;
    return await sendEmail(email, subject, html);
};

// ========== Driver Assignment Email (sent to the assigned driver) ==========
const sendDriverAssignmentEmail = async (email, driverName, tripDetails) => {
    const subject = `🚌 New Trip Assignment – ${tripDetails.route}`;
    const html = `
        <div style="font-family: 'Segoe UI', Arial, sans-serif; max-width: 620px; margin: 0 auto; border: 1px solid #e5e7eb; border-radius: 10px; overflow: hidden;">
            <div style="background: linear-gradient(135deg, #1a56db, #0e9f6e); padding: 28px 24px; text-align: center;">
                <h1 style="color: #fff; margin: 0; font-size: 22px;">🚌 New Trip Assignment</h1>
                <p style="color: #d1fae5; margin: 6px 0 0;">Injibara University Transport System</p>
            </div>
            <div style="padding: 28px 24px; background: #fff;">
                <p style="font-size: 16px; color: #111827;">Dear <strong>${driverName}</strong>,</p>
                <p style="color: #374151;">You have been <strong style="color: #1a56db;">assigned</strong> to a new trip. Please review the details below and confirm your assignment in the system.</p>

                <table style="width: 100%; border-collapse: collapse; margin: 20px 0; border-radius: 8px; overflow: hidden;">
                    <tr style="background: #eff6ff;"><td style="padding: 12px 16px; font-weight: 600; color: #1e40af; width: 35%;">📅 Date</td><td style="padding: 12px 16px; color: #111827;">${tripDetails.date}</td></tr>
                    <tr style="background: #f9fafb;"><td style="padding: 12px 16px; font-weight: 600; color: #1e40af;">⏰ Time</td><td style="padding: 12px 16px; color: #111827;">${tripDetails.time}</td></tr>
                    <tr style="background: #eff6ff;"><td style="padding: 12px 16px; font-weight: 600; color: #1e40af;">🗺️ Route</td><td style="padding: 12px 16px; color: #111827;">${tripDetails.route}</td></tr>
                    <tr style="background: #f9fafb;"><td style="padding: 12px 16px; font-weight: 600; color: #1e40af;">🚗 Vehicle</td><td style="padding: 12px 16px; color: #111827;">${tripDetails.vehicle || 'TBA'}</td></tr>
                    <tr style="background: #eff6ff;"><td style="padding: 12px 16px; font-weight: 600; color: #1e40af;">🎯 Purpose</td><td style="padding: 12px 16px; color: #111827;">${tripDetails.purpose || 'N/A'}</td></tr>
                    <tr style="background: #f9fafb;"><td style="padding: 12px 16px; font-weight: 600; color: #1e40af;">👥 Passengers</td><td style="padding: 12px 16px; color: #111827;">${tripDetails.passengers || 'N/A'}</td></tr>
                </table>

                <div style="background: #fef3c7; border-left: 4px solid #f59e0b; padding: 14px 16px; border-radius: 4px; margin: 20px 0;">
                    <p style="margin: 0; color: #92400e;">⚠️ <strong>Action Required:</strong> Please log in to the system and <strong>Accept or Decline</strong> this assignment at your earliest convenience.</p>
                </div>

                <p style="color: #6b7280; font-size: 13px;">If you have any questions, contact the Transport Office directly.</p>
            </div>
            <div style="background: #f3f4f6; padding: 16px 24px; text-align: center;">
                <p style="margin: 0; font-size: 12px; color: #9ca3af;">Injibara University Transport Office &nbsp;|&nbsp; This is an automated notification</p>
            </div>
        </div>
    `;
    return await sendEmail(email, subject, html);
};

// ========== Staff Trip Notice Email (sent to ALL staff) ==========
const sendStaffTripNoticeEmail = async (email, staffName, tripDetails, eventType = 'SCHEDULED') => {
    const isCancel = eventType === 'CANCELLED';
    const headerColor = isCancel ? '#e02424' : '#1a56db';
    const headerText = isCancel ? '❌ Trip Cancelled' : '📋 New Trip Scheduled';
    const subject = isCancel
        ? `❌ Trip Cancelled – ${tripDetails.route}`
        : `📋 New Trip Scheduled – ${tripDetails.route}`;
    const html = `
        <div style="font-family: 'Segoe UI', Arial, sans-serif; max-width: 620px; margin: 0 auto; border: 1px solid #e5e7eb; border-radius: 10px; overflow: hidden;">
            <div style="background: ${headerColor}; padding: 28px 24px; text-align: center;">
                <h1 style="color: #fff; margin: 0; font-size: 22px;">${headerText}</h1>
                <p style="color: rgba(255,255,255,0.8); margin: 6px 0 0;">Injibara University Transport System</p>
            </div>
            <div style="padding: 28px 24px; background: #fff;">
                <p style="font-size: 16px; color: #111827;">Dear <strong>${staffName}</strong>,</p>
                <p style="color: #374151;">This is to inform you that a trip has been <strong>${eventType.toLowerCase()}</strong>. Please see the details below:</p>

                <table style="width: 100%; border-collapse: collapse; margin: 20px 0; border-radius: 8px; overflow: hidden;">
                    <tr style="background: #eff6ff;"><td style="padding: 12px 16px; font-weight: 600; color: #1e40af; width: 35%;">📅 Date</td><td style="padding: 12px 16px; color: #111827;">${tripDetails.date}</td></tr>
                    <tr style="background: #f9fafb;"><td style="padding: 12px 16px; font-weight: 600; color: #1e40af;">⏰ Time</td><td style="padding: 12px 16px; color: #111827;">${tripDetails.time}</td></tr>
                    <tr style="background: #eff6ff;"><td style="padding: 12px 16px; font-weight: 600; color: #1e40af;">🗺️ Route</td><td style="padding: 12px 16px; color: #111827;">${tripDetails.route}</td></tr>
                    <tr style="background: #f9fafb;"><td style="padding: 12px 16px; font-weight: 600; color: #1e40af;">👤 Driver</td><td style="padding: 12px 16px; color: #111827;">${tripDetails.driver || 'TBA'}</td></tr>
                    <tr style="background: #eff6ff;"><td style="padding: 12px 16px; font-weight: 600; color: #1e40af;">🚗 Vehicle</td><td style="padding: 12px 16px; color: #111827;">${tripDetails.vehicle || 'TBA'}</td></tr>
                    ${tripDetails.cancelReason ? `<tr style="background: #fef2f2;"><td style="padding: 12px 16px; font-weight: 600; color: #991b1b;">📝 Reason</td><td style="padding: 12px 16px; color: #991b1b;">${tripDetails.cancelReason}</td></tr>` : ''}
                </table>

                <p style="color: #6b7280; font-size: 13px;">Log in to the transport system to view full details.</p>
            </div>
            <div style="background: #f3f4f6; padding: 16px 24px; text-align: center;">
                <p style="margin: 0; font-size: 12px; color: #9ca3af;">Injibara University Transport Office &nbsp;|&nbsp; This is an automated notification</p>
            </div>
        </div>
    `;
    return await sendEmail(email, subject, html);
};

// ========== NEW FUNCTION: Send Two-Factor Authentication Code ==========
const sendTwoFactorCode = async (email, name, code) => {
    const subject = 'Your Two-Factor Authentication Code';
    const html = `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h2 style="color: #1a56db;">Two-Factor Authentication</h2>
            <p>Dear ${name},</p>
            <p>Your verification code is:</p>
            <div style="background: #f3f4f6; padding: 20px; text-align: center; font-size: 32px; letter-spacing: 5px; font-weight: bold; border-radius: 10px;">
                ${code}
            </div>
            <p>This code will expire in 10 minutes.</p>
            <p>If you didn't request this code, please ignore this email.</p>
            <hr>
            <p style="font-size: 12px; color: #666;">Injibara University Transport Office</p>
        </div>
    `;
    return await sendEmail(email, subject, html);
};

// Test email configuration
const testEmailConfig = async () => {
    try {
        await createTransporter().verify();
        console.log('✅ Email configuration is valid');
        return true;
    } catch (error) {
        console.error('❌ Email configuration failed:', error.message);
        return false;
    }
};

module.exports = {
    sendEmail,
    sendWelcomeEmail,
    sendResetPasswordEmail,
    sendTripNotification,
    sendDriverAssignmentEmail,
    sendStaffTripNoticeEmail,
    sendRequestApprovalNotification,
    sendTwoFactorCode,
    testEmailConfig
};
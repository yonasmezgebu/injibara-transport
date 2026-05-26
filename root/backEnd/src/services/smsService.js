const {
    sendSMS,
    sendBulkSMS,
    sendTripAlert,
    sendDriverAssignmentSMS,
    sendStaffTripNoticeSMS,
    sendTripCancellationSMS,
    sendDriverScheduleSMS,
    sendMaintenanceAlert,
    formatPhoneNumber
} = require('../config/sms');

const SmsService = {
    // Send single SMS
    send: async (phoneNumber, message) => {
        try {
            return await sendSMS(phoneNumber, message);
        } catch (error) {
            console.error('SMS sending failed:', error);
            return { success: false, error: error.message };
        }
    },

    // Send bulk SMS to multiple numbers
    sendBulk: async (phoneNumbers, message) => {
        try {
            return await sendBulkSMS(phoneNumbers, message);
        } catch (error) {
            console.error('Bulk SMS failed:', error);
            return { success: false, error: error.message };
        }
    },

    // Send trip alert SMS
    sendTripAlert: async (phoneNumber, tripDetails) => {
        try {
            return await sendTripAlert(phoneNumber, tripDetails);
        } catch (error) {
            console.error('Trip alert SMS failed:', error);
            return { success: false, error: error.message };
        }
    },

    // Send assignment SMS directly to the assigned driver
    sendDriverAssignment: async (phoneNumber, driverName, tripDetails) => {
        try {
            return await sendDriverAssignmentSMS(phoneNumber, driverName, tripDetails);
        } catch (error) {
            console.error('Driver assignment SMS failed:', error);
            return { success: false, error: error.message };
        }
    },

    // Send trip notice SMS to all staff
    sendStaffTripNotice: async (phoneNumbers, tripDetails, eventType = 'SCHEDULED') => {
        try {
            const validPhones = phoneNumbers.filter(p => formatPhoneNumber(p));
            const results = [];
            for (const phone of validPhones) {
                const result = await sendStaffTripNoticeSMS(phone, tripDetails, eventType);
                results.push({ phone, ...result });
                await new Promise(resolve => setTimeout(resolve, 300));
            }
            return results;
        } catch (error) {
            console.error('Staff trip notice SMS failed:', error);
            return { success: false, error: error.message };
        }
    },

    // Send cancellation SMS
    sendCancellation: async (phoneNumbers, tripDetails, reason) => {
        try {
            const validPhones = phoneNumbers.filter(p => formatPhoneNumber(p));
            const results = [];
            for (const phone of validPhones) {
                const result = await sendTripCancellationSMS(phone, tripDetails, reason);
                results.push({ phone, ...result });
                await new Promise(resolve => setTimeout(resolve, 300));
            }
            return results;
        } catch (error) {
            console.error('Cancellation SMS failed:', error);
            return { success: false, error: error.message };
        }
    },

    // Send bulk trip alerts
    sendBulkTripAlerts: async (recipients, tripDetails) => {
        const phoneNumbers = recipients.map(r => r.phone).filter(p => p);
        const message = `[Injibara Transport] TRIP ${tripDetails.status?.toUpperCase() || 'UPDATE'}: ${tripDetails.route} at ${tripDetails.time} on ${tripDetails.date}. - Transport Office`;
        return await sendBulkSMS(phoneNumbers, message);
    },

    // Send driver schedule SMS
    sendDriverSchedule: async (phoneNumber, tripDetails) => {
        try {
            return await sendDriverScheduleSMS(phoneNumber, tripDetails);
        } catch (error) {
            console.error('Driver schedule SMS failed:', error);
            return { success: false, error: error.message };
        }
    },

    // Send maintenance alert SMS
    sendMaintenanceAlert: async (phoneNumber, vehicleDetails) => {
        try {
            return await sendMaintenanceAlert(phoneNumber, vehicleDetails);
        } catch (error) {
            console.error('Maintenance alert SMS failed:', error);
            return { success: false, error: error.message };
        }
    },

    // Send request approval SMS
    sendRequestApproval: async (phoneNumber, requestDetails, status) => {
        try {
            const message = `[Injibara Transport] Your request has been ${status.toUpperCase()}: ${requestDetails.destination} on ${requestDetails.date} at ${requestDetails.time}.`;
            return await sendSMS(phoneNumber, message);
        } catch (error) {
            console.error('Request approval SMS failed:', error);
            return { success: false, error: error.message };
        }
    },

    // Send incident report SMS
    sendIncidentAlert: async (phoneNumber, incidentDetails) => {
        try {
            const message = `[Injibara Transport] INCIDENT REPORTED: ${incidentDetails.type} at ${incidentDetails.location} on ${incidentDetails.date}. Check system for details.`;
            return await sendSMS(phoneNumber, message);
        } catch (error) {
            console.error('Incident alert SMS failed:', error);
            return { success: false, error: error.message };
        }
    },

    // Send driver hour warning SMS
    sendHourWarning: async (phoneNumber, driverName, currentHours) => {
        try {
            const message = `[Injibara Transport] WARNING: Driver ${driverName} has logged ${currentHours}/48 weekly hours. - Transport Office`;
            return await sendSMS(phoneNumber, message);
        } catch (error) {
            console.error('Hour warning SMS failed:', error);
            return { success: false, error: error.message };
        }
    },

    // Format phone number helper
    formatPhone: (phoneNumber) => formatPhoneNumber(phoneNumber),

    // Validate phone number
    isValidPhone: (phoneNumber) => formatPhoneNumber(phoneNumber) !== null,

    // Send test SMS
    sendTestSms: async (phoneNumber) => {
        const message = `[Injibara Transport] Test SMS at ${new Date().toLocaleString()}. System working correctly.`;
        return await sendSMS(phoneNumber, message);
    }
};

module.exports = SmsService;
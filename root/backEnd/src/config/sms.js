const axios = require('axios');
const dotenv = require('dotenv');

dotenv.config();

// ─── Afromessage Configuration ────────────────────────────────────────────────
const AFROMESSAGE_CONFIG = {
    apiKey: process.env.AFROMESSAGE_API_KEY,
    senderName: process.env.AFROMESSAGE_SENDER_NAME || 'InjibaraTransport',
    baseUrl: 'https://api.afromessage.com/api/send'
};

// ─── Format Ethiopian Phone Number ────────────────────────────────────────────
const formatPhoneNumber = (phone) => {
    if (!phone) return null;

    let cleaned = phone.toString().replace(/\D/g, '');

    // Handle various Ethiopian formats → always return 251XXXXXXXXX
    if (cleaned.length === 9 && cleaned.startsWith('9')) {
        return `251${cleaned}`;
    } else if (cleaned.length === 10 && cleaned.startsWith('09')) {
        return `251${cleaned.substring(1)}`;
    } else if (cleaned.length === 12 && cleaned.startsWith('251')) {
        return cleaned;
    } else if (cleaned.length === 13 && cleaned.startsWith('0251')) {
        return cleaned.substring(1);
    }

    return null;
};

// ─── Core Send SMS via Afromessage ────────────────────────────────────────────
const sendSMS = async (phoneNumber, message, retryCount = 0) => {
    const formattedNumber = formatPhoneNumber(phoneNumber);
    if (!formattedNumber) {
        console.warn(`[SMS] Invalid phone number skipped: ${phoneNumber}`);
        return { success: false, error: 'Invalid phone number' };
    }

    if (!AFROMESSAGE_CONFIG.apiKey) {
        console.warn(`[SMS MOCK] To: ${formattedNumber} | Msg: ${message.substring(0, 60)}...`);
        return { success: true, messageId: `mock_${Date.now()}` };
    }

    try {
        const response = await axios.get(AFROMESSAGE_CONFIG.baseUrl, {
            params: {
                from: AFROMESSAGE_CONFIG.senderName,
                sender: AFROMESSAGE_CONFIG.senderName,
                to: formattedNumber,
                message: message,
                callback: ''
            },
            headers: {
                'Authorization': `Bearer ${AFROMESSAGE_CONFIG.apiKey}`,
                'Content-Type': 'application/json'
            },
            timeout: 15000
        });

        const data = response.data;
        if (data && (data.acknowledge === 'success' || response.status === 200)) {
            console.log(`✅ [SMS] Sent to ${formattedNumber}: ${message.substring(0, 50)}...`);
            return { success: true, messageId: data.message?.id || `sms_${Date.now()}` };
        } else {
            throw new Error(`Afromessage responded: ${JSON.stringify(data)}`);
        }
    } catch (error) {
        console.error(`❌ [SMS] Failed (attempt ${retryCount + 1}) to ${formattedNumber}: ${error.message}`);

        if (retryCount < 2) {
            const delay = Math.pow(2, retryCount) * 1500;
            await new Promise(resolve => setTimeout(resolve, delay));
            return sendSMS(phoneNumber, message, retryCount + 1);
        }

        return { success: false, error: error.message };
    }
};

// ─── Bulk SMS (parallel with rate-limit delay) ────────────────────────────────
const sendBulkSMS = async (phoneNumbers, message) => {
    const results = [];
    for (const phone of phoneNumbers) {
        const result = await sendSMS(phone, message);
        results.push({ phone, ...result });
        await new Promise(resolve => setTimeout(resolve, 300)); // gentle rate limiting
    }
    return results;
};

// ─── Pre-built Message Templates ──────────────────────────────────────────────

const sendTripAlert = async (phoneNumber, tripDetails) => {
    const message = `[Injibara Transport] TRIP ALERT: ${tripDetails.route} | Date: ${tripDetails.date} ${tripDetails.time} | Status: ${tripDetails.status.toUpperCase()}. Check system for details.`;
    return await sendSMS(phoneNumber, message);
};

const sendDriverAssignmentSMS = async (phoneNumber, driverName, tripDetails) => {
    const message = `[Injibara Transport] Dear ${driverName}, you have been ASSIGNED a trip:\nRoute: ${tripDetails.route}\nDate: ${tripDetails.date} at ${tripDetails.time}\nVehicle: ${tripDetails.vehicle}\nPlease confirm in the system.`;
    return await sendSMS(phoneNumber, message);
};

const sendStaffTripNoticeSMS = async (phoneNumber, tripDetails, eventType) => {
    const message = `[Injibara Transport] NEW TRIP ${eventType.toUpperCase()}: ${tripDetails.route} on ${tripDetails.date} at ${tripDetails.time}. Driver: ${tripDetails.driver || 'TBA'}. Vehicle: ${tripDetails.vehicle || 'TBA'}.`;
    return await sendSMS(phoneNumber, message);
};

const sendTripCancellationSMS = async (phoneNumber, tripDetails, reason) => {
    const message = `[Injibara Transport] TRIP CANCELLED: ${tripDetails.route} on ${tripDetails.date} at ${tripDetails.time}. Reason: ${reason}`;
    return await sendSMS(phoneNumber, message);
};

const sendDriverScheduleSMS = async (phoneNumber, tripDetails) => {
    const message = `[Injibara Transport] Schedule Update: ${tripDetails.route} on ${tripDetails.date} at ${tripDetails.time}. Vehicle: ${tripDetails.vehicle}. - Transport Office`;
    return await sendSMS(phoneNumber, message);
};

const sendMaintenanceAlert = async (phoneNumber, vehicleDetails) => {
    const message = `[Injibara Transport] MAINTENANCE ALERT: Vehicle ${vehicleDetails.registration} needs service by ${vehicleDetails.dueDate}. - Fleet Office`;
    return await sendSMS(phoneNumber, message);
};

const testSMSConfig = async (testPhoneNumber) => {
    const testMessage = `[Injibara Transport] Test SMS sent at ${new Date().toLocaleString()}`;
    const result = await sendSMS(testPhoneNumber, testMessage);
    if (result.success) {
        console.log('✅ SMS configuration is working (Afromessage)');
    } else {
        console.error('❌ SMS test failed:', result.error);
    }
    return result;
};

module.exports = {
    sendSMS,
    sendBulkSMS,
    sendTripAlert,
    sendDriverAssignmentSMS,
    sendStaffTripNoticeSMS,
    sendTripCancellationSMS,
    sendDriverScheduleSMS,
    sendMaintenanceAlert,
    formatPhoneNumber,
    testSMSConfig
};
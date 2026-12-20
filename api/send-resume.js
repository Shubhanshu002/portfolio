const EMAILJS_ENDPOINT = 'https://api.emailjs.com/api/v1.0/email/send';

const CONFIG = {
    serviceId: process.env.EMAILJS_SERVICE_ID || 'service_qoopvn8',
    publicKey: process.env.EMAILJS_PUBLIC_KEY || 'DtScOq1RFI6o51sc7',
    privateKey: process.env.EMAILJS_PRIVATE_KEY || '',
    templateId: process.env.EMAILJS_TEMPLATE_ID || 'template_lg5z8t6',
    ownerTemplateId: process.env.EMAILJS_OWNER_TEMPLATE_ID || 'template_q8phv9g',
    resumeLink:
        process.env.RESUME_LINK ||
        'https://drive.google.com/file/d/1ovDAv7EO3Tn-gm-34owrcMJdQbHySbBg/view?usp=drivesdk',
};

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

async function sendEmail(templateId, templateParams) {
    const payload = {
        service_id: CONFIG.serviceId,
        template_id: templateId,
        user_id: CONFIG.publicKey,
        template_params: templateParams,
    };

    if (CONFIG.privateKey) {
        payload.accessToken = CONFIG.privateKey;
    }

    const response = await fetch(EMAILJS_ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
    });

    if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`EmailJS error (${response.status}): ${errorText}`);
    }
}

module.exports = async function handler(req, res) {
    if (req.method !== 'POST') {
        res.setHeader('Allow', 'POST');
        return res.status(405).json({ error: 'Method not allowed' });
    }

    try {
        const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body || {};
        const name = typeof body.name === 'string' ? body.name.trim() : '';
        const email = typeof body.email === 'string' ? body.email.trim() : '';
        const purpose =
            typeof body.purpose === 'string' && body.purpose.trim()
                ? body.purpose.trim()
                : 'Not specified';

        if (name.length < 2) {
            return res.status(400).json({ error: 'Please provide a valid name.' });
        }
        if (!EMAIL_REGEX.test(email)) {
            return res.status(400).json({ error: 'Please provide a valid email address.' });
        }

        const now = new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' });

        await sendEmail(CONFIG.templateId, {
            user_name: name,
            email,
            from_name: 'Shubhanshu Mohan',
            resume_link: CONFIG.resumeLink,
            purpose,
        });

        try {
            await sendEmail(CONFIG.ownerTemplateId, {
                user_name: name,
                email,
                purpose,
                time: now,
            });
        } catch (ownerErr) {
            console.error('Owner notification failed:', ownerErr.message);
        }

        return res.status(200).json({ success: true });
    } catch (err) {
        console.error('send-resume error:', err);
        return res.status(500).json({ error: err.message || 'Failed to send resume.' });
    }
};


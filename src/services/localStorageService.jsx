// Keys for localStorage
const STORAGE_KEYS = {
    REPORTS: 'speakup_reports',
    DRAFTS: 'speakup_drafts',
    USER_ID: 'speakup_user_id'
};

// Generate unique ID
const generateId = () => {
    return Date.now() + '-' + Math.random().toString(36).substr(2, 9);
};

// Get current user from auth (or create mock user)
export const getCurrentUser = () => {
    // Try to get from localStorage first
    let userId = localStorage.getItem(STORAGE_KEYS.USER_ID);

    if (!userId) {
        // Create a mock user for presentation
        userId = generateId();
        localStorage.setItem(STORAGE_KEYS.USER_ID, userId);
    }

    return {
        id: userId,
        email: localStorage.getItem('speakup_user_email') || 'presentation@speakup.edu'
    };
};

// Set user email (for presentation demo)
export const setUserEmail = (email) => {
    localStorage.setItem('speakup_user_email', email);
};

// Get all reports
export const getReports = () => {
    const reports = localStorage.getItem(STORAGE_KEYS.REPORTS);
    return reports ? JSON.parse(reports) : [];
};

// Save a new report
export const saveReport = (reportData) => {
    const reports = getReports();
    const user = getCurrentUser();

    const newReport = {
        id: generateId(),
        user_id: user.id,
        author_email: user.email,
        recipient: reportData.recipient,
        subject: reportData.subject,
        message: reportData.message,
        icon: reportData.icon || '📝',
        status: 'submitted',
        allow_sharing: false,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        messages: [
            {
                id: generateId(),
                report_id: null, // Will be set after report is saved
                sender_email: user.email,
                sender_type: 'user',
                message: reportData.message,
                created_at: new Date().toISOString()
            },
            {
                id: generateId(),
                report_id: null,
                sender_email: 'system@speakup.com',
                sender_type: 'system',
                message: '✅ Your report has been submitted. The team will review it shortly.',
                icon: '✅',
                created_at: new Date().toISOString()
            }
        ]
    };

    // Set the report_id for messages
    newReport.messages = newReport.messages.map(msg => ({
        ...msg,
        report_id: newReport.id
    }));

    reports.push(newReport);
    localStorage.setItem(STORAGE_KEYS.REPORTS, JSON.stringify(reports));

    return newReport;
};

// Get a single report by ID
export const getReportById = (reportId) => {
    const reports = getReports();
    return reports.find(r => r.id === reportId);
};

// Add a message to a report
export const addMessageToReport = (reportId, message, senderType = 'user') => {
    const reports = getReports();
    const reportIndex = reports.findIndex(r => r.id === reportId);

    if (reportIndex === -1) return null;

    const user = getCurrentUser();
    const newMessage = {
        id: generateId(),
        report_id: reportId,
        sender_email: senderType === 'system' ? 'system@speakup.com' : user.email,
        sender_type: senderType,
        message: message,
        created_at: new Date().toISOString()
    };

    if (!reports[reportIndex].messages) {
        reports[reportIndex].messages = [];
    }

    reports[reportIndex].messages.push(newMessage);
    reports[reportIndex].updated_at = new Date().toISOString();

    localStorage.setItem(STORAGE_KEYS.REPORTS, JSON.stringify(reports));

    return newMessage;
};

// Update report status
export const updateReportStatus = (reportId, newStatus) => {
    const reports = getReports();
    const reportIndex = reports.findIndex(r => r.id === reportId);

    if (reportIndex === -1) return null;

    reports[reportIndex].status = newStatus;
    reports[reportIndex].updated_at = new Date().toISOString();

    localStorage.setItem(STORAGE_KEYS.REPORTS, JSON.stringify(reports));

    // Add system message about status change
    addMessageToReport(reportId, `Report status changed to: ${newStatus.replace('_', ' ')}`, 'system');

    return reports[reportIndex];
};

// Toggle sharing on a report
export const toggleReportSharing = (reportId, allowSharing) => {
    const reports = getReports();
    const reportIndex = reports.findIndex(r => r.id === reportId);

    if (reportIndex === -1) return null;

    reports[reportIndex].allow_sharing = allowSharing;
    reports[reportIndex].updated_at = new Date().toISOString();

    localStorage.setItem(STORAGE_KEYS.REPORTS, JSON.stringify(reports));

    return reports[reportIndex];
};

// Delete a report
export const deleteReport = (reportId) => {
    const reports = getReports();
    const filteredReports = reports.filter(r => r.id !== reportId);
    localStorage.setItem(STORAGE_KEYS.REPORTS, JSON.stringify(filteredReports));
};

// Save draft
export const saveDraft = (draftData) => {
    const drafts = localStorage.getItem(STORAGE_KEYS.DRAFTS);
    const allDrafts = drafts ? JSON.parse(drafts) : [];
    const user = getCurrentUser();

    const newDraft = {
        id: generateId(),
        user_id: user.id,
        ...draftData,
        saved_at: new Date().toISOString()
    };

    allDrafts.push(newDraft);
    localStorage.setItem(STORAGE_KEYS.DRAFTS, JSON.stringify(allDrafts));

    return newDraft;
};

// Get drafts for current user
export const getDrafts = () => {
    const drafts = localStorage.getItem(STORAGE_KEYS.DRAFTS);
    const allDrafts = drafts ? JSON.parse(drafts) : [];
    const user = getCurrentUser();

    return allDrafts.filter(d => d.user_id === user.id);
};

// Delete draft
export const deleteDraft = (draftId) => {
    const drafts = localStorage.getItem(STORAGE_KEYS.DRAFTS);
    const allDrafts = drafts ? JSON.parse(drafts) : [];
    const filteredDrafts = allDrafts.filter(d => d.id !== draftId);
    localStorage.setItem(STORAGE_KEYS.DRAFTS, JSON.stringify(filteredDrafts));
};

// Clear all data (for testing/reset)
export const clearAllData = () => {
    localStorage.removeItem(STORAGE_KEYS.REPORTS);
    localStorage.removeItem(STORAGE_KEYS.DRAFTS);
    // Don't clear user ID so it persists
};

// Add some demo data for presentation
export const addDemoData = () => {
    const reports = getReports();
    if (reports.length === 0) {
        const user = getCurrentUser();
        const demoReports = [
            {
                id: generateId(),
                user_id: user.id,
                author_email: user.email,
                recipient: "IT Department",
                subject: "Unstable Wi-Fi in Library",
                message: "The Wi-Fi in the library keeps disconnecting every few minutes.",
                icon: "🛜",
                status: "in_progress",
                allow_sharing: true,
                created_at: new Date(Date.now() - 86400000).toISOString(),
                updated_at: new Date(Date.now() - 86400000).toISOString(),
                messages: [
                    {
                        id: generateId(),
                        report_id: null,
                        sender_email: user.email,
                        sender_type: "user",
                        message: "The Wi-Fi in the library keeps disconnecting every few minutes, which makes it difficult to attend Zoom classes.",
                        created_at: new Date(Date.now() - 86400000).toISOString()
                    },
                    {
                        id: generateId(),
                        report_id: null,
                        sender_email: "system@speakup.com",
                        sender_type: "system",
                        message: "✅ Your report has been submitted. The IT department has been notified.",
                        icon: "✅",
                        created_at: new Date(Date.now() - 86000000).toISOString()
                    }
                ]
            },
            {
                id: generateId(),
                user_id: user.id,
                author_email: user.email,
                recipient: "Facilities",
                subject: "Broken Air Conditioner in Room 201",
                message: "The AC in Room 201 is not working. It's very hot and uncomfortable for classes.",
                icon: "❄️",
                status: "reviewing",
                allow_sharing: false,
                created_at: new Date(Date.now() - 172800000).toISOString(),
                updated_at: new Date(Date.now() - 172800000).toISOString(),
                messages: [
                    {
                        id: generateId(),
                        report_id: null,
                        sender_email: user.email,
                        sender_type: "user",
                        message: "The AC in Room 201 has been broken for 3 days now. Classes are unbearable.",
                        created_at: new Date(Date.now() - 172800000).toISOString()
                    },
                    {
                        id: generateId(),
                        report_id: null,
                        sender_email: "system@speakup.com",
                        sender_type: "system",
                        message: "✅ Your report has been submitted. Facilities department is reviewing.",
                        icon: "✅",
                        created_at: new Date(Date.now() - 172790000).toISOString()
                    }
                ]
            }
        ];

        // Set report_id for messages
        demoReports.forEach(report => {
            report.messages = report.messages.map(msg => ({
                ...msg,
                report_id: report.id
            }));
        });

        localStorage.setItem(STORAGE_KEYS.REPORTS, JSON.stringify(demoReports));
    }
};
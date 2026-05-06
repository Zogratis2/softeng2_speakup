import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "../../supabaseClient";
import { useAuth } from "../../contexts/AuthContext";
import LoadingSpinnyThing from "../../components/LoadingSpinnyThing/LoadingSpinnyThing";
import SpeakUpLogo from "../../components/Icons/SpeakUpLogo/SpeakUpLogo";
import PaperIcon from "../../components/Icons/PaperIcon/PaperIcon";
import ArrowLeftIcon from "../../components/Icons/ArrowLeftIcon/ArrowLeftIcon";
import ArrowRightIcon from "../../components/Icons/ArrowRight/ArrowRight";
import "../../components/Sidebar/Sidebar.css";
import "./DeptAdminDashboard.css";

const LogoutIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" width="36" height="36" fill="currentColor" viewBox="0 0 16 16">
        <path fillRule="evenodd" d="M10 12.5a.5.5 0 0 1-.5.5h-8a.5.5 0 0 1-.5-.5v-9a.5.5 0 0 1 .5-.5h8a.5.5 0 0 1 .5.5v2a.5.5 0 0 0 1 0v-2A1.5 1.5 0 0 0 9.5 2h-8A1.5 1.5 0 0 0 0 3.5v9A1.5 1.5 0 0 0 1.5 14h8a1.5 1.5 0 0 0 1.5-1.5v-2a.5.5 0 0 0-1 0z"/>
        <path fillRule="evenodd" d="M15.854 8.354a.5.5 0 0 0 0-.708l-3-3a.5.5 0 0 0-.708.708L14.293 7.5H5.5a.5.5 0 0 0 0 1h8.793l-2.147 2.146a.5.5 0 0 0 .708.708z"/>
    </svg>
);

const UserViewIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" width="36" height="36" fill="currentColor" viewBox="0 0 16 16">
        <path d="M8 8a3 3 0 1 0 0-6 3 3 0 0 0 0 6m2-3a2 2 0 1 1-4 0 2 2 0 0 1 4 0m4 8c0 1-1 1-1 1H3s-1 0-1-1 1-4 6-4 6 3 6 4m-1-.004c-.001-.246-.154-.986-.832-1.664C11.516 10.68 10.289 10 8 10s-3.516.68-4.168 1.332c-.678.678-.83 1.418-.832 1.664z"/>
    </svg>
);

export default function DeptAdminDashboard() {
    const { user, role, department, loading: authLoading } = useAuth();
    const navigate = useNavigate();
    const [collapsed, setCollapsed] = useState(false);
    const isExpanded = !collapsed;

    // Data states
    const [reports, setReports] = useState([]);
    const [loading, setLoading] = useState(true);

    // Report detail states
    const [selectedReport, setSelectedReport] = useState(null);
    const [messages, setMessages] = useState([]);
    const [newMessage, setNewMessage] = useState("");
    const [reportView, setReportView] = useState(false);

    // Search state
    const [reportSearch, setReportSearch] = useState("");

    // Redirect if not department admin
    useEffect(() => {
        if (!authLoading && (!user || role !== 'department_admin')) {
            navigate('/');
        }
    }, [user, role, authLoading]);

    useEffect(() => {
        if (role === 'department_admin' && department) {
            fetchReports();
        }
    }, [role, department]);

    // Real-time listener for new reports in this department
    useEffect(() => {
        if (!department) return;

        const channel = supabase
            .channel(`dept-reports:${department}`)
            .on('postgres_changes', {
                event: 'INSERT',
                schema: 'public',
                table: 'reports',
                filter: `recipient=eq.${department}`
            }, () => {
                fetchReports();
            })
            .on('postgres_changes', {
                event: 'UPDATE',
                schema: 'public',
                table: 'reports',
                filter: `recipient=eq.${department}`
            }, (payload) => {
                setReports(prev => prev.map(r =>
                    r.id === payload.new.id ? { ...r, ...payload.new } : r
                ));
            })
            .subscribe();

        return () => supabase.removeChannel(channel);
    }, [department]);

    const fetchReports = async () => {
        setLoading(true);
        try {
            const { data, error } = await supabase
                .from('reports')
                .select('*, profiles(full_name, email, avatar_url)')
                .eq('recipient', department)
                .order('created_at', { ascending: false });
            if (error) console.error('fetchReports error:', error.message);
            else setReports(data || []);
        } finally {
            setLoading(false);
        }
    };

    const fetchMessages = async (reportId) => {
        const { data, error } = await supabase
            .from('messages')
            .select('*')
            .eq('report_id', reportId)
            .order('created_at', { ascending: true });
        if (!error) setMessages(data || []);
    };

    const handleViewReport = async (report) => {
        setSelectedReport(report);
        setReportView(true);
        await fetchMessages(report.id);
    };

    const handleSendMessage = async () => {
        if (!newMessage.trim()) return;
        const { error } = await supabase.from('messages').insert({
            report_id: selectedReport.id,
            user_id: user.id,
            sender_email: user.email,
            sender_type: 'admin',
            message: newMessage.trim(),
        });
        if (!error) {
            setNewMessage("");
            await fetchMessages(selectedReport.id);
        }
    };

    const handleStatusChange = async (reportId, status) => {
        const { error } = await supabase
            .from('reports')
            .update({ status })
            .eq('id', reportId);
        if (!error) {
            // Optimistically update local reports state so going back shows correct status
            setReports(prev => prev.map(r => r.id === reportId ? { ...r, status } : r));
            if (selectedReport?.id === reportId) {
                setSelectedReport(prev => ({ ...prev, status }));
            }
        }
    };

    const handleLogout = async () => {
        await supabase.auth.signOut();
        window.location.href = '/login';
    };

    const filteredReports = reports.filter(r =>
        r.subject?.toLowerCase().includes(reportSearch.toLowerCase()) ||
        r.status?.toLowerCase().includes(reportSearch.toLowerCase())
    );

    if (authLoading) return <div className="dept-admin-loading"><LoadingSpinnyThing size={48} /></div>;
    if (!user || role !== 'department_admin') return null;

    return (
        <div className="dept-admin-layout">

            {/* Sidebar — same as user sidebar */}
            <div className={`sidebar-cont ${isExpanded ? "expand" : "collapse"}`}>
                <span className={`sidebar-logo ${isExpanded ? "expand" : "collapse"}`}>
                    <SpeakUpLogo size={48} />
                    {isExpanded && <h1 className="sidebar-logo-text">{department}</h1>}
                </span>
                <div className={`sidebar-nav-cont ${isExpanded ? "expand" : "collapse"}`}>
                    <span
                        className={`sidebar-nav-bttn home-bttn nav-bttn-${isExpanded ? "expand" : "collapse"} active`}
                        title="Reports"
                    >
                        <PaperIcon size={36} />
                        <h2>Reports</h2>
                    </span>
                    <span
                        className={`sidebar-nav-bttn post-bttn nav-bttn-${isExpanded ? "expand" : "collapse"}`}
                        onClick={() => navigate('/')}
                        title="User View"
                    >
                        <UserViewIcon />
                        <h2>User View</h2>
                    </span>
                    <span
                        className={`sidebar-nav-bttn settings-bttn nav-bttn-${isExpanded ? "expand" : "collapse"}`}
                        onClick={handleLogout}
                        title="Log out"
                    >
                        <LogoutIcon />
                        <h2>Log out</h2>
                    </span>
                </div>
                <span
                    className={`sidebar-nav-bttn collapse-expand-bttn nav-bttn ${isExpanded ? "expand" : "collapse"}`}
                    onClick={() => setCollapsed(!collapsed)}
                    title={isExpanded ? "Collapse" : "Expand"}
                >
                    {isExpanded ? <ArrowLeftIcon size={36} /> : <ArrowRightIcon size={36} />}
                    <h2>Collapse</h2>
                </span>
            </div>

            {/* Main Content */}
            <main className={`dept-admin-main ${isExpanded ? "expand" : "collapse"}`}>
                {loading ? (
                    <div className="dept-admin-loading"><LoadingSpinnyThing size={48} /></div>
                ) : (
                    <>
                        {/* REPORTS LIST */}
                        {!reportView && (
                            <div className="dept-admin-section">
                                <div className="dept-admin-section-header">
                                    <div>
                                        <h1>📋 {department} Reports</h1>
                                        <p style={{ margin: 0, color: "var(--text-secondary)", fontSize: "0.9rem" }}>
                                            You are managing reports submitted to <strong>{department}</strong>
                                        </p>
                                    </div>
                                    <span className="dept-admin-badge">{reports.length} total</span>
                                    <input
                                        className="dept-admin-search-input"
                                        placeholder="Search reports..."
                                        value={reportSearch}
                                        onChange={(e) => setReportSearch(e.target.value)}
                                    />
                                </div>

                                {filteredReports.length === 0 ? (
                                    <div className="dept-admin-empty">
                                        <h1>📭</h1>
                                        <h3>No reports yet</h3>
                                        <p>No reports have been submitted to {department} yet.</p>
                                    </div>
                                ) : (
                                    <div className="dept-admin-table-cont">
                                        <table className="dept-admin-table">
                                            <thead>
                                                <tr>
                                                    <th>Icon</th>
                                                    <th>Subject</th>
                                                    <th>Submitted By</th>
                                                    <th>Status</th>
                                                    <th>Date</th>
                                                    <th>Actions</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {filteredReports.map(report => (
                                                    <tr key={report.id}>
                                                        <td>{report.icon || '📝'}</td>
                                                        <td className="dept-admin-table-subject">{report.subject}</td>
                                                        <td>{report.profiles?.email || 'Unknown'}</td>
                                                        <td>
                                                            <select
                                                                className={`dept-admin-status-select ${report.status}`}
                                                                value={report.status}
                                                                onChange={(e) => handleStatusChange(report.id, e.target.value)}
                                                            >
                                                                <option value="submitted">Submitted</option>
                                                                <option value="in_progress">In Progress</option>
                                                                <option value="under_review">Under Review</option>
                                                                <option value="resolved">Resolved</option>
                                                                <option value="rejected">Rejected</option>
                                                            </select>
                                                        </td>
                                                        <td>{new Date(report.created_at).toLocaleDateString()}</td>
                                                        <td>
                                                            <button
                                                                className="dept-admin-action-btn"
                                                                onClick={() => handleViewReport(report)}
                                                            >💬 Reply</button>
                                                        </td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                )}
                            </div>
                        )}

                        {/* REPORT DETAIL / REPLY VIEW */}
                        {reportView && selectedReport && (
                            <div className="dept-admin-section">
                                <div className="dept-admin-section-header">
                                    <button className="dept-admin-back-btn" onClick={() => setReportView(false)}>← Back</button>
                                    <h1>{selectedReport.icon} {selectedReport.subject}</h1>
                                    <select
                                        className={`dept-admin-status-select ${selectedReport.status}`}
                                        value={selectedReport.status}
                                        onChange={(e) => handleStatusChange(selectedReport.id, e.target.value)}
                                    >
                                        <option value="submitted">Submitted</option>
                                        <option value="in_progress">In Progress</option>
                                        <option value="under_review">Under Review</option>
                                        <option value="resolved">Resolved</option>
                                        <option value="rejected">Rejected</option>
                                    </select>
                                </div>
                                <div className="dept-admin-report-info">
                                    <span>👤 {selectedReport.profiles?.email}</span>
                                    <span>🏢 {selectedReport.recipient}</span>
                                    <span>📅 {new Date(selectedReport.created_at).toLocaleString()}</span>
                                </div>
                                <div className="dept-admin-messages-cont">
                                    {messages.length === 0 && (
                                        <p style={{ color: "var(--text-secondary)", textAlign: "center", padding: "20px" }}>
                                            No messages yet. Be the first to reply!
                                        </p>
                                    )}
                                    {messages.map((msg) => (
                                        <div key={msg.id} className={`dept-admin-message ${msg.sender_type}`}>
                                            <div className="dept-admin-message-avatar">
                                                {msg.sender_email?.charAt(0).toUpperCase()}
                                            </div>
                                            <div className="dept-admin-message-body">
                                                <div className="dept-admin-message-info">
                                                    <span className="dept-admin-message-sender">{msg.sender_email}</span>
                                                    <span className="dept-admin-message-type">
                                                        {msg.sender_type === 'admin' ? '🛡️ Admin' : '👤 User'}
                                                    </span>
                                                    <span className="dept-admin-message-time">
                                                        {new Date(msg.created_at).toLocaleString()}
                                                    </span>
                                                </div>
                                                <p className="dept-admin-message-text">{msg.message}</p>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                                <div className="dept-admin-reply-cont">
                                    <input
                                        type="text"
                                        className="dept-admin-reply-input"
                                        placeholder="Type your reply..."
                                        value={newMessage}
                                        onChange={(e) => setNewMessage(e.target.value)}
                                        onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()}
                                    />
                                    <button className="dept-admin-reply-btn" onClick={handleSendMessage}>
                                        Send 📨
                                    </button>
                                </div>
                            </div>
                        )}
                    </>
                )}
            </main>
        </div>
    );
}
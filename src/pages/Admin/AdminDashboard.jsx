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
import "./AdminDashboard.css";

const TABS = ["Reports", "Users", "Logs"];

const DEPARTMENTS = [
    { value: "Facilities", icon: "🏫" },
    { value: "Faculty", icon: "🧑‍🏫" },
    { value: "IT Department", icon: "🧑‍💻" },
    { value: "Curriculum", icon: "🍎" },
    { value: "Grading", icon: "🈴" },
    { value: "SDFO", icon: "👮" },
    { value: "CGCC", icon: "🌸" },
    { value: "Enrollment", icon: "💸" },
    { value: "SpeakUp", icon: "📢" },
    { value: "Others", icon: "👤" },
];

const UsersIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" width="36" height="36" fill="currentColor" viewBox="0 0 16 16">
        <path d="M15 14s1 0 1-1-1-4-5-4-5 3-5 4 1 1 1 1zm-7.978-1L7 12.996c.001-.264.167-1.03.76-1.72C8.312 10.629 9.282 10 11 10c1.717 0 2.687.63 3.24 1.276.593.69.758 1.457.76 1.72l-.008.002-.014.002zM11 7a2 2 0 1 0 0-4 2 2 0 0 0 0 4m3-2a3 3 0 1 1-6 0 3 3 0 0 1 6 0M6.936 9.28a6 6 0 0 0-1.23-.247A7 7 0 0 0 5 9c-4 0-5 3-5 4q0 1 1 1h4.216A2.24 2.24 0 0 1 5 13c0-1.01.377-2.042 1.09-2.904.243-.294.526-.569.846-.816M4.92 10A5.5 5.5 0 0 0 4 13H1c0-1 .468-2.165 1.483-2.92A6 6 0 0 1 4.92 10M1 5.5a3 3 0 1 0 6 0 3 3 0 0 0-6 0m3 2a2 2 0 1 1 0-4 2 2 0 0 1 0 4"/>
    </svg>
);

const LogsIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" width="36" height="36" fill="currentColor" viewBox="0 0 16 16">
        <path d="M8 3.5a.5.5 0 0 0-1 0V9a.5.5 0 0 0 .252.434l3.5 2a.5.5 0 0 0 .496-.868L8 8.71z"/>
        <path d="M8 16A8 8 0 1 0 8 0a8 8 0 0 0 0 16m7-8A7 7 0 1 1 1 8a7 7 0 0 1 14 0"/>
    </svg>
);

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

export default function AdminDashboard() {
    const { user, role, loading: authLoading } = useAuth();
    const navigate = useNavigate();
    const [activeTab, setActiveTab] = useState("Reports");
    const [collapsed, setCollapsed] = useState(false);
    const isExpanded = !collapsed;

    // Data states
    const [reports, setReports] = useState([]);
    const [users, setUsers] = useState([]);
    const [loginLogs, setLoginLogs] = useState([]);
    const [logoutLogs, setLogoutLogs] = useState([]);
    const [loading, setLoading] = useState(true);

    // Report detail states
    const [selectedReport, setSelectedReport] = useState(null);
    const [messages, setMessages] = useState([]);
    const [newMessage, setNewMessage] = useState("");
    const [reportView, setReportView] = useState(false);

    // Search state
    const [reportSearch, setReportSearch] = useState("");

    // Department admin assignment states
    const [departmentAdmins, setDepartmentAdmins] = useState([]);
    const [assignModalUser, setAssignModalUser] = useState(null);
    const [selectedDepartment, setSelectedDepartment] = useState("");
    const [assigning, setAssigning] = useState(false);

    // Redirect if not admin
    useEffect(() => {
        if (!authLoading && (!user || role !== 'admin')) {
            navigate('/');
        }
    }, [user, role, authLoading]);

    useEffect(() => {
        if (role === 'admin') fetchAll();
    }, [role]);

    const fetchAll = async () => {
        setLoading(true);
        try {
            await Promise.all([fetchReports(), fetchUsers(), fetchLogs(), fetchDepartmentAdmins()]);
        } finally {
            setLoading(false);
        }
    };

    const fetchReports = async () => {
        const { data, error } = await supabase
            .from('reports')
            .select('*')
            .order('created_at', { ascending: false });
        if (error) console.error('fetchReports error:', error.message);
        else setReports(data || []);
    };

    const fetchUsers = async () => {
        const { data, error } = await supabase
            .from('profiles')
            .select('*')
            .order('created_at', { ascending: false });
        if (error) console.error('fetchUsers error:', error.message);
        else setUsers(data || []);
    };

    const fetchLogs = async () => {
        const [loginData, logoutData] = await Promise.all([
            supabase.from('login_logs').select('*, profiles(full_name, email)').order('logged_in_at', { ascending: false }).limit(100),
            supabase.from('logout_logs').select('*, profiles(full_name, email)').order('logged_out_at', { ascending: false }).limit(100),
        ]);
        if (!loginData.error) setLoginLogs(loginData.data || []);
        if (!logoutData.error) setLogoutLogs(logoutData.data || []);
    };

    const fetchDepartmentAdmins = async () => {
        const { data, error } = await supabase
            .from('department_admins')
            .select('*, profiles(full_name, email, avatar_url)')
            .order('department', { ascending: true });
        if (!error) setDepartmentAdmins(data || []);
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
            await fetchReports();
            if (selectedReport?.id === reportId) {
                setSelectedReport(prev => ({ ...prev, status }));
            }
        }
    };

    const handleDeleteReport = async (reportId) => {
        if (!window.confirm('Are you sure you want to delete this report?')) return;
        const { error } = await supabase.from('reports').delete().eq('id', reportId);
        if (!error) {
            await fetchReports();
            if (selectedReport?.id === reportId) {
                setReportView(false);
                setSelectedReport(null);
            }
        }
    };

    const handleAssignDepartment = async () => {
        if (!selectedDepartment || !assignModalUser) return;
        setAssigning(true);
        const { error } = await supabase
            .from('department_admins')
            .upsert({
                user_id: assignModalUser.id,
                department: selectedDepartment,
            }, { onConflict: 'user_id,department' });
        if (error) {
            console.error('Assign dept error:', error.message);
        } else {
            await fetchDepartmentAdmins();
            setAssignModalUser(null);
            setSelectedDepartment("");
        }
        setAssigning(false);
    };

    const handleRemoveDepartment = async (deptAdminId) => {
        if (!window.confirm('Remove this department admin assignment?')) return;
        const { error } = await supabase
            .from('department_admins')
            .delete()
            .eq('id', deptAdminId);
        if (!error) await fetchDepartmentAdmins();
    };

    const handleLogout = async () => {
        await supabase.auth.signOut();
        window.location.href = '/login';
    };

    const filteredReports = reports.filter(r =>
        r.subject?.toLowerCase().includes(reportSearch.toLowerCase()) ||
        r.recipient?.toLowerCase().includes(reportSearch.toLowerCase()) ||
        r.status?.toLowerCase().includes(reportSearch.toLowerCase())
    );

    // Get dept admin assignment for a user
    const getUserDeptAssignments = (userId) => {
        return departmentAdmins.filter(da => da.user_id === userId);
    };

    if (authLoading) return <div className="admin-loading"><LoadingSpinnyThing size={48} /></div>;
    if (!user || role !== 'admin') return null;

    return (
        <div className="admin-layout">

            {/* Sidebar */}
            <div className={`sidebar-cont ${isExpanded ? "expand" : "collapse"}`}>
                <span className={`sidebar-logo ${isExpanded ? "expand" : "collapse"}`}>
                    <SpeakUpLogo size={48} />
                    {isExpanded && <h1 className="sidebar-logo-text">Admin</h1>}
                </span>
                <div className={`sidebar-nav-cont ${isExpanded ? "expand" : "collapse"}`}>
                    <span
                        className={`sidebar-nav-bttn home-bttn nav-bttn-${isExpanded ? "expand" : "collapse"} ${activeTab === "Reports" ? "active" : ""}`}
                        onClick={() => { setActiveTab("Reports"); setReportView(false); }}
                        title="Reports"
                    >
                        <PaperIcon size={36} />
                        <h2>Reports</h2>
                    </span>
                    <span
                        className={`sidebar-nav-bttn trend-bttn nav-bttn-${isExpanded ? "expand" : "collapse"} ${activeTab === "Users" ? "active" : ""}`}
                        onClick={() => { setActiveTab("Users"); setReportView(false); }}
                        title="Users"
                    >
                        <UsersIcon />
                        <h2>Users</h2>
                    </span>
                    <span
                        className={`sidebar-nav-bttn notif-bttn nav-bttn-${isExpanded ? "expand" : "collapse"} ${activeTab === "Logs" ? "active" : ""}`}
                        onClick={() => { setActiveTab("Logs"); setReportView(false); }}
                        title="Logs"
                    >
                        <LogsIcon />
                        <h2>Logs</h2>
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
            <main className={`admin-main ${isExpanded ? "expand" : "collapse"}`}>
                {loading ? (
                    <div className="admin-loading"><LoadingSpinnyThing size={48} /></div>
                ) : (
                    <>
                        {/* REPORTS TAB */}
                        {activeTab === "Reports" && !reportView && (
                            <div className="admin-section">
                                <div className="admin-section-header">
                                    <h1>📋 All Reports</h1>
                                    <span className="admin-badge">{reports.length} total</span>
                                    <input
                                        className="admin-search-input"
                                        placeholder="Search reports..."
                                        value={reportSearch}
                                        onChange={(e) => setReportSearch(e.target.value)}
                                    />
                                </div>
                                <div className="admin-table-cont">
                                    <table className="admin-table">
                                        <thead>
                                            <tr>
                                                <th>Icon</th>
                                                <th>Subject</th>
                                                <th>Department</th>
                                                <th>Status</th>
                                                <th>Date</th>
                                                <th>Actions</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {filteredReports.map(report => (
                                                <tr key={report.id}>
                                                    <td>{report.icon || '📝'}</td>
                                                    <td className="admin-table-subject">{report.subject}</td>
                                                    <td>{report.recipient}</td>
                                                    <td>
                                                        <select
                                                            className={`admin-status-select ${report.status}`}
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
                                                    <td className="admin-table-actions">
                                                        <button className="admin-action-btn view" onClick={() => handleViewReport(report)}>💬 Reply</button>
                                                        <button className="admin-action-btn delete" onClick={() => handleDeleteReport(report.id)}>🗑️ Delete</button>
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        )}

                        {/* REPORT DETAIL / REPLY VIEW */}
                        {activeTab === "Reports" && reportView && selectedReport && (
                            <div className="admin-section">
                                <div className="admin-section-header">
                                    <button className="admin-back-btn" onClick={() => setReportView(false)}>← Back</button>
                                    <h1>{selectedReport.icon} {selectedReport.subject}</h1>
                                    <select
                                        className={`admin-status-select ${selectedReport.status}`}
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
                                <div className="admin-report-info">
                                    <span>🏢 {selectedReport.recipient}</span>
                                    <span>📅 {new Date(selectedReport.created_at).toLocaleString()}</span>
                                </div>
                                <div className="admin-messages-cont">
                                    {messages.length === 0 && (
                                        <p style={{ color: "var(--text-secondary)", textAlign: "center", padding: "20px" }}>No messages yet. Be the first to reply!</p>
                                    )}
                                    {messages.map((msg) => (
                                        <div key={msg.id} className={`admin-message ${msg.sender_type}`}>
                                            <div className="admin-message-avatar">
                                                {msg.sender_email?.charAt(0).toUpperCase()}
                                            </div>
                                            <div className="admin-message-body">
                                                <div className="admin-message-info">
                                                    <span className="admin-message-sender">{msg.sender_email}</span>
                                                    <span className="admin-message-type">{msg.sender_type === 'admin' ? '🛡️ Admin' : '👤 User'}</span>
                                                    <span className="admin-message-time">{new Date(msg.created_at).toLocaleString()}</span>
                                                </div>
                                                <p className="admin-message-text">{msg.message}</p>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                                <div className="admin-reply-cont">
                                    <input
                                        type="text"
                                        className="admin-reply-input"
                                        placeholder="Type your reply..."
                                        value={newMessage}
                                        onChange={(e) => setNewMessage(e.target.value)}
                                        onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()}
                                    />
                                    <button className="admin-reply-btn" onClick={handleSendMessage}>Send 📨</button>
                                </div>
                            </div>
                        )}

                        {/* USERS TAB */}
                        {activeTab === "Users" && (
                            <div className="admin-section">
                                <div className="admin-section-header">
                                    <h1>👥 All Users</h1>
                                    <span className="admin-badge">{users.length} total</span>
                                </div>

                                {/* Department Admins Overview */}
                                <div className="admin-dept-overview">
                                    <h3>🏢 Department Admins</h3>
                                    <div className="admin-dept-grid">
                                        {DEPARTMENTS.map(dept => {
                                            const assigned = departmentAdmins.filter(da => da.department === dept.value);
                                            return (
                                                <div key={dept.value} className="admin-dept-card">
                                                    <div className="admin-dept-card-header">
                                                        <span>{dept.icon}</span>
                                                        <p>{dept.value}</p>
                                                    </div>
                                                    {assigned.length === 0 ? (
                                                        <p className="admin-dept-empty">No admin assigned</p>
                                                    ) : (
                                                        assigned.map(da => (
                                                            <div key={da.id} className="admin-dept-assigned">
                                                                <span>{da.profiles?.email || 'Unknown'}</span>
                                                                <button
                                                                    className="admin-dept-remove-btn"
                                                                    onClick={() => handleRemoveDepartment(da.id)}
                                                                >✕</button>
                                                            </div>
                                                        ))
                                                    )}
                                                </div>
                                            );
                                        })}
                                    </div>
                                </div>

                                {/* Users Table with Assign Button */}
                                <div className="admin-table-cont">
                                    <table className="admin-table">
                                        <thead>
                                            <tr>
                                                <th>Avatar</th>
                                                <th>Name</th>
                                                <th>Email</th>
                                                <th>Dept Admin</th>
                                                <th>Joined</th>
                                                <th>Actions</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {users.map(u => {
                                                const assignments = getUserDeptAssignments(u.id);
                                                return (
                                                    <tr key={u.id}>
                                                        <td>
                                                            {u.avatar_url
                                                                ? <img src={u.avatar_url} alt="avatar" className="admin-table-avatar" />
                                                                : <div className="admin-table-avatar-placeholder">{u.full_name?.charAt(0)}</div>
                                                            }
                                                        </td>
                                                        <td>{u.full_name}</td>
                                                        <td>{u.email}</td>
                                                        <td>
                                                            {assignments.length === 0 ? (
                                                                <span style={{ color: "var(--text-secondary)", fontSize: "0.8rem" }}>None</span>
                                                            ) : (
                                                                <div style={{ display: "flex", flexWrap: "wrap", gap: "4px" }}>
                                                                    {assignments.map(a => (
                                                                        <span key={a.id} className="admin-dept-badge">
                                                                            {DEPARTMENTS.find(d => d.value === a.department)?.icon} {a.department}
                                                                        </span>
                                                                    ))}
                                                                </div>
                                                            )}
                                                        </td>
                                                        <td>{new Date(u.created_at).toLocaleDateString()}</td>
                                                        <td>
                                                            <button
                                                                className="admin-action-btn view"
                                                                onClick={() => { setAssignModalUser(u); setSelectedDepartment(""); }}
                                                            >
                                                                🏢 Assign Dept
                                                            </button>
                                                        </td>
                                                    </tr>
                                                );
                                            })}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        )}

                        {/* LOGS TAB */}
                        {activeTab === "Logs" && (
                            <div className="admin-section">
                                <div className="admin-section-header">
                                    <h1>📜 Activity Logs</h1>
                                </div>
                                <div className="admin-logs-grid">
                                    <div className="admin-log-cont">
                                        <h3>🟢 Login Logs</h3>
                                        <div className="admin-table-cont">
                                            <table className="admin-table">
                                                <thead>
                                                    <tr>
                                                        <th>User</th>
                                                        <th>Logged In At</th>
                                                    </tr>
                                                </thead>
                                                <tbody>
                                                    {loginLogs.map(log => (
                                                        <tr key={log.id}>
                                                            <td>{log.profiles?.email || log.user_id}</td>
                                                            <td>{new Date(log.logged_in_at).toLocaleString()}</td>
                                                        </tr>
                                                    ))}
                                                </tbody>
                                            </table>
                                        </div>
                                    </div>
                                    <div className="admin-log-cont">
                                        <h3>🔴 Logout Logs</h3>
                                        <div className="admin-table-cont">
                                            <table className="admin-table">
                                                <thead>
                                                    <tr>
                                                        <th>User</th>
                                                        <th>Logged Out At</th>
                                                    </tr>
                                                </thead>
                                                <tbody>
                                                    {logoutLogs.map(log => (
                                                        <tr key={log.id}>
                                                            <td>{log.profiles?.email || log.user_id}</td>
                                                            <td>{new Date(log.logged_out_at).toLocaleString()}</td>
                                                        </tr>
                                                    ))}
                                                </tbody>
                                            </table>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        )}
                    </>
                )}
            </main>

            {/* Assign Department Modal */}
            {assignModalUser && (
                <div className="admin-modal-overlay" onClick={() => setAssignModalUser(null)}>
                    <div className="admin-modal" onClick={(e) => e.stopPropagation()}>
                        <h2>🏢 Assign Department</h2>
                        <p style={{ color: "var(--text-secondary)", margin: "0 0 16px" }}>
                            Assign <strong>{assignModalUser.full_name}</strong> as a department admin
                        </p>
                        <select
                            className="admin-status-select"
                            style={{ width: "100%", padding: "10px", marginBottom: "16px", fontSize: "1rem" }}
                            value={selectedDepartment}
                            onChange={(e) => setSelectedDepartment(e.target.value)}
                        >
                            <option value="">Select a department...</option>
                            {DEPARTMENTS.map(dept => (
                                <option key={dept.value} value={dept.value}>
                                    {dept.icon} {dept.value}
                                </option>
                            ))}
                        </select>
                        <div style={{ display: "flex", gap: "10px", justifyContent: "flex-end" }}>
                            <button
                                className="admin-back-btn"
                                onClick={() => setAssignModalUser(null)}
                            >Cancel</button>
                            <button
                                className="admin-reply-btn"
                                onClick={handleAssignDepartment}
                                disabled={!selectedDepartment || assigning}
                            >
                                {assigning ? "Assigning..." : "Assign ✅"}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
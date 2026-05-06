import { useEffect, useState, useCallback, useMemo, useRef } from "react"
import { useParams, useNavigate } from "react-router-dom"
import { useAuth } from "../../contexts/AuthContext"
import useDocumentTitle from "../../contexts/useDocumentTitle"
import { useTranslation } from "../../contexts/TranslationContext"
import LoadingSpinnyThing from "../../components/LoadingSpinnyThing/LoadingSpinnyThing"
import "./Report.css"
import Button from "../../components/Button/Button"
import { supabase } from "../../supabaseClient"
import { useReportFiles } from "../../hooks/useReportFiles"
import { useCopyToClipboard } from "../../contexts/useCopyToClipboard"
import { useToast } from "../../components/Toast/Toast"
import Modal from "../../components/Modal/Modal"
import { useTheme } from "../../contexts/ThemeContext"
import TextInput from "../../components/TextInput/TextInput"
import HomeIcon from "../../components/Icons/HomeIcon/HomeIcon"

// ─────────────────────────────────────────────────────────────────────────────
// Markdown renderer (zero deps)
// ─────────────────────────────────────────────────────────────────────────────
function renderMarkdown(raw) {
    if (!raw) return "";
    let t = raw
        .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    t = t.replace(/```[\w]*\n?([\s\S]*?)```/g, "<pre><code>$1</code></pre>");
    t = t.replace(/`([^`\n]+)`/g, "<code>$1</code>");
    t = t.replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");
    t = t.replace(/(?<!\*)\*(?!\*)(.+?)(?<!\*)\*(?!\*)/g, "<em>$1</em>");
    t = t.replace(/~~(.+?)~~/g, "<del>$1</del>");
    t = t.replace(/\[([^\]]+)\]\((https?:\/\/[^)]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>');
    t = t.replace(/^&gt; (.+)$/gm, "<blockquote>$1</blockquote>");
    t = t.replace(/^### (.+)$/gm, "<h3>$1</h3>");
    t = t.replace(/^## (.+)$/gm, "<h2>$1</h2>");
    t = t.replace(/^# (.+)$/gm, "<h1>$1</h1>");
    t = t.replace(/^---+$/gm, "<hr />");
    t = t.replace(/^[-*•] (.+)$/gm, "<li>$1</li>");
    t = t.replace(/^\d+\. (.+)$/gm, "<oli>$1</oli>");
    t = t.replace(/(<li>.*<\/li>\n?)+/g, m => `<ul>${m}</ul>`);
    t = t.replace(/(<oli>.*<\/oli>\n?)+/g, m => `<ol>${m.replace(/<\/?oli>/g, s => s.replace("oli", "li"))}</ol>`);
    t = t.replace(/\n{2,}/g, "</p><p>");
    t = t.replace(/\n/g, "<br />");
    return `<p>${t}</p>`;
}

function MarkdownContent({ text, className = "" }) {
    return <div className={`md-content ${className}`} dangerouslySetInnerHTML={{ __html: renderMarkdown(text) }} />;
}

// ─────────────────────────────────────────────────────────────────────────────
// Avatar
// ─────────────────────────────────────────────────────────────────────────────
function Avatar({ url, name, size = 36 }) {
    const [broken, setBroken] = useState(false);
    const letter = (name || "?").charAt(0).toUpperCase();
    if (url && !broken) {
        return <img src={url} alt={name} className="r-avatar-img" style={{ width: size, height: size }} onError={() => setBroken(true)} />;
    }
    return <div className="r-avatar-fb" style={{ width: size, height: size, fontSize: size * 0.42 }}>{letter}</div>;
}

// ─────────────────────────────────────────────────────────────────────────────
// Constants / helpers
// ─────────────────────────────────────────────────────────────────────────────
const FILE_ACCEPT = "image/png,image/jpeg,image/jpg,application/pdf,text/plain,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document";
const MAX_MB = 10;
const COOLDOWN = 5;

const STATUS_META = {
    submitted: { label: "submission.status.submitted", color: "#F59E0B" },
    in_progress: { label: "submission.status.in_progress", color: "#3B82F6" },
    resolved: { label: "submission.status.resolved", color: "#10B981" },
    rejected: { label: "submission.status.rejected", color: "#EF4444" },
};

const SHARING_RULES = [
    { key: "admin_can_share_to_admin", label: "post.share.admin_share_to_admin", icon: "🔗" },
    { key: "admin_can_share_to_user", label: "post.share.admin_share_to_user", icon: "👥" },
    { key: "admin_can_pass_to_admin", label: "post.share.admin_can_pass", icon: "🔄" },
    { key: "user_can_share", label: "post.share.user_can_share", icon: "📤" },
];

function fileEmoji(type = "") {
    if (type.startsWith("image/")) return "🖼️";
    if (type === "application/pdf") return "📕";
    if (type.includes("word")) return "📝";
    return "📄";
}

function toTitleCase(s) {
    return (s || "").toLowerCase().split(" ").map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(" ");
}

// ─────────────────────────────────────────────────────────────────────────────
// Main component
// ─────────────────────────────────────────────────────────────────────────────
export default function Report() {
    const { id } = useParams();
    const navigate = useNavigate();
    const { t, isRTL } = useTranslation();
    const { user, role } = useAuth();
    const { getFilesForReport, uploadFiles } = useReportFiles();
    const { copy } = useCopyToClipboard();
    const toast = useToast();
    const { isDarkMode } = useTheme();

    // core
    const [report, setReport] = useState(null);
    const [messages, setMessages] = useState([]);
    const [reportFiles, setReportFiles] = useState([]);
    const [loading, setLoading] = useState(true);
    const [newMessage, setNewMessage] = useState("");
    const messageEndRef = useRef(null);
    const fileInputRef = useRef(null);
    const inputRef = useRef(null);

    // profile cache
    const [profiles, setProfiles] = useState({});

    // reply — stores { id, authorName, preview }
    const [replyTarget, setReplyTarget] = useState(null);

    // file staging — captured synchronously before clear
    const stagedRef = useRef([]);
    const [stagedFiles, _setStagedFiles] = useState([]);
    const setStagedFiles = (updater) => {
        _setStagedFiles(prev => {
            const next = typeof updater === "function" ? updater(prev) : updater;
            stagedRef.current = next;
            return next;
        });
    };

    // cooldown
    const [cooldown, setCooldown] = useState(false);
    const [cooldownSecs, setCooldownSecs] = useState(0);
    const cooldownRef = useRef(null);

    // delete message modal
    const [delMsgModal, setDelMsgModal] = useState(false);
    const [delMsgTarget, setDelMsgTarget] = useState(null);
    const [isDelMsg, setIsDelMsg] = useState(false);

    // delete report modal
    const [delReportModal, setDelReportModal] = useState(false);
    const [isDeletingReport, setIsDeletingReport] = useState(false);

    // settings modal
    const [settingsOpen, setSettingsOpen] = useState(false);
    const [settingsSaving, setSettingsSaving] = useState(false);
    const [visibleUsers, setVisibleUsers] = useState([]);
    const [loadingUsers, setLoadingUsers] = useState(false);
    const [newUserEmail, setNewUserEmail] = useState("");
    const [addingUser, setAddingUser] = useState(false);
    const [confirmRemove, setConfirmRemove] = useState(null);
    const [draftStatus, setDraftStatus] = useState("");
    const [settings, setSettings] = useState({
        admin_can_share_to_admin: false,
        admin_can_share_to_user: false,
        admin_can_pass_to_admin: true,
        user_can_share: false,
    });

    // permissions
    const isAdmin = role === "admin" || role === "super_admin";
    const isAuthor = report?.user_id === user?.id;
    const canDelete = isAuthor || isAdmin;
    const canStatus = isAdmin;

    // theme color
    useEffect(() => {
        const color = isDarkMode ? "#523E24" : "#7D674B";
        let el = document.querySelector('meta[name="theme-color"]');
        if (!el) { el = document.createElement("meta"); el.name = "theme-color"; document.head.appendChild(el); }
        el.content = color;
    }, [isDarkMode]);

    useDocumentTitle(report ? report.subject : t("report.loading"));

    // ── profile cache ─────────────────────────────────────────────────────────
    const loadProfiles = useCallback(async (ids) => {
        const unique = [...new Set(ids.filter(Boolean))];
        const missing = unique.filter(id => !profiles[id]);
        if (!missing.length) return;
        const { data } = await supabase.from("profiles").select("id,email,full_name,avatar_url").in("id", missing);
        if (data) setProfiles(prev => ({ ...prev, ...Object.fromEntries(data.map(p => [p.id, p])) }));
    }, [profiles]);

    const profileOf = (uid) => profiles[uid] ?? null;
    const nameOf = useCallback((uid) => {
        if (uid === user?.id) return t("common.you");
        const p = profiles[uid];
        return toTitleCase(p?.full_name || p?.email || "Unknown");
    }, [profiles, user?.id]);

    // ── fetch ─────────────────────────────────────────────────────────────────
    const fetchAll = useCallback(async () => {
        setLoading(true);
        try {
            const { data: rep } = await supabase.from("reports").select("*").eq("id", id).maybeSingle();
            if (!rep) return;
            setReport(rep);
            setDraftStatus(rep.status);
            setSettings({
                admin_can_share_to_admin: rep.admin_can_share_to_admin ?? false,
                admin_can_share_to_user: rep.admin_can_share_to_user ?? false,
                admin_can_pass_to_admin: rep.admin_can_pass_to_admin ?? true,
                user_can_share: rep.user_can_share ?? false,
            });

            const { data: msgs } = await supabase
                .from("messages")
                .select("*, can_delete") // ← ensure it's fetched
                .eq("report_id", id)
                .order("created_at", { ascending: true });

            const initial = {
                id: `initial-${rep.id}`, report_id: rep.id, user_id: rep.user_id,
                sender_email: rep.author_email, sender_type: "user",
                message: rep.message, created_at: rep.created_at, is_initial: true, can_delete: rep.can_delete ?? false, // ← bug here
            };
            const all = [initial, ...(msgs || [])];
            setMessages(all);
            await loadProfiles(all.map(m => m.user_id));

            const { data: files } = await getFilesForReport(id);
            setReportFiles(files || []);
        } finally { setLoading(false); }
    }, [id]);

    useEffect(() => { fetchAll(); }, [fetchAll]);

    // ── realtime ──────────────────────────────────────────────────────────────
    useEffect(() => {
        const ch = supabase.channel(`report-msgs:${id}`)
            .on("postgres_changes", { event: "INSERT", schema: "public", table: "messages", filter: `report_id=eq.${id}` }, async (p) => {
                setMessages(prev => prev.some(m => m.id === p.new.id) ? prev : [...prev, p.new]);
                if (p.new.user_id) await loadProfiles([p.new.user_id]);
            })
            .on("postgres_changes", { event: "UPDATE", schema: "public", table: "messages", filter: `report_id=eq.${id}` }, (p) => {
                setMessages(prev => prev.map(m => m.id === p.new.id ? { ...m, ...p.new } : m));
            })
            .subscribe();
        return () => supabase.removeChannel(ch);
    }, [id]);

    // ADD THIS RIGHT HERE:
useEffect(() => {
    const channel = supabase
        .channel(`report-record:${id}`)
        .on(
            'postgres_changes',
            { event: 'UPDATE', schema: 'public', table: 'reports', filter: `id=eq.${id}` },
            (payload) => {
                setReport(prev => ({ ...prev, ...payload.new }));
                setDraftStatus(payload.new.status);
            }
        )
        .subscribe();

    return () => supabase.removeChannel(channel);
}, [id]);

    useEffect(() => { messageEndRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages]);

    // ── files by message ──────────────────────────────────────────────────────
    const filesByMsg = useMemo(() => {
        const map = {};
        reportFiles.forEach(f => { const k = f.message_id ?? "initial"; (map[k] ??= []).push(f); });
        return map;
    }, [reportFiles]);

    // ── file staging ──────────────────────────────────────────────────────────
    const handleFileChange = (e) => {
        const files = Array.from(e.target.files);
        const valid = files.filter(f => f.size <= MAX_MB * 1024 * 1024);
        if (valid.length !== files.length) toast.error(t("report.toast.file_limit"));
        setStagedFiles(p => [...p, ...valid]);
        e.target.value = "";
    };

    // ── send ──────────────────────────────────────────────────────────────────
    const handleSend = async (e) => {
        e?.preventDefault();
        if (cooldown) { toast.error(t("report.toast.wait")); return; }
        const text = newMessage.trim();
        const filesToUpload = [...stagedRef.current]; // snapshot before clear
        if (!text && filesToUpload.length === 0) return;

        const replyId = replyTarget?.id ?? null;

        // optimistic
        const optimId = crypto.randomUUID();
        setMessages(p => [...p, {
            id: optimId, report_id: id, user_id: user?.id,
            sender_email: user?.email, sender_type: "user",
            message: text, reply_to: replyId,
            created_at: new Date().toISOString(), _opt: true,
        }]);

        setNewMessage("");
        setStagedFiles([]);
        setReplyTarget(null);
        startCooldown();

        if (user?.id && !profiles[user.id]) {
            setProfiles(p => ({
                ...p, [user.id]: {
                    id: user.id, email: user.email,
                    full_name: user.user_metadata?.full_name,
                    avatar_url: user.user_metadata?.avatar_url,
                }
            }));
        }

        const { data: inserted, error } = await supabase.from("messages").insert({
            report_id: id, user_id: user?.id, sender_email: user?.email,
            sender_type: "user", message: text, reply_to: replyId,
        }).select().single();

        if (error) {
            toast.error(t("report.toast.send_fail"));
            setMessages(p => p.filter(m => m.id !== optimId));
            resetCooldown(); return;
        }

        // replace optimistic
        setMessages(p => p.map(m => m.id === optimId ? { ...inserted } : m));

        if (filesToUpload.length && inserted?.id) {
            const { error: fe } = await uploadFiles(filesToUpload, id, user.id, inserted.id);
            if (fe) toast.error(t("report.toast.file_upload_error"));
            const { data: fresh } = await getFilesForReport(id);
            setReportFiles(fresh || []);
        }
    };

    // ── reply ─────────────────────────────────────────────────────────────────
    const startReply = (msg) => {
        const author = nameOf(msg.user_id);
        const preview = (msg.message || "").length > 80 ? msg.message.slice(0, 80) + "…" : (msg.message || "");
        setReplyTarget({ id: msg.id, authorName: author, preview });
        setTimeout(() => inputRef.current?.focus(), 50);
    };

    const scrollTo = (msgId) => {
        const el = document.getElementById(`msg-${msgId}`);
        if (!el) return;
        el.scrollIntoView({ behavior: "smooth", block: "center" });
        el.classList.add("r-msg--flash");
        setTimeout(() => el.classList.remove("r-msg--flash"), 2000);
    };

    // ── delete message ────────────────────────────────────────────────────────
    const openDelMsg = (msg) => {
        setDelMsgTarget({ id: msg.id, name: nameOf(msg.user_id), avatar: profileOf(msg.user_id)?.avatar_url, text: msg.message, date: msg.created_at });
        setDelMsgModal(true);
    };

    const confirmDelMsg = async () => {
        if (!delMsgTarget) return;
        setIsDelMsg(true);
        const { error } = await supabase.from("messages").update({ is_deleted: true }).eq("id", delMsgTarget.id).eq("user_id", user?.id);
        if (error) { toast.error(error.message); }
        else { setMessages(p => p.map(m => m.id === delMsgTarget.id ? { ...m, is_deleted: true } : m)); toast.success("Message deleted"); setDelMsgModal(false); }
        setIsDelMsg(false);
    };

    // ── delete report ─────────────────────────────────────────────────────────
    const confirmDelReport = async () => {
        setIsDeletingReport(true);
        try {
            await supabase.from("messages").delete().eq("report_id", report.id);
            const { error } = await supabase.from("reports").delete().eq("id", report.id);
            if (error) throw error;
            toast.success(t("report.toast.report_deleted"));
            navigate("/");
        } catch { toast.error(t("report.toast.report_delete_fail")); }
        finally { setIsDeletingReport(false); setDelReportModal(false); }
    };

    // ── status change (immediate inline) ─────────────────────────────────────
    const handleStatusChange = async (newStatus) => {
        if (newStatus === report.status) return;

        // 1. Call your database function (RPC)
        // Note: Assuming you named your function 'change_report_status'
        const { data, error } = await supabase.rpc('change_report_status', {
            p_report_id: report.id,
            p_new_status: newStatus,
            p_user_id: user.id,
            p_note: "Status updated" // Or add a prompt for a note
        });

        if (error) {
            toast.error(t("report.toast.status_update_fail"));
            return;
        }

        // 2. Refresh the messages list to show the new status-change message
        // You already have a fetchAll() function that gets reports and messages
        await fetchAll();

        toast.success(`${t("report.toast.status")} → ${STATUS_META[newStatus]?.label || newStatus}`);
    };

    // ── cooldown ──────────────────────────────────────────────────────────────
    const startCooldown = () => {
        setCooldown(true); let s = COOLDOWN; setCooldownSecs(s);
        cooldownRef.current = setInterval(() => {
            s--; setCooldownSecs(s);
            if (s <= 0) { clearInterval(cooldownRef.current); setCooldown(false); }
        }, 1000);
    };
    const resetCooldown = () => { clearInterval(cooldownRef.current); setCooldown(false); setCooldownSecs(0); };
    useEffect(() => () => clearInterval(cooldownRef.current), []);

    // ── settings modal ────────────────────────────────────────────────────────
    const fetchVisibleUsers = useCallback(async () => {
        if (!report?.visible_to?.length) { setVisibleUsers([]); return; }
        setLoadingUsers(true);
        const { data } = await supabase.from("profiles").select("id,email,full_name,avatar_url").in("id", report.visible_to);
        setVisibleUsers(data || []); setLoadingUsers(false);
    }, [report?.visible_to]);

    useEffect(() => { if (settingsOpen) fetchVisibleUsers(); }, [settingsOpen]);

    const saveSettings = async () => {
        setSettingsSaving(true);
        try {
            const patch = { ...settings, ...(draftStatus !== report.status ? { status: draftStatus } : {}) };
            const { error } = await supabase.from("reports").update(patch).eq("id", report.id);
            if (error) throw error;
            setReport(p => ({ ...p, ...patch }));
            setSettingsOpen(false);
            toast.success(t("settings_saved"));
        } catch { toast.error(t("settings_fail")); }
        finally { setSettingsSaving(false); }
    };

    const addUser = async () => {
        if (!newUserEmail.trim()) return;
        setAddingUser(true);
        try {
            const { data: p } = await supabase.from("profiles").select("id").eq("email", newUserEmail.trim().toLowerCase()).maybeSingle();
            if (!p) { toast.error(t("report.toast.unf")); return; }
            if (report.visible_to?.includes(p.id)) { toast.error(t("report.toast.aha")); return; }
            const updated = [...(report.visible_to || []), p.id];
            await supabase.from("reports").update({ visible_to: updated }).eq("id", report.id);
            setReport(r => ({ ...r, visible_to: updated }));
            setNewUserEmail(""); toast.success(t("report.toast.ua")); fetchVisibleUsers();
        } catch (e) { toast.error(e.message); }
        finally { setAddingUser(false); }
    };

    const removeUser = async (uid) => {
        if (uid === report.user_id) return;
        const updated = report.visible_to.filter(i => i !== uid);
        await supabase.from("reports").update({ visible_to: updated }).eq("id", report.id);
        setReport(r => ({ ...r, visible_to: updated }));
        fetchVisibleUsers(); setConfirmRemove(null); toast.success(t("report.toast.ar"));
    };

    // ── download ──────────────────────────────────────────────────────────────
    const downloadFile = async (url, name) => {
        try {
            const blob = await (await fetch(url)).blob();
            const a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(blob), download: name });
            document.body.appendChild(a); a.click(); document.body.removeChild(a);
            toast.success(`${t("report.toast.downloaded")} ${name}`);
        } catch { toast.error(t("report.toast.df")); }
    };

    // ── derived ───────────────────────────────────────────────────────────────
    const statusMeta = STATUS_META[report?.status] ?? { label: report?.status, color: "#9CA3AF" };
    const activeRules = SHARING_RULES.filter(r => settings[r.key]);

    // ─────────────────────────────────────────────────────────────────────────
    if (loading) return <div className="r-loading"><LoadingSpinnyThing size={56} /></div>;
    if (!report) return (
        <div className="r-not-found">
            <span>👻</span><h3>{t("report.not_found.title")}</h3>
            <p>{t("report.not_found.subtitle")}</p>
            <Button variant="primary" text={t("report.not_found.return")} onClick={() => navigate("/")} icon={<HomeIcon size={20} />} />
        </div>
    );

    // ─────────────────────────────────────────────────────────────────────────
    return (
        <div className="page-cont">

            {/* Delete message modal */}
            <Modal title={t("report.delete_msg_modal.title")} visible={delMsgModal} onClose={() => setDelMsgModal(false)}
                children={
                    <div className="r-modal-body">
                        <p className="r-modal-desc">{t("report.delete_msg_modal.ays")}</p>
                        {delMsgTarget && (
                            <div className="r-del-preview">
                                <Avatar url={delMsgTarget.avatar} name={delMsgTarget.name} size={32} />
                                <div>
                                    <strong>{delMsgTarget.name}</strong>
                                    <p>{delMsgTarget.text}</p>
                                    <time>{new Date(delMsgTarget.date).toLocaleString()}</time>
                                </div>
                            </div>
                        )}
                    </div>
                }
                actions={
                    <div className="r-modal-actions">
                        <Button variant="secondary" text={t("report.delete_msg_modal.cancel")} onClick={() => setDelMsgModal(false)} />
                        <Button variant={isDelMsg ? "secondary" : "warn"} enabled={isDelMsg ? "disabled" : "enabled"}
                            text={isDelMsg ? t("report.delete_msg_modal.deleting") : t("report.delete_msg_modal.delete")}
                            onClick={confirmDelMsg} icon={isDelMsg && <LoadingSpinnyThing size={14} />} />
                    </div>
                }
            />

            {/* Delete report modal */}
            <Modal title="Delete Report" visible={delReportModal} onClose={() => setDelReportModal(false)}
                children={
                    <div className="r-modal-body">
                        <p className="r-modal-desc">
                            Permanently delete <strong>"{report.subject}"</strong> and all its messages? This cannot be undone.
                        </p>
                    </div>
                }
                actions={
                    <div className="r-modal-actions">
                        <Button variant="secondary" text="Cancel" onClick={() => setDelReportModal(false)} />
                        <Button variant="warn" enabled={isDeletingReport ? "disabled" : "enabled"}
                            text={isDeletingReport ? "Deleting…" : "Delete Report"}
                            onClick={confirmDelReport} icon={isDeletingReport && <LoadingSpinnyThing size={14} />} />
                    </div>
                }
            />

            {/* Settings modal */}
            <Modal title={t("report.settings_modal.title")} visible={settingsOpen} onClose={() => setSettingsOpen(false)}
                children={
                    <div className="r-settings-body">

                        {/* Status (admin) */}
                        {canStatus && (
                            <section className="r-settings-section">
                                <h4 className="r-settings-label">{t("report.settings_modal.status.title")}</h4>
                                <div className="r-status-pills">
                                    {Object.entries(STATUS_META).map(([k, v]) => (
                                        <button key={k}
                                            className={`r-status-pill-btn${draftStatus === k ? " active" : ""}`}
                                            style={{ "--sc": v.color }}
                                            onClick={() => setDraftStatus(k)}>
                                            {t(v.label)}
                                        </button>
                                    ))}
                                </div>
                            </section>
                        )}

                        {/* Sharing toggles 
                        <section className="r-settings-section">
                            <h4 className="r-settings-label">{t("report.settings_modal.privacy.title")}</h4>
                            <p className="r-settings-desc">{t("post.share.description")}</p>
                            <div className="r-sharing-rules">
                                {SHARING_RULES.map(({ key, label, icon }) => (
                                    <label key={key} className={`r-sharing-rule${settings[key] ? " r-sharing-rule--on" : ""}`}>
                                        <span className="r-sharing-rule-icon">{icon}</span>
                                        <span className="r-sharing-rule-label">{t(label)}</span>
                                        <button
                                            className={`r-toggle${settings[key] ? " r-toggle--on" : ""}`}
                                            onClick={() => setSettings(s => ({ ...s, [key]: !s[key] }))}
                                            aria-checked={settings[key]} role="switch" type="button"
                                        >
                                            <span className="r-toggle-thumb" />
                                        </button>
                                    </label>
                                ))}
                            </div>
                            {/* Live summary 
                            <div className="r-sharing-summary">
                                {activeRules.length === 0
                                    ? <span className="r-sharing-empty">🔒 No sharing — only the original author can view this report.</span>
                                    : <ul className="r-sharing-list">{activeRules.map(r => <li key={r.key}>{r.icon} {t(r.label)}</li>)}</ul>
                                }
                            </div>
                        </section>
                        */}

                        {/* Visible to */}
                        <section className="r-settings-section">
                            <h4 className="r-settings-label">{t("report.settings_modal.share.title")}</h4>
                            <p className="r-settings-desc">{t("report.settings_modal.share.subtitle")}</p>
                            <div className="r-users-list">
                                {loadingUsers ? <LoadingSpinnyThing size={28} /> : visibleUsers.map(u => (
                                    <div key={u.id} className="r-user-row">
                                        <Avatar url={u.avatar_url} name={u.full_name} size={34} />
                                        <div className="r-user-info">
                                            <span className="r-user-name">{u.full_name}</span>
                                            <span className="r-user-email">{u.email}</span>
                                        </div>
                                        {u.id === report.user_id ? (
                                            <span className="r-user-op" title="Author">⭐</span>
                                        ) : confirmRemove === u.id ? (
                                            <div className="r-confirm-remove">
                                                <span>Remove?</span>
                                                <button className="r-confirm-yes" onClick={() => removeUser(u.id)}>Yes</button>
                                                <button className="r-confirm-no" onClick={() => setConfirmRemove(null)}>No</button>
                                            </div>
                                        ) : (
                                            <button className="r-remove-btn" onClick={() => setConfirmRemove(u.id)}>
                                                <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" fill="currentColor" viewBox="0 0 16 16">
                                                    <path d="M2.146 2.854a.5.5 0 1 1 .708-.708L8 7.293l5.146-5.147a.5.5 0 0 1 .708.708L8.707 8l5.147 5.146a.5.5 0 0 1-.708.708L8 8.707l-5.146 5.147a.5.5 0 0 1-.708-.708L7.293 8z" />
                                                </svg>
                                            </button>
                                        )}
                                    </div>
                                ))}
                            </div>
                            <div className="r-add-user">
                                <div style={{ flex: 1 }}>
                                    <TextInput firstType="short" placeholder={t("report.settings_modal.share.add_input")}
                                        value={newUserEmail} onChange={e => setNewUserEmail(e.target.value)}
                                        onKeyDown={e => e.key === "Enter" && addUser()} />
                                </div>
                                <Button onClick={addUser}
                                    enabled={addingUser || !newUserEmail ? "disabled" : "enabled"}
                                    variant={addingUser || !newUserEmail ? "secondary" : "primary"}
                                    icon={addingUser ? <LoadingSpinnyThing size={13} /> : (
                                        <svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" fill="currentColor" viewBox="0 0 16 16">
                                            <path fillRule="evenodd" d="M8 2a.5.5 0 0 1 .5.5v5h5a.5.5 0 0 1 0 1h-5v5a.5.5 0 0 1-1 0v-5h-5a.5.5 0 0 1 0-1h5v-5A.5.5 0 0 1 8 2" />
                                        </svg>
                                    )} />
                            </div>
                        </section>

                        {/* Danger zone */}
                        {canDelete && (
                            <section className="r-settings-section r-settings-danger">
                                <h4 className="r-settings-label r-settings-label--danger">{t("report.settings_modal.danger.title")}</h4>
                                <p className="r-settings-desc">{t("report.settings_modal.danger.desc")}</p>
                                <Button variant="warn" text={t("report.settings_modal.danger.bttn")}
                                    onClick={() => { setSettingsOpen(false); setDelReportModal(true); }}
                                    icon={<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" fill="currentColor" viewBox="0 0 16 16"><path d="M6.5 1h3a.5.5 0 0 1 .5.5v1H6v-1a.5.5 0 0 1 .5-.5M11 2.5v-1A1.5 1.5 0 0 0 9.5 0h-3A1.5 1.5 0 0 0 5 1.5v1H1.5a.5.5 0 0 0 0 1h.538l.853 10.66A2 2 0 0 0 4.885 16h6.23a2 2 0 0 0 1.994-1.84l.853-10.66h.538a.5.5 0 0 0 0-1z" /></svg>}
                                />
                            </section>
                        )}
                    </div>
                }
                actions={
                    <div className="r-modal-actions">
                        <Button variant="secondary" text={t("common.cancel")} onClick={() => setSettingsOpen(false)} />
                        <Button variant="primary" enabled={settingsSaving ? "disabled" : "enabled"}
                            text={t("common.save")} onClick={saveSettings}
                            icon={settingsSaving && <LoadingSpinnyThing size={14} />} />
                    </div>
                }
            />

            {/* ── Main layout ── */}
            <div className="r-layout">

                {/* Header */}
                <header className="r-header">
                    <div className="r-header-left">
                        <button className="r-icon-btn" onClick={() => navigate(-1)} title={t("report.goback")}>
                            {!isRTL
                                ? <svg xmlns="http://www.w3.org/2000/svg" width="17" height="17" fill="currentColor" viewBox="0 0 16 16"><path fillRule="evenodd" d="M11.354 1.646a.5.5 0 0 1 0 .708L5.707 8l5.647 5.646a.5.5 0 0 1-.708.708l-6-6a.5.5 0 0 1 0-.708l6-6a.5.5 0 0 1 .708 0" /></svg>
                                : <svg xmlns="http://www.w3.org/2000/svg" width="17" height="17" fill="currentColor" viewBox="0 0 16 16"><path fillRule="evenodd" d="M4.646 1.646a.5.5 0 0 1 .708 0l6 6a.5.5 0 0 1 0 .708l-6 6a.5.5 0 0 1-.708-.708L10.293 8 4.646 2.354a.5.5 0 0 1 0-.708" /></svg>
                            }
                        </button>
                        <span className="r-header-icon">{report.icon || "📝"}</span>
                        <div className="r-header-meta">
                            <h1 className="r-header-subject">{report.subject}</h1>
                            <span className="r-header-dept">{report.recipient}</span>
                        </div>
                    </div>
                    <div className="r-header-right">
                        {canStatus ? (
                            <div className="r-status-select-wrap" style={{ "--sc": statusMeta.color }}>
                                <select className="r-status-select" value={report.status} onChange={e => handleStatusChange(e.target.value)}>
                                    {Object.entries(STATUS_META).map(([k, v]) => <option key={k} value={k}>{t(v.label)}</option>)}
                                </select>
                                <svg className="r-select-caret" xmlns="http://www.w3.org/2000/svg" width="10" height="10" fill="currentColor" viewBox="0 0 16 16">
                                    <path fillRule="evenodd" d="M1.646 4.646a.5.5 0 0 1 .708 0L8 10.293l5.646-5.647a.5.5 0 0 1 .708.708l-6 6a.5.5 0 0 1-.708 0l-6-6a.5.5 0 0 1 0-.708z" />
                                </svg>
                            </div>
                        ) : (
                            <span className="r-status-pill" style={{ "--sc": statusMeta.color }}>{statusMeta.label}</span>
                        )}
                        <button className="r-icon-btn" onClick={() => setSettingsOpen(true)} title={t("report.settings")}>
                            <svg xmlns="http://www.w3.org/2000/svg" width="17" height="17" fill="currentColor" viewBox="0 0 16 16">
                                <path d="M9.405 1.05c-.413-1.4-2.397-1.4-2.81 0l-.1.34a1.464 1.464 0 0 1-2.105.872l-.31-.17c-1.283-.698-2.686.705-1.987 1.987l.169.311c.446.82.023 1.841-.872 2.105l-.34.1c-1.4.413-1.4 2.397 0 2.81l.34.1a1.464 1.464 0 0 1 .872 2.105l-.17.31c-.698 1.283.705 2.686 1.987 1.987l.311-.169a1.464 1.464 0 0 1 2.105.872l.1.34c.413 1.4 2.397 1.4 2.81 0l.1-.34a1.464 1.464 0 0 1 2.105-.872l.31.17c1.283.698 2.686-.705 1.987-1.987l-.169-.311a1.464 1.464 0 0 1 .872-2.105l.34-.1c1.4-.413 1.4-2.397 0-2.81l-.34-.1a1.464 1.464 0 0 1-.872-2.105l.17-.31c.698-1.283-.705-2.686-1.987-1.987l-.311.169a1.464 1.464 0 0 1-2.105-.872zM8 10.93a2.929 2.929 0 1 1 0-5.86 2.929 2.929 0 0 1 0 5.858z" />
                            </svg>
                        </button>
                    </div>
                </header>

                {/* Thread */}
                <main className="r-thread">
                    {messages.map((msg) => {
                        const isOwn = msg.user_id === user?.id;
                        const name = nameOf(msg.user_id);
                        const p = profileOf(msg.user_id);
                        const msgFiles = filesByMsg[msg.id] ?? (msg.is_initial ? filesByMsg["initial"] ?? [] : []);
                        const can_delete = msg.can_delete;

                        // Resolve reply context
                        const replyMsg = msg.reply_to ? messages.find(m => m.id === msg.reply_to) : null;
                        const replyName = replyMsg ? nameOf(replyMsg.user_id) : null;
                        const replyText = replyMsg?.message
                            ? (replyMsg.message.length > 70 ? replyMsg.message.slice(0, 70) + "…" : replyMsg.message)
                            : null;

                        return (
                            <div key={msg.id} id={`msg-${msg.id}`} className={`r-msg${isOwn ? " r-msg--own" : ""}`}>
                                <div className="r-msg-av"><Avatar url={p?.avatar_url} name={name} size={36} /></div>

                                <div className="r-bubble">
                                    {/* Reply context pill */}
                                    {replyMsg && (
                                        <button className="r-reply-ctx" onClick={() => scrollTo(replyMsg.id)}>
                                            <svg xmlns="http://www.w3.org/2000/svg" width="11" height="11" fill="currentColor" viewBox="0 0 16 16">
                                                <path d="M5.921 11.9 1.353 8.62a.719.719 0 0 1 0-1.238L5.921 4.1A.716.716 0 0 1 7 4.719V6c1.5 0 6 0 7 8-2.5-4.5-7-4-7-4v1.281c0 .56-.606.898-1.079.62z" />
                                            </svg>
                                            <span className="r-reply-ctx-author">{replyName}</span>
                                            <span className="r-reply-ctx-text">{replyText}</span>
                                        </button>
                                    )}

                                    {/* Header */}
                                    <div className="r-bubble-hdr">
                                        <span className="r-bubble-name">{name}</span>
                                        <time className="r-bubble-time">
                                            {new Date(msg.created_at).toLocaleString([], { year: "numeric", month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit" })}
                                        </time>
                                        {!msg.is_deleted && (
                                            <div className="r-bubble-actions">
                                                {!msg.is_initial && (
                                                    <button className="r-act-btn" title={t("report.ctx_menu.reply")} onClick={() => startReply(msg)}>
                                                        <svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" fill="currentColor" viewBox="0 0 16 16"><path d="M6.598 5.013a.144.144 0 0 1 .202.134V6.3a.5.5 0 0 0 .5.5c.667 0 2.013.005 3.3.822.984.624 1.99 1.76 2.595 3.876-1.02-.983-2.185-1.516-3.205-1.799a8.7 8.7 0 0 0-1.921-.306 7 7 0 0 0-.798.008h-.013l-.005.001h-.001L7.3 9.9l-.05-.498a.5.5 0 0 0-.45.498v1.153c0 .108-.11.176-.202.134L2.614 8.254l-.042-.028a.147.147 0 0 1 0-.252l.042-.028z" /></svg>
                                                    </button>
                                                )}
                                                <button className="r-act-btn" title={t("report.ctx_menu.copy")} onClick={() => { copy(msg.message); toast.success(t("report.copied")); }}>
                                                    <svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" fill="currentColor" viewBox="0 0 16 16"><path d="M4 1.5H3a2 2 0 0 0-2 2V14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V3.5a2 2 0 0 0-2-2h-1v1h1a1 1 0 0 1 1 1V14a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V3.5a1 1 0 0 1 1-1h1z" /><path d="M9.5 1a.5.5 0 0 1 .5.5v1a.5.5 0 0 1-.5.5h-3a.5.5 0 0 1-.5-.5v-1a.5.5 0 0 1 .5-.5zm-3-1A1.5 1.5 0 0 0 5 1.5v1A1.5 1.5 0 0 0 6.5 4h3A1.5 1.5 0 0 0 11 2.5v-1A1.5 1.5 0 0 0 9.5 0z" /></svg>
                                                </button>
                                                {/* Change 'can_delete' to 'msg.can_delete' */}
                                                {isOwn && !msg.is_initial && (msg.can_delete === true) && (
                                                    <button
                                                        className="r-act-btn r-act-btn--danger"
                                                        title={t("report.ctx_menu.delete")}
                                                        onClick={() => openDelMsg(msg)}
                                                    >
                                                        <svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" fill="currentColor" viewBox="0 0 16 16">
                                                            <path d="M6.5 1h3a.5.5 0 0 1 .5.5v1H6v-1a.5.5 0 0 1 .5-.5M11 2.5v-1A1.5 1.5 0 0 0 9.5 0h-3A1.5 1.5 0 0 0 5 1.5v1H1.5a.5.5 0 0 0 0 1h.538l.853 10.66A2 2 0 0 0 4.885 16h6.23a2 2 0 0 0 1.994-1.84l.853-10.66h.538a.5.5 0 0 0 0-1z" />
                                                        </svg>
                                                    </button>
                                                )}
                                            </div>
                                        )}
                                    </div>

                                    {/* Body */}
                                    {msg.is_deleted
                                        ? <p className="r-deleted">🗑️ {t("report.msg_deleted") || "This message was deleted."}</p>
                                        : <MarkdownContent text={msg.message} className="r-bubble-body" />
                                    }

                                    {/* Files */}
                                    {msgFiles.length > 0 && (
                                        <div className="r-file-list">
                                            {msgFiles.map(f => (
                                                <div key={f.id} className="r-file-chip">
                                                    <span className="r-file-emoji">{fileEmoji(f.file_type)}</span>
                                                    <div className="r-file-info">
                                                        <span className="r-file-name">{f.file_name}</span>
                                                        <span className="r-file-size">{(f.file_size / 1024).toFixed(1)} KB</span>
                                                    </div>
                                                    <div className="r-file-acts">
                                                        <a href={f.public_url} target="_blank" rel="noopener noreferrer" className="r-file-act">
                                                            <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" fill="currentColor" viewBox="0 0 16 16"><path d="M10.5 8a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0" /><path d="M0 8s3-5.5 8-5.5S16 8 16 8s-3 5.5-8 5.5S0 8 0 8m8 3.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7" /></svg>
                                                        </a>
                                                        <button className="r-file-act" onClick={() => downloadFile(f.public_url, f.file_name)}>
                                                            <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" fill="currentColor" viewBox="0 0 16 16"><path d="M.5 9.9a.5.5 0 0 1 .5.5v2.5a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-2.5a.5.5 0 0 1 1 0v2.5a2 2 0 0 1-2 2H2a2 2 0 0 1-2-2v-2.5a.5.5 0 0 1 .5-.5" /><path d="M7.646 11.854a.5.5 0 0 0 .708 0l3-3a.5.5 0 0 0-.708-.708L8.5 10.293V1.5a.5.5 0 0 0-1 0v8.793L5.354 8.146a.5.5 0 1 0-.708.708z" /></svg>
                                                        </button>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            </div>
                        );
                    })}
                    <div ref={messageEndRef} />
                </main>

                {/* Compose */}
                <footer className="r-compose">
                    {replyTarget && (
                        <div className="r-reply-bar">
                            <svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" fill="currentColor" viewBox="0 0 16 16">
                                <path d="M5.921 11.9 1.353 8.62a.719.719 0 0 1 0-1.238L5.921 4.1A.716.716 0 0 1 7 4.719V6c1.5 0 6 0 7 8-2.5-4.5-7-4-7-4v1.281c0 .56-.606.898-1.079.62z" />
                            </svg>
                            <div className="r-reply-bar-text">
                                <span className="r-reply-bar-to">{t("report.replying_to")} <strong>{replyTarget.authorName}</strong></span>
                                <span className="r-reply-bar-preview">{replyTarget.preview}</span>
                            </div>
                            <button className="r-reply-cancel" onClick={() => setReplyTarget(null)}>
                                <svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" fill="currentColor" viewBox="0 0 16 16">
                                    <path d="M4.646 4.646a.5.5 0 0 1 .708 0L8 7.293l2.646-2.647a.5.5 0 0 1 .708.708L8.707 8l2.647 2.646a.5.5 0 0 1-.708.708L8 8.707l-2.646 2.647a.5.5 0 0 1-.708-.708L7.293 8 4.646 5.354a.5.5 0 0 1 0-.708z" />
                                </svg>
                            </button>
                        </div>
                    )}

                    {stagedFiles.length > 0 && (
                        <div className="r-staged-files">
                            {stagedFiles.map((f, i) => (
                                <div key={i} className="r-staged-chip">
                                    <span>{fileEmoji(f.type)}</span>
                                    <span className="r-staged-name">{f.name}</span>
                                    <button className="r-staged-rm" onClick={() => setStagedFiles(p => p.filter((_, j) => j !== i))}>
                                        <svg xmlns="http://www.w3.org/2000/svg" width="10" height="10" fill="currentColor" viewBox="0 0 16 16"><path d="M2.146 2.854a.5.5 0 1 1 .708-.708L8 7.293l5.146-5.147a.5.5 0 0 1 .708.708L8.707 8l5.147 5.146a.5.5 0 0 1-.708.708L8 8.707l-5.146 5.147a.5.5 0 0 1-.708-.708L7.293 8z" /></svg>
                                    </button>
                                </div>
                            ))}
                        </div>
                    )}

                    <div className="r-input-row">
                        <input ref={fileInputRef} type="file" multiple accept={FILE_ACCEPT} style={{ display: "none" }} onChange={handleFileChange} />
                        <button className="r-attach-btn" onClick={() => fileInputRef.current?.click()} title={t("post.attach")}>
                            <svg xmlns="http://www.w3.org/2000/svg" width="17" height="17" fill="currentColor" viewBox="0 0 16 16">
                                <path d="M4.5 3a2.5 2.5 0 0 1 5 0v9a1.5 1.5 0 0 1-3 0V5a.5.5 0 0 1 1 0v7a.5.5 0 0 0 1 0V3a1.5 1.5 0 1 0-3 0v9a2.5 2.5 0 0 0 5 0V5a.5.5 0 0 1 1 0v7a3.5 3.5 0 1 1-7 0z" />
                            </svg>
                        </button>
                        <input ref={inputRef} className="r-input" type="text" value={newMessage}
                            onChange={e => setNewMessage(e.target.value)}
                            onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); handleSend(e); } }}
                            placeholder={replyTarget ? `${t("report.replying_to")} ${replyTarget.authorName}…` : t("report.reply_bar.placeholder")}
                            maxLength={2000} />
                        <button
                            className={`r-send-btn${(newMessage.trim() || stagedFiles.length) && !cooldown ? " r-send-btn--on" : ""}`}
                            onClick={handleSend}
                            title={t("report.reply_bar.send")}
                            disabled={(!newMessage.trim() && !stagedFiles.length) || cooldown}
                        >
                            {cooldown
                                ? <span className="r-cooldown">{cooldownSecs}</span>
                                : <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" viewBox="0 0 16 16"><path d="M15.964.686a.5.5 0 0 0-.65-.65L.767 5.855H.766l-.452.18a.5.5 0 0 0-.082.887l.41.26.001.002 4.995 3.178 3.178 4.995.002.002.26.41a.5.5 0 0 0 .886-.083zm-1.833 1.89L6.637 10.07l-.215-.338a.5.5 0 0 0-.154-.154l-.338-.215 7.494-7.494 1.178-.471z" /></svg>
                            }
                        </button>
                    </div>
                </footer>
            </div>
        </div>
    );
}
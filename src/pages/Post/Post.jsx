import Button from "../../components/Button/Button";
import Dropdown from "../../components/Dropdown/Dropdown";
import Modal from "../../components/Modal/Modal";
import TextInput from "../../components/TextInput/TextInput";
import useDocumentTitle from "../../contexts/useDocumentTitle";
import "./Post.css"
import { useEffect, useState, useRef, useMemo, useCallback } from "react";
import { useTranslation } from "../../contexts/TranslationContext";
import PageTitle from "../../components/PageTitle/PageTitle";
import MobilePageHeader from "../../components/MobilePageHeader/MobilePageHeader";
import { useTheme } from "../../contexts/ThemeContext";
import { useAuth } from "../../contexts/AuthContext";
import { useNavigate } from "react-router-dom";
import { checkProfanityWithPurgoMalum } from "../../utils/profanityCheck";
import LoadingSpinnyThing from "../../components/LoadingSpinnyThing/LoadingSpinnyThing";
import { useToast } from "../../components/Toast/Toast";
import { useSupabaseReports as useLocalReports } from "../../hooks/useSupabaseReports";
import { useReportFiles } from "../../hooks/useReportFiles";

// ── Draft cookie helpers ──────────────────────────────────────────────────────
const DRAFT_COOKIE_KEY = "report_drafts_v1";
const MAX_DRAFTS = 10;
const COOKIE_EXPIRES_DAYS = 30;

function getCookieDrafts() {
    try {
        const raw = document.cookie
            .split("; ")
            .find((row) => row.startsWith(DRAFT_COOKIE_KEY + "="));
        if (!raw) return [];
        return JSON.parse(decodeURIComponent(raw.split("=").slice(1).join("=")));
    } catch {
        return [];
    }
}

function setCookieDrafts(drafts) {
    const expires = new Date();
    expires.setDate(expires.getDate() + COOKIE_EXPIRES_DAYS);
    document.cookie = `${DRAFT_COOKIE_KEY}=${encodeURIComponent(
        JSON.stringify(drafts)
    )}; expires=${expires.toUTCString()}; path=/; SameSite=Lax`;
}

function saveDraftToCookie(draft) {
    const drafts = getCookieDrafts();
    const now = Date.now();
    const newDraft = { ...draft, id: now, savedAt: now };
    // Prepend newest, cap at MAX_DRAFTS
    const updated = [newDraft, ...drafts].slice(0, MAX_DRAFTS);
    setCookieDrafts(updated);
    return newDraft;
}

function deleteDraftFromCookie(draftId) {
    const drafts = getCookieDrafts().filter((d) => d.id !== draftId);
    setCookieDrafts(drafts);
}

function updateDraftInCookie(draftId, patch) {
    const drafts = getCookieDrafts().map((d) =>
        d.id === draftId ? { ...d, ...patch, savedAt: Date.now() } : d
    );
    setCookieDrafts(drafts);
}

function formatDraftDate(ts) {
    const d = new Date(ts);
    const now = new Date();
    const diffMs = now - d;
    const diffMin = Math.floor(diffMs / 60000);
    const diffHr = Math.floor(diffMs / 3600000);
    const diffDay = Math.floor(diffMs / 86400000);
    if (diffMin < 1) return "Just now";
    if (diffMin < 60) return `${diffMin}m ago`;
    if (diffHr < 24) return `${diffHr}h ago`;
    if (diffDay < 7) return `${diffDay}d ago`;
    return d.toLocaleDateString([], { month: "short", day: "numeric" });
}

// ── Departments config ────────────────────────────────────────────────────────
const deptsConfig = [
    { id: 0, name: "post.departments.select", icon: "", value: "" },
    { id: 1, name: "post.departments.facilities", icon: "🏫", value: "Facilities" },
    { id: 2, name: "post.departments.faculty", icon: "🧑‍🏫", value: "Faculty" },
    { id: 3, name: "post.departments.itdept", icon: "🧑‍💻", value: "IT Department" },
    { id: 4, name: "post.departments.curriculum", icon: "🍎", value: "Curriculum" },
    { id: 5, name: "post.departments.grading", icon: "🈴", value: "Grading" },
    { id: 6, name: "post.departments.sdfo", icon: "👮", value: "SDFO" },
    { id: 7, name: "post.departments.cgcc", icon: "🌸", value: "CGCC" },
    { id: 8, name: "post.departments.enrollment", icon: "💸", value: "Enrollment" },
    { id: 9, name: "post.departments.speakup", icon: "📢", value: "SpeakUp" },
    { id: 10, name: "post.departments.others", icon: "👤", value: "Others" },
];

export default function Post() {
    const toast = useToast();
    const { t, language, isRTL } = useTranslation();
    const { user, role } = useAuth();
    const navigate = useNavigate();
    useDocumentTitle(t("post.header"));

    const { isDarkMode } = useTheme();
    const setThemeColor = (color) => {
        let el = document.querySelector('meta[name="theme-color"]');
        if (!el) {
            el = document.createElement("meta");
            el.setAttribute("name", "theme-color");
            document.head.appendChild(el);
        }
        el.setAttribute("content", color);
    };
    isDarkMode ? setThemeColor("#222222") : setThemeColor("#6A6D6F");

    // ── Form state ────────────────────────────────────────────────────────────
    const [selectedDept, setSelectedDept] = useState(null);
    const [subject, setSubject] = useState("");
    const [message, setMessage] = useState("");
    const [attachedFiles, setAttachedFiles] = useState([]);
    const [checkingProfanity, setCheckingProfanity] = useState(false);
    const [activeDraftId, setActiveDraftId] = useState(null); // currently loaded draft

    // ── Draft state ───────────────────────────────────────────────────────────
    const [drafts, setDrafts] = useState([]);
    const [draftsOpen, setDraftsOpen] = useState(false);
    const [deleteConfirmId, setDeleteConfirmId] = useState(null);
    const autoSaveTimer = useRef(null);

    // ── Modal states ──────────────────────────────────────────────────────────
    const [shareModalVisible, setShareModalVisible] = useState(false);
    const [profanityModalVisible, setProfanityModalVisible] = useState(false);
    const [guidelineModalVisible, setGuidelineModalVisible] = useState(false);
    const [profanityData, setProfanityData] = useState(null);
    const [pendingPostData, setPendingPostData] = useState(null);

    const fileInputRef = useRef(null);
    const { createReport, loading: submitLoading } = useLocalReports();
    const { uploadFiles, uploading: fileUploading } = useReportFiles();

    const isAdminOrSuperAdmin = role === "admin" || role === "super_admin";
    const isAnnouncement = selectedDept?.value === "Announcement";
    const isFormDirty = subject.trim() || message.trim() || selectedDept?.value;

    const translatedDepts = useMemo(() => {
        let items = deptsConfig.map((dept) => ({
            id: dept.id,
            name: t(dept.name),
            icon: dept.icon,
            value: dept.value,
        }));
        if (isAdminOrSuperAdmin) {
            items.push({ id: 100, name: t("post.departments.announcement"), icon: "🚨", value: "Announcement" });
        }
        return items;
    }, [t, language, isAdminOrSuperAdmin]);

    // ── Load drafts from cookie on mount ──────────────────────────────────────
    useEffect(() => {
        setDrafts(getCookieDrafts());
    }, []);

    // ── Auto-save draft every 30s if form is dirty ────────────────────────────
    useEffect(() => {
        if (!isFormDirty) return;
        clearTimeout(autoSaveTimer.current);
        autoSaveTimer.current = setTimeout(() => {
            handleAutoSave();
        }, 30000);
        return () => clearTimeout(autoSaveTimer.current);
    }, [subject, message, selectedDept]);

    const handleAutoSave = useCallback(() => {
        if (!isFormDirty) return;
        const draftPayload = {
            deptId: selectedDept?.id ?? null,
            deptValue: selectedDept?.value ?? "",
            deptIcon: selectedDept?.icon ?? "",
            deptName: selectedDept?.name ?? "",
            subject,
            message,
            label: subject.trim() || message.trim().slice(0, 40) || "Untitled draft",
        };
        if (activeDraftId) {
            updateDraftInCookie(activeDraftId, draftPayload);
            setDrafts(getCookieDrafts());
        }
        // (silent — only auto-updates if an existing draft is loaded)
    }, [subject, message, selectedDept, activeDraftId, isFormDirty]);

    // ── Save draft manually ───────────────────────────────────────────────────
    const handleSaveDraft = () => {
        if (!isFormDirty) {
            toast.error(t("post.draft_empty") || "Nothing to save as a draft.");
            return;
        }
        const draftPayload = {
            deptId: selectedDept?.id ?? null,
            deptValue: selectedDept?.value ?? "",
            deptIcon: selectedDept?.icon ?? "",
            deptName: selectedDept?.name ?? "",
            subject,
            message,
            label: subject.trim() || message.trim().slice(0, 40) || "Untitled draft",
        };
        let saved;
        if (activeDraftId) {
            updateDraftInCookie(activeDraftId, draftPayload);
            saved = getCookieDrafts().find((d) => d.id === activeDraftId);
        } else {
            saved = saveDraftToCookie(draftPayload);
            setActiveDraftId(saved.id);
        }
        setDrafts(getCookieDrafts());
        toast.success(t("post.draft_saved") || "Draft saved!");
    };

    // ── Load a draft into form ────────────────────────────────────────────────
    const handleLoadDraft = (draft) => {
        // Restore dept selection
        const matchedDept = translatedDepts.find((d) => d.id === draft.deptId) ?? null;
        setSelectedDept(matchedDept);
        setSubject(draft.subject || "");
        setMessage(draft.message || "");
        setAttachedFiles([]);
        setActiveDraftId(draft.id);
        setDraftsOpen(false);
        toast.success(t("post.draft_loaded") || "Draft loaded!");
    };

    // ── Delete a draft ────────────────────────────────────────────────────────
    const handleDeleteDraft = (draftId) => {
        deleteDraftFromCookie(draftId);
        if (activeDraftId === draftId) setActiveDraftId(null);
        setDrafts(getCookieDrafts());
        setDeleteConfirmId(null);
        toast.success(t("post.draft_deleted") || "Draft deleted.");
    };

    // ── Clear form ────────────────────────────────────────────────────────────
    const clearForm = () => {
        setSelectedDept(null);
        setSubject("");
        setMessage("");
        setAttachedFiles([]);
        setActiveDraftId(null);
    };

    // ── File handling ─────────────────────────────────────────────────────────
    const handleAttachClick = () => fileInputRef.current?.click();

    const handleFileChange = (event) => {
        const files = Array.from(event.target.files);
        const valid = files.filter((f) => f.size <= 10 * 1024 * 1024);
        if (valid.length !== files.length)
            alert(t("post.file_size_warning") || "Some files exceed 10MB and were not added.");
        setAttachedFiles((prev) => [...prev, ...valid]);
        event.target.value = "";
    };

    const handleRemoveFile = (i) =>
        setAttachedFiles((prev) => prev.filter((_, idx) => idx !== i));

    // ── Submit (define BEFORE handlePost) ────────────────────────────────────────
    const submitPost = useCallback(async (postData) => {
        const { data, error } = await createReport(postData);

        if (error) {
            console.error('Error submitting report:', error);
            toast.error(t("post.submit_error"));
        } else {
            if (attachedFiles.length > 0) {
                const { error: fileError } = await uploadFiles(
                    attachedFiles,
                    data.id,
                    user.id
                );
                if (fileError) {
                    console.error('File upload error:', fileError);
                    toast.error("Report submitted but some files failed to upload.");
                }
            }

            setSelectedDept(null);
            setSubject("");
            setMessage("");
            setAttachedFiles([]);

            navigate(`/report/${data.id}`);
        }
    }, [createReport, uploadFiles, attachedFiles, user, toast, t, navigate]);

    const handlePost = useCallback(async () => {
        if (!selectedDept || selectedDept.id === 0 || !selectedDept.value) {
            toast.error(t("post.select_department_error"));
            return;
        }
        if (!subject || subject.trim() === '') {
            toast.error(t('post.subject_error'));
            return;
        }
        if (!message || message.trim() === '') {
            toast.error(t('post.message_error'));
            return;
        }

        setCheckingProfanity(true);

        try {
            const subjectCheck = await checkProfanityWithPurgoMalum(subject);
            const messageCheck = await checkProfanityWithPurgoMalum(message);
            const hasProfanity = subjectCheck.hasProfanity || messageCheck.hasProfanity;

            if (hasProfanity) {
                setProfanityData({ subject: subjectCheck, message: messageCheck });
                setPendingPostData({
                    recipient: selectedDept.value,
                    subject,
                    message,
                    icon: selectedDept.icon || '📝',
                    allowSharing: false
                });
                setProfanityModalVisible(true);
                return;
            }

            await submitPost({
                recipient: selectedDept.value,
                subject: subject.trim(),
                message: message.trim(),
                icon: selectedDept.icon || '📝',
                allowSharing: false
            });

        } catch (error) {
            console.error('Profanity check error:', error);
            toast.error(t("post.profanity_check_error") || "Unable to check profanity");
        } finally {
            setCheckingProfanity(false);
        }
    }, [selectedDept, subject, message, toast, t, submitPost]);

    const handleEditPost = useCallback(() => {
        setProfanityModalVisible(false);
        setProfanityData(null);
        setPendingPostData(null);
    }, []);

    const handlePostAnyway = useCallback(async () => {
        if (pendingPostData) {
            setProfanityModalVisible(false);
            await submitPost(pendingPostData);
            setProfanityData(null);
            setPendingPostData(null);
        }
    }, [pendingPostData, submitPost]);

    const isLoading = submitLoading || checkingProfanity || fileUploading;

    // ── Render ────────────────────────────────────────────────────────────────
    return (
        <>
            <MobilePageHeader title={t("post.title")} />
            <div className="page-cont" style={{ direction: isRTL ? "rtl" : "ltr" }}>
                <div className="post-page-header">
                    <PageTitle title={t("post.title")} />
                    {/* Draft badge */}
                    {activeDraftId && (
                        <span className="post-draft-badge">
                            <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" fill="currentColor" viewBox="0 0 16 16">
                                <path d="M15.502 1.94a.5.5 0 0 1 0 .706L14.459 3.69l-2-2L13.502.646a.5.5 0 0 1 .707 0l1.293 1.293zm-1.75 2.456-2-2L4.939 9.21a.5.5 0 0 0-.121.196l-.805 2.414a.25.25 0 0 0 .316.316l2.414-.805a.5.5 0 0 0 .196-.12l6.813-6.814z" />
                                <path fillRule="evenodd" d="M1 13.5A1.5 1.5 0 0 0 2.5 15h11a1.5 1.5 0 0 0 1.5-1.5v-6a.5.5 0 0 0-1 0v6a.5.5 0 0 1-.5.5h-11a.5.5 0 0 1-.5-.5v-11a.5.5 0 0 1 .5-.5H9a.5.5 0 0 0 0-1H2.5A1.5 1.5 0 0 0 1 2.5z" />
                            </svg>
                            Draft
                        </span>
                    )}
                </div>

                {/* ── Form card ── */}
                <div className="post-card">
                    <div className="post-form-cont">
                        <Dropdown
                            items={translatedDepts}
                            onSelect={setSelectedDept}
                            selectedId={selectedDept?.id}
                            placeholder={t("post.departments.select")}
                        />
                        <TextInput
                            firstType="short"
                            firstLength="100"
                            placeholder={t("post.subject")}
                            value={subject}
                            onChange={(e) => setSubject(e.target.value)}
                        />
                    </div>

                    <div className="post-form-cont">
                        <TextInput
                            firstType="long"
                            firstLength="2000"
                            placeholder={t("post.message")}
                            enableMarkdown={true}
                            value={message}
                            onChange={(e) => setMessage(e.target.value)}
                        />
                    </div>

                    {/* Attached files */}
                    {attachedFiles.length > 0 && (
                        <div className="attached-files">
                            <p className="attached-files-label">
                                <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" fill="currentColor" viewBox="0 0 16 16" style={{ marginRight: 4 }}>
                                    <path d="M4.5 3a2.5 2.5 0 0 1 5 0v9a1.5 1.5 0 0 1-3 0V5a.5.5 0 0 1 1 0v7a.5.5 0 0 0 1 0V3a1.5 1.5 0 1 0-3 0v9a2.5 2.5 0 0 0 5 0V5a.5.5 0 0 1 1 0v7a3.5 3.5 0 1 1-7 0z" />
                                </svg>
                                {attachedFiles.length} file{attachedFiles.length !== 1 ? "s" : ""} attached
                            </p>
                            {attachedFiles.map((file, index) => (
                                <div key={index} className="file-item">
                                    <span className="file-item-name">
                                        <span className="file-item-icon">
                                            {file.type.startsWith("image/") ? "🖼️" :
                                                file.type === "application/pdf" ? "📕" : "📄"}
                                        </span>
                                        {file.name}
                                        <span className="file-item-size">
                                            {(file.size / 1024).toFixed(1)} KB
                                        </span>
                                    </span>
                                    <button onClick={() => handleRemoveFile(index)} className="remove-file-btn" aria-label="Remove file">
                                        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" class="bi bi-trash3" viewBox="0 0 16 16">
                                            <path d="M6.5 1h3a.5.5 0 0 1 .5.5v1H6v-1a.5.5 0 0 1 .5-.5M11 2.5v-1A1.5 1.5 0 0 0 9.5 0h-3A1.5 1.5 0 0 0 5 1.5v1H1.5a.5.5 0 0 0 0 1h.538l.853 10.66A2 2 0 0 0 4.885 16h6.23a2 2 0 0 0 1.994-1.84l.853-10.66h.538a.5.5 0 0 0 0-1zm1.958 1-.846 10.58a1 1 0 0 1-.997.92h-6.23a1 1 0 0 1-.997-.92L3.042 3.5zm-7.487 1a.5.5 0 0 1 .528.47l.5 8.5a.5.5 0 0 1-.998.06L5 5.03a.5.5 0 0 1 .47-.53Zm5.058 0a.5.5 0 0 1 .47.53l-.5 8.5a.5.5 0 1 1-.998-.06l.5-8.5a.5.5 0 0 1 .528-.47M8 4.5a.5.5 0 0 1 .5.5v8.5a.5.5 0 0 1-1 0V5a.5.5 0 0 1 .5-.5" />
                                        </svg>
                                    </button>
                                </div>
                            ))}
                        </div>
                    )}

                    {/* ── Bottom action bar ── */}
                    <div className="post-form-cont bottom">
                        <div className="post-form-attach-cont">
                            <input type="file" ref={fileInputRef} onChange={handleFileChange} multiple style={{ display: "none" }}
                                accept="image/png,image/jpeg,image/jpg,application/pdf,text/plain,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document" />
                            <Button variant="secondary" text={t("post.attach")}
                                icon={<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" fill="currentColor" viewBox="0 0 16 16"><path d="M4.5 3a2.5 2.5 0 0 1 5 0v9a1.5 1.5 0 0 1-3 0V5a.5.5 0 0 1 1 0v7a.5.5 0 0 0 1 0V3a1.5 1.5 0 1 0-3 0v9a2.5 2.5 0 0 0 5 0V5a.5.5 0 0 1 1 0v7a3.5 3.5 0 1 1-7 0z" /></svg>}
                                extraClass="post-form-submit-cont-bttn" onClick={handleAttachClick} disabled={isLoading} />
                            {/*
                            <Button variant="secondary" text={t("post.sharesettings")}
                                icon={<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" fill="currentColor" viewBox="0 0 16 16"><path d="M10.5 8a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0" /><path d="M0 8s3-5.5 8-5.5S16 8 16 8s-3 5.5-8 5.5S0 8 0 8m8 3.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7" /></svg>}
                                extraClass="post-form-submit-cont-bttn" onClick={() => setShareModalVisible(true)}
                                enabled={(isLoading || isAnnouncement) ? "disabled" : undefined} />
                            */}
                        </div>
                        <div className="post-form-submit-cont">
                            <Button variant="secondary" text={t("post.save")}
                                icon={<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" fill="currentColor" viewBox="0 0 16 16"><path d="M1.5 0h11.586a1.5 1.5 0 0 1 1.06.44l1.415 1.414A1.5 1.5 0 0 1 16 2.914V14.5a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 0 14.5v-13A1.5 1.5 0 0 1 1.5 0M1 1.5v13a.5.5 0 0 0 .5.5H2v-4.5A1.5 1.5 0 0 1 3.5 9h9a1.5 1.5 0 0 1 1.5 1.5V15h.5a.5.5 0 0 0 .5-.5V2.914a.5.5 0 0 0-.146-.353l-1.415-1.415A.5.5 0 0 0 13.086 1H13v3.5A1.5 1.5 0 0 1 11.5 6h-7A1.5 1.5 0 0 1 3 4.5V1H1.5a.5.5 0 0 0-.5.5m9.5-.5a.5.5 0 0 0-.5.5v3a.5.5 0 0 0 .5.5h1a.5.5 0 0 0 .5-.5v-3a.5.5 0 0 0-.5-.5z" /></svg>}
                                extraClass="post-form-submit-cont-bttn" onClick={handleSaveDraft} disabled={isLoading} />
                            <Button variant="primary"
                                text={fileUploading ? "Uploading…" : checkingProfanity ? t("post.checking") : submitLoading ? t("post.posting") : t("post.post")}
                                icon={isLoading ? <LoadingSpinnyThing size="18" /> : <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" fill="currentColor" viewBox="0 0 16 16"><path d="M15.964.686a.5.5 0 0 0-.65-.65L.767 5.855H.766l-.452.18a.5.5 0 0 0-.082.887l.41.26.001.002 4.995 3.178 3.178 4.995.002.002.26.41a.5.5 0 0 0 .886-.083zm-1.833 1.89L6.637 10.07l-.215-.338a.5.5 0 0 0-.154-.154l-.338-.215 7.494-7.494 1.178-.471z" /></svg>}
                                extraClass="post-form-submit-cont-bttn" onClick={handlePost} disabled={isLoading} />
                        </div>
                    </div>
                </div>

                {/* ── Warning ── */}
                <div className="post-form-warning">
                    <div className="post-form-warning-icon-cont">
                        <svg xmlns="http://www.w3.org/2000/svg" width="36" height="36" fill="currentColor" viewBox="0 0 16 16">
                            <path d="M8.982 1.566a1.13 1.13 0 0 0-1.96 0L.165 13.233c-.457.778.091 1.767.98 1.767h13.713c.889 0 1.438-.99.98-1.767zM8 5c.535 0 .954.462.9.995l-.35 3.507a.552.552 0 0 1-1.1 0L7.1 5.995A.905.905 0 0 1 8 5m.002 6a1 1 0 1 1 0 2 1 1 0 0 1 0-2" />
                        </svg>
                    </div>
                    <div className="post-form-warning-text-cont">
                        <p>{t("post.warning")}</p>
                        <p className="post-form-warning-text-cont-show-guidelines" onClick={() => setGuidelineModalVisible(true)}>
                            {t("post.warning_link")}
                        </p>
                        {isAnnouncement && (
                            <p style={{ color: "var(--warning)", marginTop: 8 }}>
                                {t("post.announcement_warning") || "⚠️ Announcements are visible to everyone. Share settings are disabled."}
                            </p>
                        )}
                    </div>
                </div>

                {/* ── Drafts section ── */}
                <div className="post-drafts-section">
                    <button
                        className="post-drafts-toggle"
                        onClick={() => setDraftsOpen((o) => !o)}
                        aria-expanded={draftsOpen}
                    >
                        <span className="post-drafts-toggle-left">
                            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" viewBox="0 0 16 16">
                                <path d="M15.502 1.94a.5.5 0 0 1 0 .706L14.459 3.69l-2-2L13.502.646a.5.5 0 0 1 .707 0l1.293 1.293zm-1.75 2.456-2-2L4.939 9.21a.5.5 0 0 0-.121.196l-.805 2.414a.25.25 0 0 0 .316.316l2.414-.805a.5.5 0 0 0 .196-.12l6.813-6.814z" />
                                <path fillRule="evenodd" d="M1 13.5A1.5 1.5 0 0 0 2.5 15h11a1.5 1.5 0 0 0 1.5-1.5v-6a.5.5 0 0 0-1 0v6a.5.5 0 0 1-.5.5h-11a.5.5 0 0 1-.5-.5v-11a.5.5 0 0 1 .5-.5H9a.5.5 0 0 0 0-1H2.5A1.5 1.5 0 0 0 1 2.5z" />
                            </svg>
                            {t("post.drafts_header") || "Drafts"}
                            {drafts.length > 0 && (
                                <span className="post-drafts-count">{drafts.length}</span>
                            )}
                        </span>
                        <svg
                            xmlns="http://www.w3.org/2000/svg" width="14" height="14" fill="currentColor" viewBox="0 0 16 16"
                            style={{ transform: draftsOpen ? "rotate(180deg)" : "rotate(0deg)", transition: "transform 0.2s ease" }}
                        >
                            <path fillRule="evenodd" d="M1.646 4.646a.5.5 0 0 1 .708 0L8 10.293l5.646-5.647a.5.5 0 0 1 .708.708l-6 6a.5.5 0 0 1-.708 0l-6-6a.5.5 0 0 1 0-.708z" />
                        </svg>
                    </button>

                    {draftsOpen && (
                        <div className="post-drafts-list">
                            {drafts.length === 0 ? (
                                <div className="post-drafts-empty">
                                    <span>✏️</span>
                                    <p>{t("post.drafts_warning") || "No drafts saved yet. Save a draft to continue later."}</p>
                                </div>
                            ) : (
                                drafts.map((draft) => (
                                    <div
                                        key={draft.id}
                                        className={`post-draft-item${activeDraftId === draft.id ? " post-draft-item--active" : ""}`}
                                    >
                                        <div className="post-draft-item-icon">
                                            {draft.deptIcon || "📝"}
                                        </div>
                                        <div className="post-draft-item-body" onClick={() => handleLoadDraft(draft)}>
                                            <span className="post-draft-item-label">{draft.label || "Untitled draft"}</span>
                                            <span className="post-draft-item-meta">
                                                {draft.deptValue || "No dept"} · {formatDraftDate(draft.savedAt)}
                                            </span>
                                        </div>
                                        {deleteConfirmId === draft.id ? (
                                            <div className="post-draft-delete-confirm">
                                                <span>{t("post.delete.delete")}</span>
                                                <button className="post-draft-confirm-yes" onClick={() => handleDeleteDraft(draft.id)}>{t("post.delete.yes")}</button>
                                                <button className="post-draft-confirm-no" onClick={() => setDeleteConfirmId(null)}>{t("post.delete.no")}</button>
                                            </div>
                                        ) : (
                                            <button
                                                className="post-draft-delete-btn"
                                                onClick={() => setDeleteConfirmId(draft.id)}
                                                aria-label="Delete draft"
                                            >
                                                <svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" fill="currentColor" viewBox="0 0 16 16">
                                                    <path d="M5.5 5.5A.5.5 0 0 1 6 6v6a.5.5 0 0 1-1 0V6a.5.5 0 0 1 .5-.5m2.5 0a.5.5 0 0 1 .5.5v6a.5.5 0 0 1-1 0V6a.5.5 0 0 1 .5-.5m3 .5a.5.5 0 0 0-1 0v6a.5.5 0 0 0 1 0z" />
                                                    <path d="M14.5 3a1 1 0 0 1-1 1H13v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V4h-.5a1 1 0 0 1-1-1V2a1 1 0 0 1 1-1H6a1 1 0 0 1 1-1h2a1 1 0 0 1 1 1h3.5a1 1 0 0 1 1 1zM4.118 4 4 4.059V13a1 1 0 0 0 1 1h6a1 1 0 0 0 1-1V4.059L11.882 4zM2.5 3h11V2h-11z" />
                                                </svg>
                                            </button>
                                        )}
                                    </div>
                                ))
                            )}
                        </div>
                    )}
                </div>
            </div>

            {/* ── Profanity Modal ── */}
            <Modal title="" canClose={false} visible={profanityModalVisible} isPopup={true}
                children={
                    <div className="post-profanity-modal-cont">
                        <h1 className="post-profanity-modal-icon">⚠️</h1>
                        <h4 style={{ margin: 0 }}>{t("post.profanity_title")}</h4>
                        <p style={{ margin: 0 }}>{t("post.profanity_body")}</p>
                        {profanityData && (
                            <div className="profanity-details">
                                {profanityData.subject.hasProfanity && <p>⚠️ {t("post.profanity_in_subject") || "Profanity detected in subject"}</p>}
                                {profanityData.message.hasProfanity && <p>⚠️ {t("post.profanity_in_message") || "Profanity detected in message"}</p>}
                            </div>
                        )}
                    </div>
                }
                actions={
                    <>
                        <Button variant="secondary" text={t("post.profanity_post")} onClick={handlePostAnyway} />
                        <Button variant="primary" text={t("post.edit")} onClick={handleEditPost} />
                    </>
                }
            />

            {/* ── Share Settings Modal ── */}
            <Modal title={t("post.sharesettings")} visible={shareModalVisible} onClose={() => setShareModalVisible(false)}
                children={
                    <div className="post-share-modal-cont">
                        <p>{t("post.share.description")}</p>
                        <div className="share-options">
                            <label><input type="checkbox" name="share" value="admin_share_to_admin" />{t("post.share.admin_share_to_admin")}</label>
                            <label><input type="checkbox" name="share" value="admin_share_to_user" />{t("post.share.admin_share_to_user")}</label>
                            <label><input type="checkbox" name="share" value="admin_can_pass" defaultChecked />{t("post.share.admin_can_pass")}</label>
                            <label><input type="checkbox" name="share" value="user_can_share" />{t("post.share.user_can_share")}</label>
                        </div>
                    </div>
                }
                actions={<Button variant="primary" text={t("common.save")} onClick={() => setShareModalVisible(false)} />}
            />

            {/* ── Guidelines Modal ── */}
            <Modal title={t("post.post_guidelines.title")} visible={guidelineModalVisible} canClose={false}
                children={
                    <div className="post-post-guidelines-cont">
                        <div className="post-post-guidelines-h"><p>{t("post.post_guidelines.subtitle")}</p></div>
                        {[
                            { emoji: "🫥", r: "r1", pts: 4 }, { emoji: "🫡", r: "r2", pts: 4 },
                            { emoji: "☝️", r: "r3", pts: 4 }, { emoji: "📸", r: "r4", pts: 5 },
                            { emoji: "🤥", r: "r5", pts: 4 }, { emoji: "🙈", r: "r6", pts: 4 },
                            { emoji: "⌚️", r: "r7", pts: 4 }, { emoji: "🏃", r: "r8", pts: 4 },
                        ].map(({ emoji, r, pts }, i) => (
                            <div key={r} className={`post-post-guidelines-i${i % 2 === 1 ? " alt" : ""}`}>
                                <div className="post-post-guideline-icon-cont"><h1 style={{ fontSize: "5rem", margin: 0 }}>{emoji}</h1></div>
                                <div className="post-post-guideline-content-cont">
                                    <h2 style={{ margin: 0 }}>{t(`post.post_guidelines.${r}.title`)}</h2>
                                    <ul style={{ padding: 0 }}>
                                        {Array.from({ length: pts }, (_, j) => (
                                            <li key={j}>{t(`post.post_guidelines.${r}.p${j + 1}`)}</li>
                                        ))}
                                    </ul>
                                </div>
                            </div>
                        ))}
                        {/* r9 – special nested structure */}
                        <div className="post-post-guidelines-i">
                            <div className="post-post-guideline-icon-cont"><h1 style={{ fontSize: "5rem", margin: 0 }}>🤫</h1></div>
                            <div className="post-post-guideline-content-cont">
                                <h2 style={{ margin: 0 }}>{t("post.post_guidelines.r9.title")}</h2>
                                {["p1", "p2"].map((p) => (
                                    <div key={p}>
                                        <h3 style={{ marginTop: 20, marginBottom: 0 }}>{t(`post.post_guidelines.r9.${p}.pr`)}</h3>
                                        <ul style={{ padding: 0, marginTop: 4 }}>
                                            {[1, 2, 3, 4, 5, 6].map((n) => {
                                                const key = `post.post_guidelines.r9.${p}.p${n}`;
                                                const val = t(key);
                                                return val && val !== key ? <li key={n}>{val}</li> : null;
                                            })}
                                        </ul>
                                    </div>
                                ))}
                            </div>
                        </div>
                        {/* r10–r13 */}
                        {[
                            { emoji: "🙅", r: "r10", pts: 8, alt: true },
                            { emoji: "👮", r: "r11", pts: 5, subtitle: true },
                        ].map(({ emoji, r, pts, alt, subtitle }) => (
                            <div key={r} className={`post-post-guidelines-i${alt ? " alt" : ""}`}>
                                <div className="post-post-guideline-icon-cont"><h1 style={{ fontSize: "5rem", margin: 0 }}>{emoji}</h1></div>
                                <div className="post-post-guideline-content-cont">
                                    <h2 style={{ margin: 0 }}>{t(`post.post_guidelines.${r}.title`)}</h2>
                                    {subtitle && <p style={{ margin: 0 }}>{t(`post.post_guidelines.${r}.subtitle`)}</p>}
                                    <ul style={{ padding: 0 }}>
                                        {Array.from({ length: pts }, (_, j) => <li key={j}>{t(`post.post_guidelines.${r}.p${j + 1}`)}</li>)}
                                    </ul>
                                </div>
                            </div>
                        ))}
                        <div className="post-post-guidelines-i alt">
                            <div className="post-post-guideline-icon-cont"><h1 style={{ fontSize: "5rem", margin: 0 }}>🤷</h1></div>
                            <div className="post-post-guideline-content-cont">
                                <h2 style={{ margin: 0 }}>{t("post.post_guidelines.r12.title")}</h2>
                                {["p1", "p2"].map((p) => (
                                    <div key={p}>
                                        <h3 style={{ marginTop: 20, marginBottom: 0 }}>{t(`post.post_guidelines.r12.${p}s`)}</h3>
                                        <div className="post-post-guideline-content-quote" style={{ marginTop: 4 }}>
                                            <p style={{ margin: 0 }}>{t(`post.post_guidelines.r12.${p}`)}</p>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                        <div className="post-post-guidelines-i">
                            <div className="post-post-guideline-icon-cont"><h1 style={{ fontSize: "5rem", margin: 0 }}>😎</h1></div>
                            <div className="post-post-guideline-content-cont">
                                <h2 style={{ margin: 0 }}>{t("post.post_guidelines.r13.title")}</h2>
                                <ul style={{ padding: 0 }}>
                                    {[1, 2, 3, 4].map((n) => (
                                        <li key={n}><b>{t(`post.post_guidelines.r13.p${n}s`)}</b>{t(`post.post_guidelines.r13.p${n}`)}</li>
                                    ))}
                                </ul>
                            </div>
                        </div>
                        <div className="post-post-guidelines-gotit-cont">
                            <Button variant="primary" text={t("post.post_guidelines.gotit")} isWide={true}
                                icon={<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" fill="currentColor" viewBox="0 0 16 16"><path d="M12.736 3.97a.733.733 0 0 1 1.047 0c.286.289.29.756.01 1.05L7.88 12.01a.733.733 0 0 1-1.065.02L3.217 8.384a.757.757 0 0 1 0-1.06.733.733 0 0 1 1.047 0l3.052 3.093 5.4-6.425z" /></svg>}
                                onClick={() => setGuidelineModalVisible(false)} />
                        </div>
                    </div>
                }
            />
        </>
    );
}
import { useEffect, useState, useMemo } from "react";
import useDocumentTitle from "../../contexts/useDocumentTitle";
import Button from "../../components/Button/Button";
import LoadingSpinnyThing from "../../components/LoadingSpinnyThing/LoadingSpinnyThing";
import { useTheme } from "../../contexts/ThemeContext";
import { useTranslation } from "../../contexts/TranslationContext";
import TextInput from "../../components/TextInput/TextInput";
import PageTitle from "../../components/PageTitle/PageTitle";
import MobilePageHeader from "../../components/MobilePageHeader/MobilePageHeader";
import { useSupabaseReports as useLocalReports } from "../../hooks/useSupabaseReports";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../contexts/AuthContext";
import "./Reports.css";
import SubmissionCard from "../../components/SubmissionCard/SubmissionCard";

const PAGE_SIZE = 50;

const STATUS_OPTIONS = ["all", "submitted", "in_progress", "resolved", "rejected"];

const STATUS_LABELS = {
    all: "submission.status.all",
    submitted: "submission.status.submitted",
    in_progress: "submission.status.in_progress",
    resolved: "submission.status.resolved",
    rejected: "submission.status.rejected",
};

const STATUS_COLORS = {
    submitted: "#F59E0B",
    in_progress: "#3B82F6",
    resolved: "#10B981",
    rejected: "#EF4444",
};
export default function Reports() {
    const { t, language, isRTL } = useTranslation();
    useDocumentTitle(t("reports.header"));
    const navigate = useNavigate();
    const { user, role } = useAuth();
    const { theme, isDarkMode } = useTheme();
    const isAdmin = role === "super_admin" || role === "admin";

    const setThemeColor = (color) => {
        let themeColor = document.querySelector('meta[name="theme-color"]');
        if (!themeColor) {
            themeColor = document.createElement("meta");
            themeColor.setAttribute("name", "theme-color");
            document.head.appendChild(themeColor);
        }
        themeColor.setAttribute("content", color);
    };
    isDarkMode ? setThemeColor("#523E24") : setThemeColor("#7D674B");

    const { reports, loading, fetchReports } = useLocalReports();

    const [searchQuery, setSearchQuery] = useState("");
    const [statusFilter, setStatusFilter] = useState("all");
    const [categoryFilter, setCategoryFilter] = useState("all");
    const [selectedIds, setSelectedIds] = useState(new Set());
    const [currentPage, setCurrentPage] = useState(1);

    // ✅ FIX: Removed redundant fetchReports() call here.
    // useSupabaseReports already auto-fetches on mount when user is available.

    // Reset page when filters change
    useEffect(() => {
        setCurrentPage(1);
        setSelectedIds(new Set());
    }, [searchQuery, statusFilter, categoryFilter]);

    // Derive unique categories from reports
    const categories = useMemo(() => {
        if (!reports) return [];
        const cats = [...new Set(reports.map((r) => r.recipient).filter(Boolean))];
        return cats;
    }, [reports]);

    // Filter reports
    const filteredReports = useMemo(() => {
        if (!reports || reports.length === 0) return [];
        return reports.filter((report) => {
            if (statusFilter !== "all" && report.status !== statusFilter) return false;
            if (categoryFilter !== "all" && report.recipient !== categoryFilter) return false;
            if (searchQuery.trim()) {
                const q = searchQuery.toLowerCase().trim();
                return (
                    report.subject?.toLowerCase().includes(q) ||
                    report.message?.toLowerCase().includes(q) ||
                    report.recipient?.toLowerCase().includes(q) ||
                    report.status?.toLowerCase().includes(q)
                );
            }
            return true;
        });
    }, [reports, searchQuery, statusFilter, categoryFilter]);

    // Pagination
    const totalPages = Math.max(1, Math.ceil(filteredReports.length / PAGE_SIZE));
    const pagedReports = filteredReports.slice(
        (currentPage - 1) * PAGE_SIZE,
        currentPage * PAGE_SIZE
    );

    // Selection helpers
    const allPageSelected =
        pagedReports.length > 0 && pagedReports.every((r) => selectedIds.has(r.id));
    const someSelected = selectedIds.size > 0;

    const toggleSelectAll = () => {
        if (allPageSelected) {
            setSelectedIds((prev) => {
                const next = new Set(prev);
                pagedReports.forEach((r) => next.delete(r.id));
                return next;
            });
        } else {
            setSelectedIds((prev) => {
                const next = new Set(prev);
                pagedReports.forEach((r) => next.add(r.id));
                return next;
            });
        }
    };

    const toggleSelect = (id, e) => {
        e.stopPropagation();
        setSelectedIds((prev) => {
            const next = new Set(prev);
            next.has(id) ? next.delete(id) : next.add(id);
            return next;
        });
    };

    const clearSelection = () => setSelectedIds(new Set());

    const handleReportNav = (reportId) => {
        navigate(`/report/${reportId}`);
    };

    const formatDate = (dateStr) => {
        if (!dateStr) return "";
        const d = new Date(dateStr);
        const now = new Date();
        const diffMs = now - d;
        const diffDays = Math.floor(diffMs / 86400000);
        if (diffDays === 0) return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
        if (diffDays < 7) return d.toLocaleDateString([], { weekday: "short" });
        return d.toLocaleDateString([], { month: "short", day: "numeric" });
    };

    if (loading) {
        return (
            <>
                <MobilePageHeader title={isAdmin ? t("reports.admin_title") : t("reports.user_title")} />
                <div className="page-cont">
                    <PageTitle title={isAdmin ? t("reports.admin_title") : t("reports.user_title")} />
                    <div className="reports-loading">
                        <LoadingSpinnyThing size={48} />
                    </div>
                </div>
            </>
        );
    }

    {/*
    // ── Non-admin: original card grid layout ──────────────────────────────────
    if (!isAdmin) {
        const handleSearchChange = (e) => setSearchQuery(e.target.value);
        return (
            <>
                <MobilePageHeader title={t("reports.user_title")} />
                <div className="page-cont">
                    <PageTitle title={t("reports.user_title")} />
                    <div className="reports-search-container">
                        <div className="reports-search-bar-cont">
                            <TextInput
                                firstType="short"
                                placeholder={t("reports.user_search")}
                                enableMarkdown={false}
                                value={searchQuery}
                                onChange={handleSearchChange}
                                icon={
                                    <span style={{ fontSize: "20px", lineHeight: 1, userSelect: "none" }}>
                                        {isRTL ? "🔎" : "🔍"}
                                    </span>
                                }
                            />
                        </div>
                        {searchQuery !== "" && (
                            <Button
                                variant="secondary"
                                icon={
                                    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" viewBox="0 0 16 16">
                                        <path d="M2.146 2.854a.5.5 0 1 1 .708-.708L8 7.293l5.146-5.147a.5.5 0 0 1 .708.708L8.707 8l5.147 5.146a.5.5 0 0 1-.708.708L8 8.707l-5.146 5.147a.5.5 0 0 1-.708-.708L7.293 8z" />
                                    </svg>
                                }
                                onClick={() => setSearchQuery("")}
                            />
                        )}
                    </div>
                    <div className="reports-reports-cont">
                        {filteredReports.length === 0 ? (
                            <div className="no-reports">
                                {searchQuery ? (
                                    <>
                                        <h1>🫙</h1>
                                        <h3>No results found</h3>
                                        <p>No reports match "{searchQuery}"</p>
                                        <Button variant="secondary" text="Clear Search" onClick={() => setSearchQuery("")} />
                                    </>
                                ) : (
                                    <>
                                        <h1>📭</h1>
                                        <h3>No reports yet</h3>
                                        <p>Create your first report to see it here</p>
                                        <Button variant="primary" text="Create Report" onClick={() => navigate("/post")} />
                                    </>
                                )}
                            </div>
                        ) : (
                            filteredReports.map((report) => (
                                <SubmissionCard
                                    key={report.id}
                                    icon={report.icon}
                                    title={report.subject}
                                    description={
                                        report.message?.length > 120
                                            ? report.message.substring(0, 120) + "..."
                                            : report.message
                                    }
                                    status={report.status}
                                    onClick={() => handleReportNav(report.id)}
                                />
                            ))
                        )}
                    </div>
                </div>
            </>
        );
    }
    */}

    const getTranslatedDept = (dept) => {
        dept = dept.toLowerCase()
        if (dept == "facilities") {
            return t("post.departments.facilities")
        } else if (dept == "faculty") {
            return t("post.departments.faculty")
        } else if (dept == "it department") {
            return t("post.departments.itdept")
        } else if (dept == "curriculum") {
            return t("post.departments.curriculum")
        } else if (dept == "grading") {
            return t("post.departments.grading")
        } else if (dept == "sdfo") {
            return t("post.departments.sdfo")
        } else if (dept == "cgcc") {
            return t("post.departments.cgcc")
        } else if (dept == "enrollment") {
            return t("post.departments.enrollment")
        } else if (dept == "speakup") {
            return t("post.departments.speakup")
        }
        else {
            return t("post.departments.others")
        }
    }

    // ── Admin: email-list UI ──────────────────────────────────────────────────
    return (
        <>
            <MobilePageHeader title={isAdmin ? t("reports.admin_title") : t("reports.user_title")} />
            <div className="page-cont">
                <PageTitle title={isAdmin ? t("reports.admin_title") : t("reports.user_title")} />

                {/* ── Toolbar ── */}
                <div className="admin-toolbar">
                    {/* Search */}
                    <div className="admin-search-wrap">
                        <TextInput
                            firstType="short"
                            placeholder={isAdmin ? t("reports.admin_search") : t("reports.user_search")}
                            enableMarkdown={false}
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            icon={
                                <span style={{ fontSize: "18px", lineHeight: 1, userSelect: "none" }}>🔍</span>
                            }
                        />
                        {searchQuery !== "" && (
                            <button className="admin-clear-btn" onClick={() => setSearchQuery("")} aria-label="Clear search">
                                <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" fill="currentColor" viewBox="0 0 16 16">
                                    <path d="M2.146 2.854a.5.5 0 1 1 .708-.708L8 7.293l5.146-5.147a.5.5 0 0 1 .708.708L8.707 8l5.147 5.146a.5.5 0 0 1-.708.708L8 8.707l-5.146 5.147a.5.5 0 0 1-.708-.708L7.293 8z" />
                                </svg>
                            </button>
                        )}
                    </div>

                    {/* Filters */}
                    <div className="admin-filters">
                        <select
                            className="admin-filter-select"
                            value={statusFilter}
                            onChange={(e) => setStatusFilter(e.target.value)}
                            aria-label="Filter by status"
                        >
                            {STATUS_OPTIONS.map((s) => (
                                <option key={s} value={s}>{t(STATUS_LABELS[s])}</option>
                            ))}
                        </select>

                        {categories.length > 0 && (
                            <select
                                className="admin-filter-select"
                                value={categoryFilter}
                                onChange={(e) => setCategoryFilter(e.target.value)}
                                aria-label="Filter by department"
                            >
                                <option value="all">{t("post.departments.all")}</option>
                                {categories.map((c) => (
                                    <option key={c} value={c}>{getTranslatedDept(c)}</option>
                                ))}
                            </select>
                        )}
                    </div>
                </div>

                {/* ── List header (select-all + count) ── */}
                <div className="admin-list-header">
                    <label className="admin-checkbox-wrap" aria-label="Select all on this page">
                        <input
                            type="checkbox"
                            className="admin-checkbox"
                            checked={allPageSelected}
                            onChange={toggleSelectAll}
                            ref={(el) => el && (el.indeterminate = !allPageSelected && pagedReports.some((r) => selectedIds.has(r.id)))}
                        />
                        <span className="admin-checkbox-custom" />
                    </label>

                    {someSelected ? (
                        <span className="admin-selection-info">
                            {selectedIds.size} {t("reports.selected")}
                            <button className="admin-deselect-btn" onClick={clearSelection}>{t("reports.clear")}</button>
                        </span>
                    ) : (
                        <span className="admin-report-count">
                            {filteredReports.length} {t("reports.reports")}
                            {(statusFilter !== "all" || categoryFilter !== "all" || searchQuery) ? ` ${reports.filtered}` : ""}
                        </span>
                    )}
                </div>

                {/* ── Report rows ── */}
                <div className="admin-report-list">
                    {pagedReports.length === 0 ? (
                        <div className="no-reports admin-no-reports">
                            <h1>{searchQuery || statusFilter !== "all" || categoryFilter !== "all" ? "🫙" : "📭"}</h1>
                            <h3>{searchQuery || statusFilter !== "all" || categoryFilter !== "all" ? "No results found" : "No reports yet"}</h3>
                            <p>
                                {searchQuery || statusFilter !== "all" || categoryFilter !== "all"
                                    ? "Try adjusting your filters or search query."
                                    : "Reports submitted by users will appear here."}
                            </p>
                            {(searchQuery || statusFilter !== "all" || categoryFilter !== "all") && (
                                <Button
                                    variant="secondary"
                                    text="Clear Filters"
                                    onClick={() => { setSearchQuery(""); setStatusFilter("all"); setCategoryFilter("all"); }}
                                />
                            )}
                        </div>
                    ) : (
                        pagedReports.map((report) => {
                            const isSelected = selectedIds.has(report.id);
                            const statusColor = STATUS_COLORS[report.status] || "#9CA3AF";
                            return (
                                <div
                                    key={report.id}
                                    className={`admin-report-row${isSelected ? " admin-report-row--selected" : ""}`}
                                    onClick={() => handleReportNav(report.id)}
                                    role="row"
                                    tabIndex={0}
                                    onKeyDown={(e) => e.key === "Enter" && handleReportNav(report.id)}
                                >
                                    {/* Checkbox */}
                                    <label
                                        className="admin-checkbox-wrap"
                                        onClick={(e) => e.stopPropagation()}
                                        aria-label={`Select report ${report.subject}`}
                                    >
                                        <input
                                            type="checkbox"
                                            className="admin-checkbox"
                                            checked={isSelected}
                                            onChange={(e) => toggleSelect(report.id, e)}
                                        />
                                        <span className="admin-checkbox-custom" />
                                    </label>

                                    {/* Icon / Avatar */}
                                    <span className="admin-row-icon" aria-hidden="true">
                                        {report.icon || "📄"}
                                    </span>

                                    {/* Main content */}
                                    <div className="admin-row-body">
                                        <div className="admin-row-top">
                                            <span className="admin-row-subject">{report.subject || "Untitled Report"}</span>
                                            <span className="admin-row-date">{formatDate(report.created_at)}</span>
                                        </div>
                                        <div className="admin-row-bottom">
                                            <span className="admin-row-preview">
                                                {report.recipient && (
                                                    <span className="admin-row-dept">{getTranslatedDept(report.recipient)} · </span>
                                                )}
                                                {report.message?.length > 100
                                                    ? report.message.substring(0, 100) + "…"
                                                    : report.message}
                                            </span>
                                            <span
                                                className="admin-row-status"
                                                style={{ "--status-color": statusColor }}
                                            >
                                                {t(STATUS_LABELS[report.status]) || report.status}
                                            </span>
                                        </div>
                                    </div>
                                </div>
                            );
                        })
                    )}
                </div>

                {/* ── Pagination ── */}
                {totalPages > 1 && (
                    <div className="admin-pagination">
                        <button
                            className="admin-page-btn"
                            disabled={currentPage === 1}
                            onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                            aria-label="Previous page"
                        >
                            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" viewBox="0 0 16 16">
                                <path fillRule="evenodd" d="M11.354 1.646a.5.5 0 0 1 0 .708L5.707 8l5.647 5.646a.5.5 0 0 1-.708.708l-6-6a.5.5 0 0 1 0-.708l6-6a.5.5 0 0 1 .708 0z" />
                            </svg>
                        </button>

                        <span className="admin-page-info">
                            Page {currentPage} of {totalPages}
                            <span className="admin-page-range">
                                &nbsp;({(currentPage - 1) * PAGE_SIZE + 1}–{Math.min(currentPage * PAGE_SIZE, filteredReports.length)} of {filteredReports.length})
                            </span>
                        </span>

                        <button
                            className="admin-page-btn"
                            disabled={currentPage === totalPages}
                            onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                            aria-label="Next page"
                        >
                            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" viewBox="0 0 16 16">
                                <path fillRule="evenodd" d="M4.646 1.646a.5.5 0 0 1 .708 0l6 6a.5.5 0 0 1 0 .708l-6 6a.5.5 0 0 1-.708-.708L10.293 8 4.646 2.354a.5.5 0 0 1 0-.708z" />
                            </svg>
                        </button>
                    </div>
                )}
            </div>
        </>
    );
}
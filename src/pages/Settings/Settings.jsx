import useDocumentTitle from "../../contexts/useDocumentTitle";
import "./Settings.css"
import { useState } from "react";
import Modal from "../../components/Modal/Modal.jsx";
import { useTheme } from "../../contexts/ThemeContext.jsx";
import { useTranslation } from "../../contexts/TranslationContext.jsx";
import MobilePageHeader from "../../components/MobilePageHeader/MobilePageHeader.jsx";
import { supabase } from "../../supabaseClient.js";
import { useNavigate } from "react-router-dom";
import Button from "../../components/Button/Button.jsx";
import { useAuth } from "../../contexts/AuthContext.jsx";

// ── Icon components ───────────────────────────────────────────────────────────
const IconEmail = () => (
    <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" fill="currentColor" viewBox="0 0 16 16">
        <path d="M2 2a2 2 0 0 0-2 2v8.01A2 2 0 0 0 2 14h5.5a.5.5 0 0 0 0-1H2a1 1 0 0 1-.966-.741l5.64-3.471L8 9.583l7-4.2V8.5a.5.5 0 0 0 1 0V4a2 2 0 0 0-2-2zm3.708 6.208L1 11.105V5.383zM1 4.217V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v.217l-6 3.6z" />
    </svg>
);
const IconLock = () => (
    <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" fill="currentColor" viewBox="0 0 16 16">
        <path d="M8 1a2 2 0 0 1 2 2v4H6V3a2 2 0 0 1 2-2m3 6V3a3 3 0 0 0-6 0v4a2 2 0 0 0-2 2v5a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2" />
    </svg>
);
const IconMoon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" fill="currentColor" viewBox="0 0 16 16">
        <path d="M6 .278a.77.77 0 0 1 .08.858 7.2 7.2 0 0 0-.878 3.46c0 4.021 3.278 7.277 7.318 7.277q.792-.001 1.533-.16a.79.79 0 0 1 .81.316.73.73 0 0 1-.031.893A8.35 8.35 0 0 1 8.344 16C3.734 16 0 12.286 0 7.71 0 4.266 2.114 1.312 5.124.06A.75.75 0 0 1 6 .278" />
        <path d="M10.794 3.148a.217.217 0 0 1 .412 0l.387 1.162c.173.518.579.924 1.097 1.097l1.162.387a.217.217 0 0 1 0 .412l-1.162.387a1.73 1.73 0 0 0-1.097 1.097l-.387 1.162a.217.217 0 0 1-.412 0l-.387-1.162A1.73 1.73 0 0 0 9.31 6.593l-1.162-.387a.217.217 0 0 1 0-.412l1.162-.387a1.73 1.73 0 0 0 1.097-1.097zM13.863.099a.145.145 0 0 1 .274 0l.258.774c.115.346.386.617.732.732l.774.258a.145.145 0 0 1 0 .274l-.774.258a1.16 1.16 0 0 0-.732.732l-.258.774a.145.145 0 0 1-.274 0l-.258-.774a1.16 1.16 0 0 0-.732-.732l-.774-.258a.145.145 0 0 1 0-.274l.774-.258c.346-.115.617-.386.732-.732z" />
    </svg>
);
const IconSun = () => (
    <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" fill="currentColor" viewBox="0 0 16 16">
        <path d="M8 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8M8 0a.5.5 0 0 1 .5.5v2a.5.5 0 0 1-1 0v-2A.5.5 0 0 1 8 0m0 13a.5.5 0 0 1 .5.5v2a.5.5 0 0 1-1 0v-2A.5.5 0 0 1 8 13m8-5a.5.5 0 0 1-.5.5h-2a.5.5 0 0 1 0-1h2a.5.5 0 0 1 .5.5M3 8a.5.5 0 0 1-.5.5h-2a.5.5 0 0 1 0-1h2A.5.5 0 0 1 3 8m10.657-5.657a.5.5 0 0 1 0 .707l-1.414 1.415a.5.5 0 1 1-.707-.708l1.414-1.414a.5.5 0 0 1 .707 0m-9.193 9.193a.5.5 0 0 1 0 .707L3.05 13.657a.5.5 0 0 1-.707-.707l1.414-1.414a.5.5 0 0 1 .707 0m9.193 2.121a.5.5 0 0 1-.707 0l-1.414-1.414a.5.5 0 0 1 .707-.707l1.414 1.414a.5.5 0 0 1 0 .707M4.464 4.465a.5.5 0 0 1-.707 0L2.343 3.05a.5.5 0 1 1 .707-.707l1.414 1.414a.5.5 0 0 1 0 .708" />
    </svg>
);
const IconBell = () => (
    <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" fill="currentColor" viewBox="0 0 16 16">
        <path d="M8 16a2 2 0 0 0 2-2H6a2 2 0 0 0 2 2M8 1.918l-.797.161A4 4 0 0 0 4 6c0 .628-.134 2.197-.459 3.742-.16.767-.376 1.566-.663 2.258h10.244c-.287-.692-.502-1.49-.663-2.258C12.134 8.197 12 6.628 12 6a4 4 0 0 0-3.203-3.92zM14.22 12c.223.447.481.801.78 1H1c.299-.199.557-.553.78-1C2.68 10.2 3 6.88 3 6c0-2.42 1.72-4.44 4.005-4.901a1 1 0 1 1 1.99 0A5 5 0 0 1 13 6c0 .88.32 4.2 1.22 6" />
    </svg>
);
const IconDoor = () => (
    <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" fill="currentColor" viewBox="0 0 16 16">
        <path d="M1.5 15a.5.5 0 0 0 0 1h13a.5.5 0 0 0 0-1H13V2.5A1.5 1.5 0 0 0 11.5 1H11V.5a.5.5 0 0 0-.57-.495l-7 1A.5.5 0 0 0 3 1.5V15zM11 2h.5a.5.5 0 0 1 .5.5V15h-1zm-2.5 8c-.276 0-.5-.448-.5-1s.224-1 .5-1 .5.448.5 1-.224 1-.5 1" />
    </svg>
);
const IconTrash = () => (
    <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" fill="currentColor" viewBox="0 0 16 16">
        <path d="M11 1.5v1h3.5a.5.5 0 0 1 0 1h-.538l-.853 10.66A2 2 0 0 1 11.115 16h-6.23a2 2 0 0 1-1.994-1.84L2.038 3.5H1.5a.5.5 0 0 1 0-1H5v-1A1.5 1.5 0 0 1 6.5 0h3A1.5 1.5 0 0 1 11 1.5m-5 0v1h4v-1a.5.5 0 0 0-.5-.5h-3a.5.5 0 0 0-.5.5M4.5 5.029l.5 8.5a.5.5 0 1 0 .998-.06l-.5-8.5a.5.5 0 1 0-.998.06m6.53-.528a.5.5 0 0 0-.528.47l-.5 8.5a.5.5 0 0 0 .998.058l.5-8.5a.5.5 0 0 0-.47-.528M8 4.5a.5.5 0 0 0-.5.5v8.5a.5.5 0 0 0 1 0V5a.5.5 0 0 0-.5-.5" />
    </svg>
);
const IconChevron = () => (
    <svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" fill="currentColor" viewBox="0 0 16 16">
        <path fillRule="evenodd" d="M4.646 1.646a.5.5 0 0 1 .708 0l6 6a.5.5 0 0 1 0 .708l-6 6a.5.5 0 0 1-.708-.708L10.293 8 4.646 2.354a.5.5 0 0 1 0-.708" />
    </svg>
);
const IconLockSmall = () => (
    <svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" fill="currentColor" viewBox="0 0 16 16">
        <path d="M8 1a2 2 0 0 1 2 2v4H6V3a2 2 0 0 1 2-2m3 6V3a3 3 0 0 0-6 0v4a2 2 0 0 0-2 2v5a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2" />
    </svg>
);

// ── SettingRow ────────────────────────────────────────────────────────────────
function SettingRow({ icon, label, subtitle, value, onClick, disabled, danger, iconDanger, flag }) {
    return (
        <div
            className={`settings-row${disabled ? " settings-row--disabled" : ""}${danger ? " settings-row--danger" : ""}`}
            onClick={disabled ? undefined : onClick}
            role={onClick && !disabled ? "button" : undefined}
            tabIndex={onClick && !disabled ? 0 : undefined}
            onKeyDown={onClick && !disabled ? (e) => e.key === "Enter" && onClick() : undefined}
        >
            <div className={`settings-row-icon${iconDanger ? " settings-row-icon--danger" : ""}`}>
                {flag ? <span className="settings-row-flag">{flag}</span> : icon}
            </div>
            <div className="settings-row-text">
                <span className="settings-row-label">{label}</span>
                {subtitle && <span className="settings-row-sub">{subtitle}</span>}
            </div>
            <div className="settings-row-right">
                {value && <span className="settings-row-value">{value}</span>}
                {disabled ? <span className="settings-row-lock"><IconLockSmall /></span> : <span className="settings-row-chevron"><IconChevron /></span>}
            </div>
        </div>
    );
}

// ── Languages ─────────────────────────────────────────────────────────────────
const languages = [
    { code: 'ar', name: 'Arabic', nativeName: 'العربية', flag: '🇸🇦', dir: 'rtl' },
    { code: 'cn', name: 'Chinese', nativeName: '中文', flag: '🇨🇳', dir: 'ltr' },
    { code: 'de', name: 'German', nativeName: 'Deutsch', flag: '🇩🇪', dir: 'ltr' },
    { code: 'en', name: 'English', nativeName: 'English', flag: '🇺🇸', dir: 'ltr' },
    { code: 'es', name: 'Spanish', nativeName: 'Español', flag: '🇲🇽', dir: 'ltr' },
    { code: 'fr', name: 'French', nativeName: 'Français', flag: '🇫🇷', dir: 'ltr' },
    { code: 'he', name: 'Hebrew', nativeName: 'עִברִית', flag: '✡️', dir: 'rtl' },
    { code: 'ia', name: 'Pig Latin', nativeName: 'Igpay Atinlay', flag: '🐽', dir: 'ltr'},
    { code: 'it', name: 'Italian', nativeName: 'Italiano', flag: '🇮🇹', dir: 'ltr' },
    { code: 'jp', name: 'Japanese', nativeName: '日本語', flag: '🇯🇵', dir: 'ltr' },
    { code: 'kr', name: 'Korean', nativeName: '한국인', flag: '🇰🇷', dir: 'ltr' },
    { code: 'pt', name: 'Portuguese', nativeName: 'Português', flag: '🇧🇷', dir: 'ltr' },
    { code: 'ru', name: 'Russian', nativeName: 'Русский', flag: '🇷🇺', dir: 'ltr' },
    { code: 'uk', name: 'Ukrainian', nativeName: 'українська', flag: '🇺🇦', dir: 'ltr' },
    { code: 'tl', name: 'Filipino', nativeName: 'Wikang Filipino', flag: '🇵🇭', dir: 'ltr' },
];

// ── Main component ────────────────────────────────────────────────────────────
export default function Settings({ user }) {
    const { t, language, isRTL, changeLanguage } = useTranslation();
    const { role } = useAuth();
    useDocumentTitle(t("settings.header"));
    const navigate = useNavigate(); // fixed: was const { navigate }

    const name = user?.user_metadata?.full_name || "User";
    const email = user?.email || "";
    const profilePic = user?.user_metadata?.avatar_url;

    const { isDarkMode, setThemeMode } = useTheme();

    // Theme color meta tag
    const setThemeColor = (color) => {
        let el = document.querySelector('meta[name="theme-color"]');
        if (!el) { el = document.createElement("meta"); el.setAttribute("name", "theme-color"); document.head.appendChild(el); }
        el.setAttribute("content", color);
    };
    isDarkMode ? setThemeColor("#222222") : setThemeColor("#6A6D6F");

    const [themeModalVisible, setThemeModalVisible] = useState(false);
    const [langModalVisible, setLangModalVisible] = useState(false);
    const [logoutModalVisible, setLogoutModalVisible] = useState(false);

    const isLanguageActive = (code) => language === code || language?.startsWith(code + '-');
    const currentLang = languages.find(l => isLanguageActive(l.code)) || languages.find(l => l.code === 'en');

    const handleLanguageChange = async (code) => {
        try { await changeLanguage(code); } catch (e) { console.error(e); }
    };

    const handleLogout = async () => {
        if (user?.id) await supabase.from('logout_logs').insert({ user_id: user.id });
        const { error } = await supabase.auth.signOut();
        window.location.reload();
        if (error) console.error("Logout error:", error.message);
        else window.location.href = '/login';
    };

    // Initials fallback for avatar
    const initials = name.split(" ").map(w => w[0]).slice(0, 2).join("").toUpperCase();

    // Role badge label
    const roleBadgeLabel = role === "super_admin" ? "Super admin" : role === "admin" ? "Admin" : "User";
    const roleBadgeClass = role === "super_admin" ? "settings-profile-badge--superadmin" : role === "admin" ? "settings-profile-badge--admin" : "settings-profile-badge--student";

    return (
        <>
            <MobilePageHeader title={t("settings.title")} />
            <div className="page-cont" style={{ direction: isRTL ? "rtl" : "ltr", paddingBottom: "40px" }}>

                {/* ── Page title ── */}
                <div className="settings-page-title">
                    <h1>{t("settings.title")}</h1>
                </div>

                {/* ── Profile card ── */}
                <div className="settings-profile-card">
                    <div className="settings-profile-avatar">
                        {profilePic
                            ? <img src={profilePic} alt={name} className="settings-profile-avatar-img" />
                            : <span className="settings-profile-initials">{initials}</span>
                        }
                    </div>
                    <div className="settings-profile-info">
                        <span className="settings-profile-name">{name}</span>
                        <span className="settings-profile-email">{email}</span>
                    </div>
                    <span className={`settings-profile-badge ${roleBadgeClass}`}>{roleBadgeLabel}</span>
                </div>

                {/* ── Account section ── */}
                <div className="settings-section">
                    <p className="settings-section-label">{t("settings.section.account") || "Account"}</p>
                    <div className="settings-card-group">
                        <SettingRow
                            icon={<IconEmail />}
                            label={t("settings.email.title") || "Email"}
                            subtitle={t("settings.email.subtitle") || "Linked to your Google account"}
                            disabled
                        />
                        <SettingRow
                            icon={<IconLock />}
                            label={t("settings.password.title") || "Password"}
                            subtitle={t("settings.password.subtitle") || "Managed through Google Account"}
                            disabled
                        />
                    </div>
                </div>

                {/* ── Preferences section ── */}
                <div className="settings-section">
                    <p className="settings-section-label">{t("settings.section.preferences") || "Preferences"}</p>
                    <div className="settings-card-group">
                        <SettingRow
                            icon={isDarkMode ? <IconMoon /> : <IconSun />}
                            label={t("settings.theme.title") || "Theme"}
                            value={isDarkMode ? (t("settings.theme.subtitle.dark") || "Dark") : (t("settings.theme.subtitle.light") || "Light")}
                            onClick={() => setThemeModalVisible(true)}
                        />
                        <SettingRow
                            flag={currentLang.flag}
                            label={t("settings.language.title") || "Language"}
                            value={currentLang.nativeName}
                            onClick={() => setLangModalVisible(true)}
                        />
                        {/*
                        <SettingRow
                            icon={<IconBell />}
                            label={t("settings.notifications.title") || "Notifications"}
                            onClick={() => { }}
                        />
                        */}
                    </div>
                </div>

                {/* ── Session section ── */}
                <div className="settings-section">
                    <p className="settings-section-label">{t("settings.section.session") || "Session"}</p>
                    <div className="settings-card-group">
                        <SettingRow
                            icon={<IconDoor />}
                            label={t("settings.signout.title") || "Sign out"}
                            onClick={() => setLogoutModalVisible(true)}
                        />
                        {/*
                        <SettingRow
                            icon={<IconTrash />}
                            label={t("settings.delete_account.title") || "Delete account"}
                            subtitle={t("settings.delete_account.subtitle") || "Permanently removes all your data"}
                            onClick={() => { }}
                            danger
                            iconDanger
                        />
                        */}
                    </div>
                </div>
            </div>

            {/* -- Notification modal -- */}
            <Modal title={t("settings.notifications.title")} visible={false} children={
                <div className="settings-notifications-modal-cont">
                    <div className="settings-notification-item">
                        <div className="settings-notification-icon">
                            <svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" fill="currentColor" class="bi bi-app-indicator" viewBox="0 0 16 16">
                                <path d="M5.5 2A3.5 3.5 0 0 0 2 5.5v5A3.5 3.5 0 0 0 5.5 14h5a3.5 3.5 0 0 0 3.5-3.5V8a.5.5 0 0 1 1 0v2.5a4.5 4.5 0 0 1-4.5 4.5h-5A4.5 4.5 0 0 1 1 10.5v-5A4.5 4.5 0 0 1 5.5 1H8a.5.5 0 0 1 0 1z" />
                                <path d="M16 3a3 3 0 1 1-6 0 3 3 0 0 1 6 0" />
                            </svg>
                        </div>
                        <div className="settings-notification-name">
                            <p>{t("settings.notifications.by_app")}</p>
                        </div>
                    </div>
                </div>
            } />

            {/* ── Theme modal ── */}
            <Modal title={t("settings.theme.title") || "Theme"} visible={themeModalVisible} onClose={() => setThemeModalVisible(false)}>
                <div className="settings-modal-list">
                    {[
                        { mode: "light", label: t("settings.theme.subtitle.light") || "Light", icon: <IconSun /> },
                        { mode: "dark", label: t("settings.theme.subtitle.dark") || "Dark", icon: <IconMoon /> },
                    ].map(({ mode, label, icon }) => (
                        <div
                            key={mode}
                            className={`settings-modal-row${(isDarkMode ? "dark" : "light") === mode ? " settings-modal-row--active" : ""}`}
                            onClick={() => { setThemeMode(mode); setThemeModalVisible(false); }}
                            role="button"
                            tabIndex={0}
                            onKeyDown={(e) => e.key === "Enter" && (setThemeMode(mode), setThemeModalVisible(false))}
                        >
                            <div className="settings-row-icon">{icon}</div>
                            <span className="settings-row-label">{label}</span>
                            {(isDarkMode ? "dark" : "light") === mode && (
                                <svg className="settings-modal-check" xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" viewBox="0 0 16 16">
                                    <path d="M12.736 3.97a.733.733 0 0 1 1.047 0c.286.289.29.756.01 1.05L7.88 12.01a.733.733 0 0 1-1.065.02L3.217 8.384a.757.757 0 0 1 0-1.06.733.733 0 0 1 1.047 0l3.052 3.093 5.4-6.425z" />
                                </svg>
                            )}
                        </div>
                    ))}
                </div>
            </Modal>

            {/* ── Language modal ── */}
            <Modal title={t("settings.language.title") || "Language"} visible={langModalVisible} onClose={() => setLangModalVisible(false)} children={
                <div className="settings-modal-list">
                    {languages.map((lang) => {
                        const active = isLanguageActive(lang.code);
                        return (
                            <div
                                key={lang.code}
                                className={`settings-modal-row${active ? " settings-modal-row--active" : ""}`}
                                onClick={() => { handleLanguageChange(lang.code); setLangModalVisible(false); }}
                                role="button"
                                tabIndex={0}
                                onKeyDown={(e) => e.key === "Enter" && (handleLanguageChange(lang.code), setLangModalVisible(false))}
                            >
                                <span className="settings-row-flag">{lang.flag}</span>
                                <span className="settings-row-label">{lang.nativeName}</span>
                                <span className="settings-modal-lang-name">{lang.name}</span>
                                {active && (
                                    <svg className="settings-modal-check" xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" viewBox="0 0 16 16">
                                        <path d="M12.736 3.97a.733.733 0 0 1 1.047 0c.286.289.29.756.01 1.05L7.88 12.01a.733.733 0 0 1-1.065.02L3.217 8.384a.757.757 0 0 1 0-1.06.733.733 0 0 1 1.047 0l3.052 3.093 5.4-6.425z" />
                                    </svg>
                                )}
                            </div>
                        );
                    })}
                </div> } actions={
                    <div style={{ maxWidth: "380px", display: "flex", flexDirection: "row", alignItems: "flex-start"}}>
                        <p style={{ fontSize: "0.8rem", textAlign: "left", color: "var(--text-secondary)" }}>{t("settings.language.note")}</p>
                    </div>
                }
            
            />

            {/* ── Logout modal ── */}
            <Modal
                title={t("settings.signout.modal.title")}
                canClose={false}
                visible={logoutModalVisible}
                children={
                    <div className="settings-signout-modal-body">
                        <div className="settings-signout-modal-icon">
                            <IconDoor />
                        </div>
                        <p>{t("settings.signout.modal.subtitle")}</p>
                    </div>
                }
                actions={
                    <>
                        <Button variant="secondary" text={t("settings.signout.modal.cancel")} onClick={() => setLogoutModalVisible(false)} />
                        <Button variant="warn" text={t("settings.signout.modal.logout")} onClick={handleLogout} />
                    </>
                }
            />
        </>
    );
}
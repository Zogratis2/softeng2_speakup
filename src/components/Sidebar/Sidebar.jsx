import { NavLink } from "react-router-dom";
import { useState } from "react";
import "./Sidebar.css"
import SpeakUpLogo from "../Icons/SpeakUpLogo/SpeakUpLogo";
import HomeIcon from "../Icons/HomeIcon/HomeIcon";
import PlusIcon from "../Icons/PlusIcon/PlusIcon.jsx";
import BellIcon from "../Icons/BellIcon/BellIcon.jsx";
import GearIcon from "../Icons/GearIcon/GearIcon.jsx";
import ArrowLeftIcon from "../Icons/ArrowLeftIcon/ArrowLeftIcon.jsx";
import ArrowRightIcon from "../Icons/ArrowRight/ArrowRight.jsx";
import PaperIcon from "../Icons/PaperIcon/PaperIcon.jsx";
import { useTranslation } from "../../contexts/TranslationContext.jsx";
import { useNotifications } from "../../contexts/NotificationContext";

export default function Sidebar({ collapsed, setCollapsed }) {
    const { t, language, isRTL, changeLanguage, getAvailableLanguages, getCurrentLanguageMetadata } = useTranslation();
    const isExpanded = !collapsed;
    const { unreadCount } = useNotifications();

    return (
        <>
            <div className={`sidebar-cont ${isExpanded ? "expand" : "collapse"} ${isRTL && "rtl"}`}>
                <span className={`sidebar-logo ${isExpanded ? "expand" : "collapse"}`} title="SpeakUp Home">
                    <SpeakUpLogo size={48}/>
                    {isExpanded && <h1 className="sidebar-logo-text">{t('speakup')}</h1>}
                </span>
                <div className={`sidebar-nav-cont ${isExpanded ? "expand" : "collapse"}`}>
                    <NavLink to="/" className={`sidebar-nav-bttn home-bttn nav-bttn-${isExpanded ? "expand" : "collapse"}`} title={t('sidebar.home')}>
                        <HomeIcon size={36} />
                        <h2>{t('sidebar.home')}</h2>
                    </NavLink>
                    <NavLink to="/reports" className={`sidebar-nav-bttn trend-bttn nav-bttn-${isExpanded ? "expand" : "collapse"}`} title={t('sidebar.reports')}>
                        <PaperIcon size={36} />
                        <h2>{t("sidebar.reports")}</h2>
                    </NavLink>
                    <NavLink to="/post" className={`sidebar-nav-bttn post-bttn nav-bttn-${isExpanded ? "expand" : "collapse"}`} title={t("sidebar.speakup")}>
                        <PlusIcon size={36} />
                        <h2>{t("sidebar.speakup")}</h2>
                    </NavLink>
                    <NavLink to="/notifications" className={`sidebar-nav-bttn notif-bttn nav-bttn-${isExpanded ? "expand" : "collapse"}`} title={t("sidebar.notifications")}>
                        <div style={{ position: "relative", display: "inline-flex" }}>
                            <BellIcon size={36} />
                            {unreadCount > 0 && (
                                <span style={{
                                    position: "absolute",
                                    top: "-4px",
                                    right: "-4px",
                                    background: "#ff4444",
                                    color: "white",
                                    borderRadius: "50%",
                                    width: "18px",
                                    height: "18px",
                                    fontSize: "0.65rem",
                                    fontWeight: "bold",
                                    display: "flex",
                                    alignItems: "center",
                                    justifyContent: "center",
                                    lineHeight: 1,
                                }}>
                                    {unreadCount > 9 ? '9+' : unreadCount}
                                </span>
                            )}
                        </div>
                        <h2>{t("sidebar.notifications")}</h2>
                    </NavLink>
                    <NavLink to="/settings" className={`sidebar-nav-bttn settings-bttn nav-bttn-${isExpanded ? "expand" : "collapse"}`} title={t("sidebar.settings")}>
                        <GearIcon size={36} />
                        <h2>{t("sidebar.settings")}</h2>
                    </NavLink>
                </div>
                <span className={`sidebar-nav-bttn collapse-expand-bttn nav-bttn ${isExpanded ? "expand" : "collapse"}`}
                    onClick={() => {setCollapsed(!collapsed)}}
                    title={isExpanded ? t("sidebar.collapse") : t("sidebar.expand")}
                >
                    {!isRTL ? 
                    (
                        isExpanded ? <ArrowLeftIcon size={36} /> : <ArrowRightIcon size={36} />) : (
                        isExpanded ? <ArrowRightIcon size={36} /> : <ArrowLeftIcon size={36} />
                    )}
                    <h2>{t("sidebar.collapse")}</h2>
                </span>
            </div>
        </>
    )
}
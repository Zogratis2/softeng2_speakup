import { useState } from "react"
import "./SettingCard.css"
import { useTranslation } from "../../contexts/TranslationContext"

export default function SettingCard({ enabled = true, title, subtitle, icon, active = false, critical = false, onClick }) {
    const { isRTL } = useTranslation();
    return (
        <div className={`setting-card ${enabled ? "enabled" : "disabled"} ${active ? "active" : "inactive"} ${critical && "critical"}`} onClick={onClick}>
            <div className={`setting-card-icon ${isRTL && "rtl"}`}>
                {icon}
            </div>
            <div className="setting-card-info">
                <h2 className="setting-card-title">{title}</h2>
                <p className="setting-card-subtitle">{subtitle}</p>
            </div>
        </div>
    )
}
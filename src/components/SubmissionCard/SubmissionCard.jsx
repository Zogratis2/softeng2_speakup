import { useEffect, useState } from "react"
import "./SubmissionCard.css"

import { useTranslation } from "../../contexts/TranslationContext"

export default function SubmissionCard({ icon, title, description, status, ability = "enabled", onClick }) {
    const { t, language, isRTL } = useTranslation();
    const [statusIcon, setStatusIcon] = useState()

    useEffect((() => {
        if (status == "submitted") {setStatusIcon("🟫")}
        else if (status == "in_progress") {setStatusIcon("🔵")}
        else if (status == "resolved") {setStatusIcon("✅")}
        else if (status == "rejected") {setStatusIcon("❌")}
        else if (status == "escalatd") {setStatusIcon("💜")}
        else if (status == "under_review") {setStatusIcon("🍊")}
    }), [status])

    return (
        <div className={`main-submission-card-cont ${ability}`} onClick={onClick}>
            <div className="main-submission-card-emoji">
                <h1>{icon}</h1> {/* This will render the emoji string, e.g., "🔥" */}
            </div>
            <div className="main-submission-card-info-cont">
                <h2 className="main-submission-card-title">{title}</h2>
                <p className="main-submission-card-description">{description}</p>
                <span className={`main-sibmission-status-badge ${status?.toLowerCase()}`}>
                    <p className="main-submission-card-status">{`${statusIcon} ${t(`submission.status.${status}`)}`}</p>
                </span>
            </div>
        </div>
    )
}
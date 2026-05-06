import { useState } from "react"
import "./Button.css"
import { useContext } from "react"
import { ThemeContext } from "../../contexts/ThemeContext"

export default function Button({ text, icon, variant = "primary", enabled = "enabled", extraClass = "", tooltip = text, onClick, isWide = false }) {
    const theme = useContext(ThemeContext);

    // Determine if button is disabled
    const isDisabled = enabled === "disabled";

    // Create click handler that only works when enabled
    const handleClick = (e) => {
        if (!isDisabled && onClick) {
            onClick(e);
        }
    };

    if (icon && text) {
        return (
            <>
                <button
                    className={`button ${variant} ${enabled} ${extraClass} ${isWide && "wide"}`}
                    onClick={handleClick}
                    title={tooltip}
                    disabled={isDisabled}
                >
                    <span className="button-inner">
                        {icon}
                        <span className="button-text"> {text} </span>
                    </span>
                </button>
            </>
        )
    }
    else if (icon && (!text)) {
        return (
            <>
                <button
                    className={`button ${variant} ${enabled} ${extraClass} ${isWide && "wide"}`}
                    onClick={handleClick}
                    title={tooltip}
                    disabled={isDisabled}
                >
                    <span className="button-inner">
                        {icon}
                    </span>
                </button>
            </>
        )
    }
    else {
        return (
            <>
                <button
                    className={`button ${variant} ${enabled} ${extraClass} ${isWide && "wide"}`}
                    onClick={handleClick}
                    title={tooltip}
                    disabled={isDisabled}
                >
                    <span className="button-inner">
                        <span className="button-text"> {text} </span>
                    </span>
                </button>
            </>
        )
    }
}
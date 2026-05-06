// src/components/MobilePageHeader/MobilePageHeader.jsx
import { useScroll } from '../../AppContent';
import "./MobilePageHeader.css"

export default function MobilePageHeader({ title }) {
    const { scrolled } = useScroll();

    return (
        <div className={`mobile-page-header ${scrolled ? "visible" : ""}`}>
            <h3>{title}</h3>
        </div>
    );
}
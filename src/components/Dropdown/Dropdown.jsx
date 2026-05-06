import { useState, useRef, useEffect } from "react";
import "./Dropdown.css";

// Added 'selectedId' and 'placeholder' to props
export default function Dropdown({ items, selectedId, onSelect, placeholder }) {
    const [expanded, setExpanded] = useState(false);
    const dropdownRef = useRef(null);

    // 1. Determine which item to show in the header
    // We look for the item that matches the ID passed down from Post.jsx
    const selectedItem = items.find(item => item.id === selectedId);

    const toggleDropdown = () => {
        setExpanded(!expanded);
    };

    const handleItemClick = (item) => {
        onSelect(item); // Notifies Post.jsx
        setExpanded(false); // Closes menu
    };

    useEffect(() => {
        const handleClickOutside = (event) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
                setExpanded(false);
            }
        };

        if (expanded) {
            document.body.addEventListener('mousedown', handleClickOutside);
        }

        return () => {
            document.body.removeEventListener('mousedown', handleClickOutside);
        };
    }, [expanded]);

    return (
        <div className="dropdown-wrapper" ref={dropdownRef}>
            <div className="dropdown-toggle" onClick={toggleDropdown}>
                {/* 2. Show selected item name, or the placeholder if nothing is selected */}
                <span>{selectedItem ? selectedItem.name : placeholder}</span>
                <span className={`dropdown-arrow ${expanded ? "open" : ""}`} style={{ width: "16px", height: "16px" }}>
                    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" className="bi bi-chevron-down" viewBox="0 0 16 16">
                        <path fillRule="evenodd" d="M1.646 4.646a.5.5 0 0 1 .708 0L8 10.293l5.646-5.647a.5.5 0 0 1 .708.708l-6 6a.5.5 0 0 1-.708 0l-6-6a.5.5 0 0 1 0-.708" />
                    </svg>
                </span>
            </div>

            <ul className={`dropdown-cont ${expanded ? "expanded" : "collapsed"}`}>
                {items.map((item) => (
                    <li
                        onClick={() => handleItemClick(item)}
                        key={item.id}
                        // 3. Highlight based on the parent's state
                        className={`dropdown-selection ${selectedId === item.id ? "selected" : ""}`}
                    >
                        {item.icon} {item.name}
                    </li>
                ))}
            </ul>
        </div>
    );
}
import React from "react";
import "./Notifications.css";
import useDocumentTitle from "../../contexts/useDocumentTitle";
import { useNavigate } from "react-router-dom";
import { useNotifications } from "../../contexts/NotificationContext";
import LoadingSpinnyThing from "../../components/LoadingSpinnyThing/LoadingSpinnyThing";
import { useTheme } from "../../contexts/ThemeContext";
import { useTranslation } from "../../contexts/TranslationContext";

const Notifications = () => {
  const navigate = useNavigate();
  const { t } = useTranslation();
  useDocumentTitle(t("notifications.header"))
  const { notifications, loading, markAsRead, markAllAsRead, unreadCount } = useNotifications();
  const { theme, isDarkMode } = useTheme();
  // Function to change theme color
  const setThemeColor = (color) => {
    let themeColor = document.querySelector('meta[name="theme-color"]');

    if (!themeColor) {
      // Create meta tag if it doesn't exist
      themeColor = document.createElement('meta');
      themeColor.setAttribute('name', 'theme-color');
      document.head.appendChild(themeColor);
    }

    themeColor.setAttribute('content', color);
  };

  { isDarkMode ? setThemeColor("#6C5F5B") : setThemeColor("#8E7D77") }

  const handleNotifClick = async (notif) => {
    if (!notif.is_read) {
      await markAsRead(notif.id);
    }
    if (notif.report_id) {
      navigate(`/report/${notif.report_id}`);
    }
  };

  const getNotifIcon = (type) => {
    if (type === 'admin_reply') return '💬';
    if (type === 'status_changed') return '🔄';
    if (type === 'announcement') return '📢';
    return '🔔';
  };

  const formatDate = (dateStr) => {
    return new Date(dateStr).toLocaleDateString('en-PH', {
      timeZone: 'Asia/Manila',
      year: 'numeric',
      month: 'numeric',
      day: 'numeric',
    });
  };

  const formatTime = (dateStr) => {
    return new Date(dateStr).toLocaleTimeString('en-PH', {
      timeZone: 'Asia/Manila',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    });
  };

  return (
    <div className="notifications-container">
      <header className="notifications-header">
        <h1>{t("notifications.title")}</h1>
        {unreadCount > 0 && (
          <button
            className="notif-mark-all-btn"
            onClick={markAllAsRead}
          >
            Mark all as read
          </button>
        )}
      </header>

      {loading && (
        <div style={{ display: "flex", justifyContent: "center", padding: "40px" }}>
          <LoadingSpinnyThing size={48} />
        </div>
      )}

      {!loading && notifications.length === 0 && (
        <div style={{ textAlign: "center", padding: "60px 20px", color: "var(--text-secondary)" }}>
          <svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" fill="currentColor" class="bi bi-bell-slash-fill" viewBox="0 0 16 16">
            <path d="M5.164 14H15c-1.5-1-2-5.902-2-7q0-.396-.06-.776zm6.288-10.617A5 5 0 0 0 8.995 2.1a1 1 0 1 0-1.99 0A5 5 0 0 0 3 7c0 .898-.335 4.342-1.278 6.113zM10 15a2 2 0 1 1-4 0zm-9.375.625a.53.53 0 0 0 .75.75l14.75-14.75a.53.53 0 0 0-.75-.75z" />
          </svg>
          <h3>{t("notifications.empty.title")}</h3>
          <p>{t("notifications.empty.subtitle")}</p>
        </div>
      )}

      <div className="notifications-list">
        {notifications.map((notif) => (
          <div
            key={notif.id}
            className={`notification-card ${!notif.is_read ? 'unread' : ''}`}
            onClick={() => handleNotifClick(notif)}
          >
            <div className="notif-avatar-container">
              <div className="notif-avatar-blue">
                <span style={{ fontSize: "1.2rem" }}>{getNotifIcon(notif.type)}</span>
              </div>
              {!notif.is_read && <div className="notif-unread-dot" />}
            </div>

            <div className="notif-content">
              <h2 className="notif-title">{notif.title}</h2>
              <p className="notif-message">{notif.message}</p>
              <div className="notif-meta">
                {formatDate(notif.created_at)} • {formatTime(notif.created_at)}
              </div>
            </div>

            <div className="notif-arrow">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M9 18l6-6-6-6" />
              </svg>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default Notifications;
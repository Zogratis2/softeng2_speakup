// contexts/useDocumentTitle.js (RENAME THE FILE)
import { useEffect } from "react";

export default function useDocumentTitle(title) {
  useEffect(() => {
    console.log("Setting title to:", title); // Debug log
    document.title = title;
  }, [title]); // Re-run when title changes
}
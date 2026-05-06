// TestTheme.jsx - Put in components/ folder
import { useContext } from "react";
import { ThemeContext } from "../contexts/ThemeContext";

export default function TestTheme() {
  const theme = useContext(ThemeContext);
  return (
    <div style={{ padding: '20px', border: '2px solid green', margin: '10px' }}>
      <h3>Theme Test Component</h3>
      <p>Theme value: {theme || "UNDEFINED"}</p>
      <p>Theme type: {typeof theme}</p>
    </div>
  );
}
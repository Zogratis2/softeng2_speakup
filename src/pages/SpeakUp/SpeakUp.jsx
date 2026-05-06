import { useState } from "react";
import "./SpeakUp.css";
// You can import your Button component if you want, but I will use custom ones here to match the image exactly

const SpeakUp = () => {
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");

  const handleTitleChange = (e) => {
    if (e.target.value.length <= 70) setTitle(e.target.value);
  };

  const handleBodyChange = (e) => {
    if (e.target.value.length <= 1000) setBody(e.target.value);
  };

  return (
    <div className="speakup-container">
      <header className="speakup-header">
        <h1>SpeakUp</h1>
      </header>

      {/* Form Section */}
      <div className="speakup-form">
        <select className="speakup-select" defaultValue="">
          <option value="" disabled>To</option>
          <option value="admin">Administrators</option>
          <option value="faculty">Faculty</option>
        </select>

        <div className="input-wrapper">
          <input
            type="text"
            placeholder="Title"
            value={title}
            onChange={handleTitleChange}
            className="speakup-input"
          />
          <span className="char-count">{title.length} / 70</span>
        </div>

        <div className="textarea-wrapper">
          <textarea
            placeholder="Body"
            value={body}
            onChange={handleBodyChange}
            className="speakup-textarea"
          ></textarea>
          <span className="char-count">{body.length} / 1,000</span>
        </div>

        {/* Mock Rich Text Toolbar */}
        <div className="speakup-toolbar">
          <button className="tool-btn"><b>B</b></button>
          <button className="tool-btn"><i>I</i></button>
          <button className="tool-btn"><u>U</u></button>
          <button className="tool-btn">☰</button>
          <button className="tool-btn">""</button>
          <button className="tool-btn">🔗</button>
          <button className="tool-btn">📎</button>
        </div>
      </div>

      {/* Guidelines & Warnings */}
      <div className="speakup-guidelines">
        <div className="guideline-item">
          <span className="guideline-icon">⚠️</span>
          <p>
            Your submission will be aggregated with other similar submissions and will be machine-summarized. However, your individual submission and identity will still be visible to the administrators.
          </p>
        </div>
        <div className="guideline-item">
          <span className="guideline-icon">💬</span>
          <p>
            Uploaded files can only be up to 10MB total. File types must be PNG, JPG, PDF, or TXT only. Make sure your submission adheres to your organization's guidelines. <a href="#">View submission guidelines.</a>
          </p>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="speakup-actions">
        <button className="btn-draft">💾 Save to Drafts</button>
        <button className="btn-submit">📢 SpeakUp</button>
      </div>

      {/* Drafts Section */}
      <div className="drafts-section">
        <h2>Drafts</h2>
        
        <div className="draft-card">
          <h3 className="draft-title">When the Syllabus Is More of a Suggestion</h3>
          <p className="draft-snippet">
            This report reflects my experience in classes where expectations change during the semester without clear notice. While flexibility can be helpful, the lack of consistent communication about assignments and grading makes it hard for me to stay organized and confident in my work.
          </p>
          <div className="draft-meta">
            <span className="draft-avatar">🐥</span>
            <div className="draft-dates">
              <div>Created 11-11-25 • 11:11AM</div>
              <div>Edited 12-12-25 • 12:12PM</div>
            </div>
          </div>
          <button className="btn-edit-draft">✍️ Edit</button>
        </div>
      </div>
    </div>
  );
};

export default SpeakUp;
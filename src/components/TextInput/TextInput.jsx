import { useState, useEffect, useRef } from "react";
import ReactMarkdown from 'react-markdown';
import "./TextInput.css"
import Modal from "../Modal/Modal";
import Button from "../Button/Button";

export default function TextInput({
    firstType = "short",
    firstLength,
    placeholder,
    icon,
    onChange,
    value,
    enableMarkdown = false // New prop, defaults to false so existing usage won't break
}) {
    const [type, setType] = useState(firstType)
    const [length, setLength] = useState(firstLength)
    const [isFocused, setIsFocused] = useState(false)
    const [inputText, setInputText] = useState("");
    const [showPreview, setShowPreview] = useState(false);
    const textareaRef = useRef(null);

    const [modalVisible, setModalVisible] = useState(false);

    // Function to insert markdown syntax at cursor position
    const insertMarkdown = (syntax, wrap = true) => {
        if (!textareaRef.current) return;

        const textarea = textareaRef.current;
        const start = textarea.selectionStart;
        const end = textarea.selectionEnd;
        const selectedText = inputText.substring(start, end);
        const beforeText = inputText.substring(0, start);
        const afterText = inputText.substring(end);

        let newText;
        let newCursorPos;

        if (wrap) {
            // For syntax that wraps text (bold, italic, etc.)
            newText = beforeText + syntax + selectedText + syntax + afterText;
            newCursorPos = selectedText.length === 0
                ? start + syntax.length // Cursor inside the syntax if no selection
                : end + (syntax.length * 2); // Cursor after the wrapped text
        } else {
            // For syntax that doesn't wrap (bullets, headings, etc.)
            // Check if we're at the start of a line or adding to existing text
            const isNewLine = beforeText.endsWith('\n') || beforeText.length === 0;
            const insertText = isNewLine ? syntax : '\n' + syntax;
            newText = beforeText + insertText + selectedText + afterText;
            newCursorPos = start + insertText.length;
        }

        setInputText(newText);

        // Restore cursor position after state update
        setTimeout(() => {
            textarea.focus();
            textarea.setSelectionRange(newCursorPos, newCursorPos);
        }, 0);
    };

    const insertLink = (linkText, url) => {
        const textarea = textareaRef.current;
        const start = textarea.selectionStart;
        const end = textarea.selectionEnd;
        const selectedText = inputText.substring(start, end);
        const beforeText = inputText.substring(0, start);
        const afterText = inputText.substring(end);
        
        let insertText
        {linkText ?
            insertText = `[${linkText}](${url})` :
            insertText = `[${url}](${url})`
        }
        
        const newText = beforeText + insertText + afterText
        newCursorPos = start + insertText.length;

        setInputText(newText);

        setTimeout(() => {
            textarea.focus();
            textarea.setSelectionRange(newCursorPos, newCursorPos);
        }, 0);
    }

    // Auto-resize function - FIXED VERSION
    useEffect(() => {
        if (firstType === "long" && textareaRef.current && !showPreview) {
            const textarea = textareaRef.current;

            // Reset height to auto to get the correct scrollHeight
            textarea.style.height = "auto";

            // Set the height to scrollHeight to expand/shrink
            const newHeight = Math.max(100, textarea.scrollHeight); // Minimum 100px
            textarea.style.height = `${newHeight}px`;
        }
    }, [inputText, firstType, showPreview]); // Run when text changes or type changes

    const characterCount = inputText.length;
    console.log('firstLength:', firstLength, 'length:', length);

    const hasLimit = firstLength !== undefined

    // 2. IMPORTANT: If 'value' is provided from parent, use it. 
    // Otherwise, use internal state.
    const text = value !== undefined ? value : inputText;

    const handleInputChange = (event) => {
        const newValue = event.target.value;
        if (firstLength === undefined || newValue.length <= firstLength) {
            // Update local state (if you want to keep it for local-only use)
            setInputText(newValue);

            // 3. TELL THE PARENT!
            if (onChange) {
                onChange(event);
            }
        }
    }

    return (
        <div className={`textinput-wrapper ${isFocused ? "focused" : ""} ${firstType}`}>
            {icon && 
                <div className="textinput-icon-cont">
                    {icon}
                </div>
            }
            {firstType === "short" ? (
                <input
                    type="text"
                    placeholder={placeholder}
                    value={text}
                    onChange={handleInputChange}
                    {...(hasLimit && { maxLength: firstLength })} // Only add maxLength if limit exists
                    onFocus={() => setIsFocused(true)}
                    onBlur={() => setIsFocused(false)}
                />
            ) : (
                <div className="markdown-container">
                    {enableMarkdown && (
                        <>
                            {/*
                            <div className="markdown-toolbar">
                                <button
                                    type="button"
                                    className={`markdown-toggle ${!showPreview ? "active" : ""}`}
                                    onClick={() => setShowPreview(false)}
                                >
                                    Write
                                </button>
                                <button
                                    type="button"
                                    className={`markdown-toggle ${showPreview ? "active" : ""}`}
                                    onClick={() => setShowPreview(true)}
                                >
                                    Preview
                                </button>
                            </div>

                            {!showPreview && (
                                <div className="formatting-toolbar">
                                    <button
                                        type="button"
                                        onClick={() => insertMarkdown('**')}
                                        title="Bold"
                                        className="format-btn"
                                    >
                                        <strong>B</strong>
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => insertMarkdown('*')}
                                        title="Italic"
                                        className="format-btn"
                                    >
                                        <em>I</em>
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => insertMarkdown('~~')}
                                        title="Strikethrough"
                                        className="format-btn"
                                    >
                                        <s>S</s>
                                    </button>
                                    <span className="divider">|</span>

                                    <button
                                        type="button"
                                        onClick={() => insertMarkdown('# ', false)}
                                        title="Heading 1"
                                        className="format-btn"
                                    >
                                        H1
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => insertMarkdown('## ', false)}
                                        title="Heading 2"
                                        className="format-btn"
                                    >
                                        H2
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => insertMarkdown('### ', false)}
                                        title="Heading 3"
                                        className="format-btn"
                                    >
                                        H3
                                    </button>
                                    <span className="divider">|</span>

                                    <button
                                        type="button"
                                        onClick={() => insertMarkdown('- ', false)}
                                        title="Bullet List"
                                        className="format-btn"
                                    >
                                        • List
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => insertMarkdown('1. ', false)}
                                        title="Numbered List"
                                        className="format-btn"
                                    >
                                        1. List
                                    </button>
                                    <span className="divider">|</span>

                                    <button
                                        type="button"
                                        onClick={() => insertMarkdown('> ', false)}
                                        title="Quote"
                                        className="format-btn"
                                    >
                                        " Quote
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => insertMarkdown('```\n', '\n```')}
                                        title="Code Block"
                                        className="format-btn"
                                    >
                                        {'</>'}
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => insertMarkdown('`', '`')}
                                        title="Inline Code"
                                        className="format-btn"
                                    >
                                        {'<code>'}
                                    </button>
                                    <span className="divider">|</span>

                                    <button
                                        type="button"
                                        onClick={() => setModalVisible(true)}
                                        title="Link"
                                        className="format-btn"
                                    >
                                        🔗 Hyperlink
                                    </button>
                                </div>
                            )}

                    */}
                        </>
                    )}
                    {!showPreview ? (
                        <textarea className="textinput-long-cont"
                            ref={textareaRef}
                            placeholder={placeholder}
                            value={text}
                            onChange={handleInputChange}
                                {...(hasLimit && { maxLength: firstLength })} // Only add maxLength if limit exists
                            onFocus={() => setIsFocused(true)}
                            onBlur={() => setIsFocused(false)}
                            rows="4"
                        />
                    ) : (
                        <div className="markdown-preview">
                            <ReactMarkdown>
                                {inputText || "*Nothing to preview*"}
                            </ReactMarkdown>
                        </div>
                    )}
                </div>
            )}
            {hasLimit && (
                <span className={`textinput-charcount ${(firstLength - characterCount) <= 15 ? "low" : ""}`}>
                    {firstLength - characterCount}
                </span>
            )}

            <Modal
                title="Insert Hyperlink" 
                visible={modalVisible}
                onClose={() => setModalVisible(false)}
                actions={
                    <>
                        <Button variant="secondary" text="Cancel" onClick={() => setModalVisible(false)}/>
                        <Button variant="primary" text="Insert" onClick={() => {
                            insertLink()
                        }}/>
                    </>
                }
            >
                <div className="url-modal-main-cont">
                    <TextInput firstType="short" placeholder="Link Text" />
                    <TextInput firstType="short" placeholder="URL"/>
                </div>
            </Modal>
        </div>
    )
}
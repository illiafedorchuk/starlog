
import { useState, type FormEvent } from "react";
import "../../styles/entry-composer.css";

interface EntryComposerProps {
  onSubmit?: (content: string) => void;
}

export default function EntryComposer({ onSubmit }: EntryComposerProps) {
  const [content, setContent] = useState("");

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    const value = content.trim();
    if (!value) return;

    onSubmit?.(value);
    setContent("");
  };

  return (
    <div className="entry-composer">
      <form className="entry-composer-inner" onSubmit={handleSubmit}>
        <div className="entry-star" aria-hidden="true">
          ✧
        </div>

        <textarea
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder="Write something among the stars..."
          rows={1}
          aria-label="Your journal entry"
          className="entry-textarea"
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              e.currentTarget.form?.requestSubmit();
            }
          }}
        />

        <button
          type="submit"
          className="entry-send"
          disabled={!content.trim()}
          aria-label="Send entry"
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            aria-hidden="true"
          >
            <path
              d="M5 12L19 5L15.5 19L11.5 13L5 12Z"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d="M11.5 13L19 5"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
            />
          </svg>
        </button>
      </form>

      <p className="entry-hint">
        <span>↵</span> to send
        <span className="entry-hint-divider">·</span>
        Shift + ↵ for a new line
      </p>
    </div>
  );
}

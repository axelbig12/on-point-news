"use client";

import type { FormEvent } from "react";

export default function DeletePublishedArticleButton({ articleId, action }: { articleId: string; action: (formData: FormData) => void | Promise<void> }) {
  function confirmDelete(event: FormEvent<HTMLFormElement>) {
    if (!window.confirm("Permanently delete this published article? This cannot be undone.")) {
      event.preventDefault();
    }
  }

  return (
    <form action={action} onSubmit={confirmDelete} style={{ marginTop: 14 }}>
      <input type="hidden" name="id" value={articleId} />
      <button type="submit" style={{ padding: 12, background: "#fff", color: "#a11", border: "1px solid #a11", borderRadius: 4, fontWeight: 800 }}>
        Delete published article
      </button>
    </form>
  );
}

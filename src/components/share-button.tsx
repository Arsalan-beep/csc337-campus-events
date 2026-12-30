"use client";

import { toast } from "sonner";

export function ShareButton({ title }: { title: string }) {
  async function share() {
    const url = window.location.href;
    try {
      if (navigator.share) return await navigator.share({ title, url });
      await navigator.clipboard.writeText(url);
      toast.success("Link copied");
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return; // closed by the user
      toast.error("The link could not be copied");
    }
  }
  return (
    <button type="button" onClick={share} className="btn btn-quiet">
      Share
    </button>
  );
}

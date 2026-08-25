"use client";

import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { Button } from "@repo/ui/components/button";
import { Input } from "@repo/ui/components/input";
import { ApiError, searchPriorArt, type PriorArtSearch } from "../../../lib/api";
import { formatDate } from "../../../lib/format";

const SEARCH_ROLES = new Set(["faculty", "student", "admin"]);

export function PriorArtSection({
  projectId,
  role,
  initialSearches,
}: {
  projectId: string;
  role: string | undefined;
  initialSearches: PriorArtSearch[];
}) {
  const [searches, setSearches] = useState(initialSearches);
  const [query, setQuery] = useState("");
  const [searching, setSearching] = useState(false);
  const canSearch = role && SEARCH_ROLES.has(role);

  async function handleSearch(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (query.trim().length < 3) {
      toast.error("Enter at least 3 characters to search");
      return;
    }
    setSearching(true);
    try {
      const result = await searchPriorArt(projectId, query.trim());
      setSearches((prev) => [result, ...prev]);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Prior-art search failed");
    } finally {
      setSearching(false);
    }
  }

  if (!canSearch && searches.length === 0) return null;

  return (
    <section>
      <h2 className="font-medium">Prior Art Search</h2>
      {canSearch && (
        <form onSubmit={handleSearch} className="mt-3 flex gap-2">
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search scholarly prior art…"
            disabled={searching}
          />
          <Button type="submit" disabled={searching} className="rounded-sm">
            {searching ? "Searching…" : "Search"}
          </Button>
        </form>
      )}
      <div className="mt-3 space-y-3">
        {searches.length === 0 && (
          <p className="text-sm text-muted-foreground">No searches run yet.</p>
        )}
        {searches.map((search) => (
          <div key={search.id} className="rounded-sm border border-border p-3 text-sm">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>&ldquo;{search.query}&rdquo;</span>
              <span>{formatDate(search.created_at)}</span>
            </div>
            {search.results.length === 0 ? (
              <p className="mt-2 text-xs text-muted-foreground">
                No matches ({search.provider_status}).
              </p>
            ) : (
              <ul className="mt-2 space-y-1">
                {search.results.map((r, i) => (
                  <li key={i}>
                    <a
                      href={r.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-foreground hover:underline"
                    >
                      {r.title}
                    </a>
                    <span className="ml-1 text-xs text-muted-foreground">
                      {r.authors.join(", ")} {r.year ? `(${r.year})` : ""}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}

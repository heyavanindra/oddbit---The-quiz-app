"use client";

import { useState, type FormEvent } from "react";
import { Search, Shield, UserCheck, UserX } from "lucide-react";

import type { AdminUserSummary } from "@/schema/admin/types";

export function AdminUsersPanel({
  initialUsers,
}: {
  initialUsers: AdminUserSummary[];
}) {
  const [searchInput, setSearchInput] = useState("");
  const [activeFilter, setActiveFilter] = useState("");
  const users = initialUsers.filter((user) =>
    user.email.toLowerCase().includes(activeFilter.toLowerCase()),
  );

  function handleSearch(event: FormEvent) {
    event.preventDefault();
    setActiveFilter(searchInput.trim());
  }

  function handleClear() {
    setSearchInput("");
    setActiveFilter("");
  }

  return (
    <section className="rounded-[24px] border border-border bg-card p-5 sm:p-7">
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <div className="flex items-baseline gap-2.5">
          <h1 className="text-[24px] font-bold tracking-[-0.025em]">Users</h1>
          <span className="text-[13px] text-muted-foreground tabular-nums">
            {users.length} shown
          </span>
        </div>

        <form onSubmit={handleSearch} className="flex items-center gap-2">
          <div className="relative">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-muted-foreground"
              aria-hidden
            />
            <input
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search email"
              className="h-9 w-48 rounded-full border border-border bg-background pr-3 pl-8 text-[13px] text-foreground placeholder:text-muted-foreground/60 focus:border-foreground focus:outline-none sm:w-60"
            />
          </div>
          <button
            type="submit"
            className="inline-flex h-9 cursor-pointer items-center justify-center rounded-full border border-border bg-background px-3.5 text-[13px] font-medium text-foreground transition-colors hover:bg-secondary disabled:opacity-50"
          >
            Search
          </button>
          {activeFilter && (
            <button
              type="button"
              onClick={handleClear}
              className="inline-flex h-9 cursor-pointer items-center justify-center rounded-full px-2.5 text-[13px] text-muted-foreground transition-colors hover:text-foreground"
            >
              Clear
            </button>
          )}
        </form>
      </div>

      {users.length === 0 ? (
        <div className="mt-5 rounded-[18px] border border-border bg-background/60 p-6 text-[14px] text-muted-foreground">
          No users found.
        </div>
      ) : (
        <div className="mt-5 divide-y divide-border rounded-[18px] border border-border bg-background/40">
          {users.map((u) => {
            const isAdmin = u.role === "admin";
            const isBanned = Boolean(u.banned);

            return (
              <div
                key={u.id}
                className="flex flex-col gap-3 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="truncate text-[14.5px] font-semibold text-foreground">
                      {u.name || u.email}
                    </span>
                    <span
                      className={`inline-flex h-5 items-center gap-1 rounded-full px-2 text-[11px] font-semibold ${
                        isAdmin
                          ? "bg-foreground text-background"
                          : "bg-secondary text-muted-foreground"
                      }`}
                    >
                      {isAdmin && <Shield className="size-2.5" />}
                      {isAdmin ? "Admin" : "User"}
                    </span>
                    {isBanned && (
                      <span className="inline-flex h-5 items-center rounded-full bg-incorrect/15 px-2 text-[11px] font-semibold text-incorrect-foreground">
                        Banned
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 truncate text-[13px] text-muted-foreground">
                    {u.email}
                  </p>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <button
                    type="button"
                    disabled
                    className="inline-flex h-9 cursor-pointer items-center justify-center rounded-xl border border-border bg-background px-3 text-[13px] font-medium text-foreground transition-colors hover:bg-secondary disabled:cursor-not-allowed disabled:opacity-45"
                  >
                    {isAdmin ? "Remove admin" : "Make admin"}
                  </button>

                  <button
                    type="button"
                    disabled
                    className="inline-flex h-9 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-border bg-background px-3 text-[13px] font-medium text-foreground transition-colors hover:bg-secondary disabled:cursor-not-allowed disabled:opacity-45"
                  >
                    {isBanned ? (
                      <>
                        <UserCheck className="size-3.5" />
                        <span>Unban</span>
                      </>
                    ) : (
                      <>
                        <UserX className="size-3.5" />
                        <span>Ban</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}

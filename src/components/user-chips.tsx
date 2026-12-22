"use client";

import { userInitials, userTone, type User } from "@/lib/work";

export function UserAvatar({ user, size = "sm" }: { user: Pick<User, "id" | "name">; size?: "xs" | "sm" | "md" }) {
  return (
    <span className={`user-avatar user-avatar-${size} user-tone-${userTone(user.id)}`} aria-hidden="true">
      {userInitials(user.name)}
    </span>
  );
}

export function UserChip({ user, compact = false }: { user: Pick<User, "id" | "name">; compact?: boolean }) {
  return (
    <span className={`user-chip${compact ? " user-chip-compact" : ""} user-tone-${userTone(user.id)}`} title={user.name}>
      <span className="user-chip-avatar" aria-hidden="true">{userInitials(user.name)}</span>
      <span className="user-chip-name">{user.name}</span>
    </span>
  );
}

export function UserChipList({ users, limit = 3, emptyLabel }: {
  users: Pick<User, "id" | "name">[];
  limit?: number;
  emptyLabel?: string;
}) {
  if (!users.length) {
    return emptyLabel ? <span className="user-empty">{emptyLabel}</span> : null;
  }
  const shown = users.slice(0, limit);
  const rest = users.length - shown.length;
  const extraNames = rest > 0 ? users.slice(limit).map((user) => user.name).join(", ") : undefined;

  return (
    <span className="user-chip-list">
      {shown.map((user) => <UserChip key={user.id} user={user} compact />)}
      {rest > 0 && (
        <span className="user-chip user-chip-more" title={extraNames} aria-label={`${rest} user lainnya: ${extraNames}`}>
          +{rest}
        </span>
      )}
    </span>
  );
}

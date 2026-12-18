export function hasAdminAccess(user: {
  role?: string | null;
  banned?: boolean | null;
}) {
  return (
    !user.banned &&
    user.role?.split(",").some((role) => role.trim() === "admin") === true
  );
}

import { createAccessControl } from "better-auth/plugins/access";
import { adminAc, defaultStatements } from "better-auth/plugins/admin/access";

export const statement = {
  ...defaultStatements,
  quiz: ["read", "create", "update", "delete", "publish"],
} as const;

export const ac = createAccessControl(statement);

export const userRole = ac.newRole({
  quiz: ["read"],
});

export const adminRole = ac.newRole({
  ...adminAc.statements,
  quiz: ["read", "create", "update", "delete", "publish"],
});

export const roles = {
  user: userRole,
  admin: adminRole,
};

export type QuizPermissionAction = (typeof statement.quiz)[number];

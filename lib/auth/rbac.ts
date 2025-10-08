export type Role = "admin" | "manager" | "agent" | "read_only" | "automation";

export interface SessionUser {
  id: string;
  role: Role;
  teamIds: string[];
}

export function assertCanAssign(user: SessionUser) {
  if (user.role !== "manager" && user.role !== "admin") {
    throw new Error("Only managers or admins may assign leads");
  }
}

export function assertCanRecycle(user: SessionUser) {
  if (user.role === "read_only") {
    throw new Error("Read only users cannot recycle leads");
  }
}

export function canEditLead(user: SessionUser, ownerId: string | null) {
  if (user.role === "admin" || user.role === "manager") {
    return true;
  }

  if (user.role === "agent" && ownerId === user.id) {
    return true;
  }

  return user.role === "automation";
}

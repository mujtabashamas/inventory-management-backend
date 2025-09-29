// utils/workspaceAuth.js
function canManageWorkspace(user, workspace) {
  // owner always has rights
  if (workspace.ownerId === user.id) return true;

  // check if user is an admin inside the workspace
  return workspace.members.some(
    (m) => m.id === user.id && m.userType === "admin"
  );
}

module.exports = { canManageWorkspace };

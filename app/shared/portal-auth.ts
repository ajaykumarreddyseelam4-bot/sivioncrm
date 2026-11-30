export type PortalId = "admin" | "bde" | "ceo";

function sessionKey(portal: PortalId) {
  return `sivion-crm-demo-auth-${portal}`;
}

export function isPortalSignedIn(portal: PortalId) {
  return window.localStorage.getItem(sessionKey(portal)) === "signed-in";
}

export function signInToPortal(portal: PortalId) {
  window.localStorage.setItem(sessionKey(portal), "signed-in");
}

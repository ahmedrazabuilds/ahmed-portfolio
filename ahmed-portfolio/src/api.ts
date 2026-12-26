/**
 * Tiny API client for the standalone Express server.
 * Every call is POST /api/<name> with a JSON body. The owner session is an
 * httpOnly cookie set by the server, so no token is handled in JavaScript.
 * (The sessionToken fields still present in some call sites are ignored by
 * the server.)
 */
import type { AdminRemark, MediaItem, Message, Portfolio } from "./types";

async function call<T>(
  name: string,
  args: Record<string, unknown> = {},
): Promise<T> {
  const res = await fetch(`/api/${name}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "same-origin",
    body: JSON.stringify(args),
  });
  const data = (await res.json().catch(() => ({}))) as { error?: string } & T;
  if (!res.ok) {
    throw new Error(data.error || "Something went wrong. Please try again.");
  }
  return data;
}

type Args = Record<string, unknown>;
type Ok = { ok: true };

export interface Api {
  getPortfolio(args?: Args): Promise<Portfolio>;
  sendMessage(args: Args): Promise<Ok>;
  submitRemark(args: Args): Promise<Ok>;
  ownerAuthStatus(
    args?: Args,
  ): Promise<{
    isOwner: boolean;
    setupNeeded: boolean;
    authenticated: boolean;
  }>;
  beginOwnerSetup(args: Args): Promise<{ secret: string; otpauthUri: string }>;
  confirmOwnerSetup(
    args: Args,
  ): Promise<{ sessionToken: string; recoveryCodes: string[] }>;
  ownerLoginStep1(args: Args): Promise<{ passwordToken: string }>;
  ownerLoginPassword(args: Args): Promise<{ sessionToken: string }>;
  ownerLogout(args?: Args): Promise<Ok>;
  changeOwnerPassword(args: Args): Promise<{ sessionToken: string }>;
  beginReset2fa(args: Args): Promise<{ secret: string; otpauthUri: string }>;
  confirmReset2fa(args: Args): Promise<{ recoveryCodes: string[] }>;
  saveProject(args: Args): Promise<{ id: number }>;
  deleteProject(args: Args): Promise<Ok>;
  saveSkill(args: Args): Promise<{ id: number }>;
  deleteSkill(args: Args): Promise<Ok>;
  saveExperience(args: Args): Promise<{ id: number }>;
  deleteExperience(args: Args): Promise<Ok>;
  saveCertification(args: Args): Promise<{ id: number }>;
  deleteCertification(args: Args): Promise<Ok>;
  uploadCertificationFile(args: Args): Promise<Ok>;
  saveProfile(args: Args): Promise<Ok>;
  uploadMedia(
    args: Args,
  ): Promise<{ id: number; blobKey: string; url: string }>;
  listMedia(args?: Args): Promise<{ items: MediaItem[] }>;
  deleteMedia(args: Args): Promise<Ok>;
  uploadCv(args: Args): Promise<Ok>;
  removeCv(args?: Args): Promise<Ok>;
  listMessages(args?: Args): Promise<{ messages: Message[] }>;
  setMessageRead(args: Args): Promise<Ok>;
  deleteMessage(args: Args): Promise<Ok>;
  listRemarks(args?: Args): Promise<{ remarks: AdminRemark[] }>;
  setRemarkStatus(args: Args): Promise<Ok>;
  deleteRemark(args: Args): Promise<Ok>;
}

export const api: Api = new Proxy(
  {},
  {
    get:
      (_target, prop: string) =>
      (args: Args = {}) =>
        call(prop, args),
  },
) as Api;

/** Read a browser File as base64 for the upload endpoints. */
export function fileToBase64(
  file: File,
): Promise<{ dataBase64: string; mimeType: string }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Could not read that file."));
    reader.onload = () => {
      const result = String(reader.result ?? "");
      const comma = result.indexOf(",");
      resolve({
        dataBase64: comma >= 0 ? result.slice(comma + 1) : result,
        mimeType: file.type,
      });
    };
    reader.readAsDataURL(file);
  });
}

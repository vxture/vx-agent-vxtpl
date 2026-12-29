/**
 * Shares one revocation stream between session-aware views in a browser tab.
 * @package @vxtpl/app
 * @layer Presentation
 * @category Session
 * @author AI-Generated
 * @date 2026-11-26
 */

"use client";

import { useEffect, useRef } from "react";

let consumers = 0;
let source: EventSource | undefined;
export const SESSION_REVOKED_EVENT = "vxtpl:session-revoked";

function connect() {
  if (consumers && (!source || source.readyState === EventSource.CLOSED)) {
    const stream = new EventSource("/auth/events");
    source = stream;
    stream.addEventListener("revoked", () => {
      if (source !== stream) return;
      stream.close();
      source = undefined;
      window.dispatchEvent(new Event(SESSION_REVOKED_EVENT));
    });
  }
}

function subscribe() {
  if (++consumers === 1) {
    window.addEventListener("online", connect);
    window.addEventListener("focus", connect);
  }
  connect();
  return () => {
    if (--consumers === 0) {
      source?.close();
      source = undefined;
      window.removeEventListener("online", connect);
      window.removeEventListener("focus", connect);
    }
  };
}

// A mounted reader can still receive revocation while its initial request is pending.
export function useSessionRevocation(watchSession: boolean, onRevoked: () => void) {
  const callback = useRef(onRevoked);
  callback.current = onRevoked;
  useEffect(() => {
    const notify = () => callback.current();
    window.addEventListener(SESSION_REVOKED_EVENT, notify);
    return () => window.removeEventListener(SESSION_REVOKED_EVENT, notify);
  }, []);
  useEffect(() => {
    if (watchSession && typeof EventSource !== "undefined") return subscribe();
  }, [watchSession]);
}

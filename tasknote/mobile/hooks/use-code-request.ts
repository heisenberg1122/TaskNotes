import { useEffect, useRef, useState } from 'react';

export function useCodeRequest() {
  const [busy, setBusy] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const inFlight = useRef(false);
  const availableAt = useRef(0);
  const coolingDown = seconds > 0;

  useEffect(() => {
    if (!coolingDown) return;
    const timer = setInterval(() => {
      setSeconds(Math.max(0, Math.ceil((availableAt.current - Date.now()) / 1000)));
    }, 1000);
    return () => clearInterval(timer);
  }, [coolingDown]);

  async function send(action: () => Promise<void>) {
    if (inFlight.current || Date.now() < availableAt.current) return false;
    inFlight.current = true;
    setBusy(true);
    try {
      await action();
      availableAt.current = Date.now() + 30000;
      setSeconds(30);
      return true;
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  }

  return { busy, seconds, send };
}

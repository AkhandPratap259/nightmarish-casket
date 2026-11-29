import { useEffect, useState } from 'react';

export function showToast(message) {
  window.dispatchEvent(new CustomEvent('lifedrop:toast', { detail: message }));
}

export default function Toast() {
  const [message, setMessage] = useState('');
  useEffect(() => {
    function onToast(e) {
      setMessage(e.detail);
      window.clearTimeout(window.__lifedropToastTimer);
      window.__lifedropToastTimer = window.setTimeout(() => setMessage(''), 3500);
    }
    window.addEventListener('lifedrop:toast', onToast);
    return () => window.removeEventListener('lifedrop:toast', onToast);
  }, []);
  if (!message) return null;
  return <div className="toast" role="status" aria-live="polite">{message}</div>;
}

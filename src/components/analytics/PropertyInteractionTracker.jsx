'use client';

import { useEffect } from 'react';

export default function PropertyInteractionTracker({ propertyId }) {
  useEffect(() => {
    if (!propertyId) return;

    const storageKey = `kosgo-property-view:${propertyId}`;
    if (window.sessionStorage.getItem(storageKey)) return;
    window.sessionStorage.setItem(storageKey, '1');

    fetch(`/api/properties/${encodeURIComponent(propertyId)}/interactions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ type: 'VIEW' }),
      keepalive: true,
    }).catch(() => {
      window.sessionStorage.removeItem(storageKey);
    });
  }, [propertyId]);

  return null;
}
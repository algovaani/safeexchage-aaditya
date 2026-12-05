import { useEffect, useState } from 'react';
import { marketingAPI } from '../api/client.js';

export default function Support() {
  const [contacts, setContacts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const payload = await marketingAPI.getSupportContacts();
        if (cancelled) return;
        setContacts(Array.isArray(payload) ? payload : payload?.rows || []);
      } catch {
        if (!cancelled) setContacts([]);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-medium text-text-primary mb-1">Support</h1>
        <p className="text-sm text-text-secondary">Contact our support team</p>
      </div>

      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="skeleton h-24 w-full" />
          ))}
        </div>
      ) : contacts.length ? (
        <div className="space-y-4">
          {contacts.map((c) => {
            const name = String(c.name || '').trim();
            const phone = String(c.phone || '').trim();
            const email = String(c.email || '').trim();

            const isNameVisible = (c.showName ?? true) && Boolean(name);
            const isPhoneVisible = (c.showPhone ?? true) && Boolean(phone);
            const isEmailVisible = (c.showEmail ?? true) && Boolean(email);
            const hasAnyVisible = isNameVisible || isPhoneVisible || isEmailVisible;

            return (
              <div key={String(c._id || c.id)} className="ui-card p-4">
                <div className="space-y-2">
                  {isNameVisible && (
                    <div className="text-sm">
                      <span className="text-text-muted">Name: </span>
                      <span className="text-text-primary font-medium">{name}</span>
                    </div>
                  )}

                  {isPhoneVisible && (
                    <div className="text-sm">
                      <span className="text-text-muted">Phone: </span>
                      <span className="text-text-primary font-medium">{phone}</span>
                    </div>
                  )}

                  {isEmailVisible && (
                    <div className="text-sm">
                      <span className="text-text-muted">Email: </span>
                      <span className="text-text-primary font-medium">{email}</span>
                    </div>
                  )}

                  {!hasAnyVisible && (
                    <p className="text-sm text-text-muted">Contact details hidden by admin</p>
                  )}
                </div>

                <div className="flex flex-wrap gap-2 pt-3">
                  {isPhoneVisible && (
                    <a
                      className="ui-btn ui-btn--primary text-sm"
                      href={`tel:${phone.replace(/\s+/g, '')}`}
                    >
                      Call
                    </a>
                  )}

                  {isEmailVisible && (
                    <a
                      className="ui-btn ui-btn--ghost text-sm"
                      href={`mailto:${email}?subject=${encodeURIComponent('Support')}`}
                    >
                      Gmail
                    </a>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="empty-state">
          <p>No support contacts configured.</p>
        </div>
      )}
    </div>
  );
}


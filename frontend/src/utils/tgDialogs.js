export function tgAlert(message) {
  return new Promise((resolve) => {
    const tg = typeof window !== 'undefined' ? window.Telegram?.WebApp : null;
    if (tg?.showAlert) {
      try {
        tg.showAlert(String(message), () => resolve());
        return;
      } catch {
        // fallback below
      }
    }
    window.alert(String(message));
    resolve();
  });
}

export function tgConfirm(message) {
  return new Promise((resolve) => {
    const tg = typeof window !== 'undefined' ? window.Telegram?.WebApp : null;
    if (tg?.showConfirm) {
      try {
        tg.showConfirm(String(message), (ok) => resolve(Boolean(ok)));
        return;
      } catch {
        // fallback below
      }
    }
    resolve(window.confirm(String(message)));
  });
}

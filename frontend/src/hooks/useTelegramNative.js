import { useEffect } from 'react';

export function useBackButton(enabled, onBack) {
  useEffect(() => {
    const bb = typeof window !== 'undefined' ? window.Telegram?.WebApp?.BackButton : null;
    if (!bb || !enabled || !onBack) return;
    bb.show();
    bb.onClick(onBack);
    return () => {
      bb.offClick(onBack);
      bb.hide();
    };
  }, [enabled, onBack]);
}

export function useMainButton({ text, visible, disabled, loading, onClick }) {
  useEffect(() => {
    const mb = typeof window !== 'undefined' ? window.Telegram?.WebApp?.MainButton : null;
    if (!mb) return;

    if (!visible) {
      mb.hide();
      return;
    }

    mb.setText(text || 'Continue');
    if (disabled) mb.disable();
    else mb.enable();

    if (loading) mb.showProgress(true);
    else mb.hideProgress();

    mb.show();
    if (onClick) mb.onClick(onClick);

    return () => {
      if (onClick) mb.offClick(onClick);
      mb.hideProgress();
      mb.hide();
    };
  }, [text, visible, disabled, loading, onClick]);
}

export function useClosingConfirmation(enabled) {
  useEffect(() => {
    const tg = typeof window !== 'undefined' ? window.Telegram?.WebApp : null;
    if (!tg) return;
    if (enabled && tg.enableClosingConfirmation) {
      tg.enableClosingConfirmation();
    } else if (!enabled && tg.disableClosingConfirmation) {
      tg.disableClosingConfirmation();
    }
    return () => {
      if (tg.disableClosingConfirmation) tg.disableClosingConfirmation();
    };
  }, [enabled]);
}

export function useVerticalSwipes(disableSwipes) {
  useEffect(() => {
    const tg = typeof window !== 'undefined' ? window.Telegram?.WebApp : null;
    if (!tg) return;
    if (disableSwipes && tg.disableVerticalSwipes) {
      tg.disableVerticalSwipes();
    } else if (!disableSwipes && tg.enableVerticalSwipes) {
      tg.enableVerticalSwipes();
    }
    return () => {
      if (tg.enableVerticalSwipes) tg.enableVerticalSwipes();
    };
  }, [disableSwipes]);
}

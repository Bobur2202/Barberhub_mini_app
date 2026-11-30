import React from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';

export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      errorMessage: error?.message || '',
    };
  }

  componentDidCatch(error, info) {
    console.error('ErrorBoundary caught:', error, info);
  }

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    let lang = 'uz';
    try {
      lang = localStorage.getItem('barberhub_lang') || 'uz';
    } catch {}

    const title =
      lang === 'ru'
        ? 'Что-то пошло не так'
        : lang === 'en'
        ? 'Something went wrong'
        : "Kutilmagan xatolik yuz berdi";
    const desc =
      lang === 'ru'
        ? 'Пожалуйста, перезагрузите приложение и попробуйте снова.'
        : lang === 'en'
        ? 'Please reload the app and try again.'
        : "Iltimos, ilovani qayta yuklang va yana urinib ko'ring.";
    const btnText =
      lang === 'ru'
        ? 'Перезагрузить'
        : lang === 'en'
        ? 'Reload'
        : 'Qayta yuklash';

    return (
      <div className="min-h-screen bg-[#0F172A] text-white flex items-center justify-center p-6">
        <div className="max-w-sm w-full bg-slate-900 border border-slate-800 rounded-3xl p-6 text-center space-y-4 shadow-xl">
          <div className="w-14 h-14 rounded-2xl bg-red-500/15 text-red-400 flex items-center justify-center mx-auto">
            <AlertTriangle className="w-7 h-7" />
          </div>
          <h1 className="text-lg font-extrabold">{title}</h1>
          <p className="text-xs text-slate-300 leading-relaxed">{desc}</p>
          {this.state.errorMessage && (
            <p className="text-[11px] text-slate-400 bg-slate-950/60 rounded-xl p-2.5 break-words">
              {this.state.errorMessage}
            </p>
          )}
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="w-full py-3 rounded-2xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold text-sm inline-flex items-center justify-center space-x-2 transition-colors"
          >
            <RefreshCw className="w-4 h-4" />
            <span>{btnText}</span>
          </button>
        </div>
      </div>
    );
  }
}

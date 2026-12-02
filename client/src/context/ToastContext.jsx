import { createContext, useCallback, useContext, useMemo } from 'react';
import hotToast, { Toaster } from 'react-hot-toast';

/*
  App-wide notifications, built on react-hot-toast.
    const toast = useToast();
    toast('Saved');                 // success
    toast('Something broke', 'error');
    const ok = await toast.confirm({ title, message, confirmLabel });  // true / false
*/

const ToastContext = createContext(null);

function ConfirmToast({ t, title, message, confirmLabel, cancelLabel, onResult }) {
  const close = (value) => {
    hotToast.dismiss(t.id);
    onResult(value);
  };
  return (
    <div className={`confirm-toast${t.visible ? '' : ' confirm-toast--leaving'}`} role="alertdialog" aria-label={title}>
      <div className="confirm-toast__body">
        <p className="confirm-toast__title">{title}</p>
        {message && <p className="confirm-toast__msg">{message}</p>}
      </div>
      <div className="confirm-toast__actions">
        <button type="button" className="btn btn--ghost btn--sm" onClick={() => close(false)}>
          {cancelLabel}
        </button>
        <button type="button" className="btn btn--danger-solid btn--sm" onClick={() => close(true)} autoFocus>
          {confirmLabel}
        </button>
      </div>
    </div>
  );
}

export function ToastProvider({ children }) {
  const notify = useCallback((message, kind = 'ok') => {
    if (kind === 'error') hotToast.error(message);
    else hotToast.success(message);
  }, []);

  const confirm = useCallback(
    ({ title, message = '', confirmLabel = 'Remove', cancelLabel = 'Cancel' }) =>
      new Promise((resolve) => {
        hotToast.custom(
          (t) => (
            <ConfirmToast
              t={t}
              title={title}
              message={message}
              confirmLabel={confirmLabel}
              cancelLabel={cancelLabel}
              onResult={resolve}
            />
          ),
          { duration: Infinity, id: 'confirm' }
        );
      }),
    []
  );

  const toast = useMemo(() => Object.assign(notify, { confirm }), [notify, confirm]);

  return (
    <ToastContext.Provider value={toast}>
      {children}
      <Toaster
        position="bottom-center"
        gutter={10}
        containerStyle={{ zIndex: 1100 }}
        toastOptions={{
          className: 'hot-toast',
          duration: 3200,
          success: { iconTheme: { primary: 'var(--orange)', secondary: 'var(--cream)' } },
          error: { iconTheme: { primary: '#e5534b', secondary: 'var(--cream)' }, duration: 4500 },
        }}
      />
    </ToastContext.Provider>
  );
}

export const useToast = () => useContext(ToastContext);

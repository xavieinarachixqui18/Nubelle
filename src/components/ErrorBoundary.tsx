import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'Ocurrió un error inesperado.',
    };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error('App ErrorBoundary caught error:', error, info);
  }

  render() {
    if (this.state.hasError) {
      let friendly = 'Ocurrió un error inesperado en la conexión o el juego.';
      if (
        this.state.message.includes('permission') ||
        this.state.message.includes('PERMISSION_DENIED')
      ) {
        friendly =
          'No se pudo acceder a la sala multijugador por permisos de sesión. Inicia sesión con Google e intenta de nuevo.';
      }
      return (
        <div className="min-h-[100dvh] w-full bg-[#ffd4ea] flex items-center justify-center p-4">
          <div className="max-w-sm w-full bg-[#fff9fb] border-[3px] border-[#e68cb0] shadow-[6px_6px_0_rgba(217,108,152,0.45)] p-5 text-center space-y-3">
            <h2 className="font-pixel text-base text-[#c84d82]">
              ¡Ups! Algo salió mal
            </h2>
            <p className="font-body text-xs text-[#693f5d] leading-relaxed">
              {friendly}
            </p>
            <button
              type="button"
              onClick={() => {
                this.setState({ hasError: false, message: '' });
                window.location.reload();
              }}
              className="w-full min-h-[42px] bg-[#f6b3ce] hover:bg-[#f29ec1] border-2 border-[#d96c98] font-pixel text-xs text-white"
            >
              Recargar Juego
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

import React from 'react';

interface LoaderProps {
  size?: 'sm' | 'md' | 'lg' | 'xl';
  color?: 'blue' | 'green' | 'red' | 'yellow' | 'gray';
  text?: string;
  variant?: 'spinner' | 'dots' | 'pulse' | 'bars';
  fullScreen?: boolean;
}

const Loader: React.FC<LoaderProps> = ({
  size = 'md',
  color = 'blue',
  text,
  variant = 'spinner',
  fullScreen = false
}) => {
  // Configuración de tamaños
  const sizeConfig = {
    sm: { spinner: 'w-4 h-4', text: 'text-sm' },
    md: { spinner: 'w-8 h-8', text: 'text-base' },
    lg: { spinner: 'w-12 h-12', text: 'text-lg' },
    xl: { spinner: 'w-16 h-16', text: 'text-xl' }
  };

  // Configuración de colores
  const colorConfig = {
    blue: 'border-blue-500',
    green: 'border-green-500',
    red: 'border-red-500',
    yellow: 'border-yellow-500',
    gray: 'border-gray-500'
  };

  // Spinner giratorio
  const SpinnerLoader = () => (
    <div className={`${sizeConfig[size].spinner} border-4 border-gray-200 border-t-transparent ${colorConfig[color]} rounded-full animate-spin`} />
  );

  // Puntos animados
  const DotsLoader = () => (
    <div className="flex space-x-1">
      {[0, 1, 2].map((i) => (
        <div
          key={i}
          className={`${sizeConfig[size].spinner.split(' ')[0]} ${sizeConfig[size].spinner.split(' ')[1]} bg-${color}-500 rounded-full animate-bounce`}
          style={{ animationDelay: `${i * 0.1}s` }}
        />
      ))}
    </div>
  );

  // Pulso animado
  const PulseLoader = () => (
    <div className={`${sizeConfig[size].spinner} bg-${color}-500 rounded-full animate-pulse`} />
  );

  // Barras animadas
  const BarsLoader = () => (
    <div className="flex space-x-1 items-end">
      {[0, 1, 2, 3].map((i) => (
        <div
          key={i}
          className={`w-2 bg-${color}-500 rounded animate-pulse`}
          style={{ 
            height: `${12 + (i % 2) * 8}px`,
            animationDelay: `${i * 0.15}s`,
            animationDuration: '0.8s'
          }}
        />
      ))}
    </div>
  );

  // Renderizar variante
  const renderLoader = () => {
    switch (variant) {
      case 'dots':
        return <DotsLoader />;
      case 'pulse':
        return <PulseLoader />;
      case 'bars':
        return <BarsLoader />;
      default:
        return <SpinnerLoader />;
    }
  };

  // Contenedor principal
  const LoaderContainer = ({ children }: { children: React.ReactNode }) => {
    const baseClasses = "flex flex-col items-center justify-center";
    
    if (fullScreen) {
      return (
        <div className={`fixed inset-0 bg-white bg-opacity-90 backdrop-blur-sm z-50 ${baseClasses}`}>
          {children}
        </div>
      );
    }
    
    return (
      <div className={`${baseClasses} p-4`}>
        {children}
      </div>
    );
  };

  return (
    <LoaderContainer>
      {renderLoader()}
      {text && (
        <p className={`mt-3 ${sizeConfig[size].text} text-gray-600 font-medium animate-pulse`}>
          {text}
        </p>
      )}
    </LoaderContainer>
  );
};

export default Loader;

// Componentes específicos para casos comunes
export const PageLoader: React.FC<{ text?: string }> = ({ text = "Cargando..." }) => (
  <Loader variant="spinner" size="lg" color="blue" text={text} fullScreen />
);

export const ButtonLoader: React.FC = () => (
  <Loader variant="spinner" size="sm" color="blue" />
);

export const CardLoader: React.FC<{ text?: string }> = ({ text }) => (
  <Loader variant="dots" size="md" color="gray" text={text} />
);

export const InlineLoader: React.FC = () => (
  <Loader variant="bars" size="sm" color="blue" />
);
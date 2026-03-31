const GAS_CONFIG = {
  CO:  { danger: 35, warning: 10 },
  NO2: { danger: 0.2, warning: 0.1 },
  CO2: { danger: 1.5, warning: 0.1 },
  O2:  { danger: 16,  warning: 19.5, inverse: true }
};

export function getGasAlertColor(gasLabel, dataArray) {
  if (!dataArray || dataArray.length === 0) return 'transparent';
  
  const config = GAS_CONFIG[gasLabel];
  if (!config) return 'transparent';

  const { danger, warning, inverse } = config;
  
  // Encontramos el nivel máximo de alerta en el array de datos
  // 2 = Peligro (Rojo), 1 = Advertencia (Amarillo), 0 = Ok
  const maxAlert = dataArray.reduce((acc, v) => {
    let currentLevel = 0;
    if (inverse) {
      if (v < danger) currentLevel = 2;
      else if (v < warning) currentLevel = 1;
    } else {
      if (v >= danger) currentLevel = 2;
      else if (v >= warning) currentLevel = 1;
    }
    return Math.max(acc, currentLevel);
  }, 0);

  if (maxAlert === 2) return '#ff3b30'; // Rojo
  if (maxAlert === 1) return '#ffd60a'; // Amarillo
  return 'transparent';
}
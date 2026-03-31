export function formatTimestamp(ts) {
    if (!ts) return '-';
    try {
        const d = new Date(ts);
        return d.toLocaleString();
    } catch {
        return ts;
    }
};

export const getGasConfig = (topic = "") => {
    const t = topic.toLowerCase();
    if (t.includes('oxigeno')) return { label: 'O2', unit: '%VOL' };
    if (t.includes('dioxido')) return { label: 'CO2', unit: '%VOL' };
    if (t.includes('oxido_nitroso')) return { label: 'NO2', unit: 'PPM' };
    if (t.includes('monoxido')) return { label: 'CO', unit: 'PPM' };
    return { label: '?', unit: '' };
};

export const getWapsiId = (topic = "") => {
    const parts = topic.split('/');
    // Manejar estructura: mina/wapsi_id/sensor
    // Ej: julcani/wapsi_1/O2 -> devuelve "julcani/wapsi_1"
    if (parts.length >= 2) {
        // Asume que la primera parte es la mina y la segunda el dispositivo
        return `${parts[0]}/${parts[1]}`;
    }
    return "Desconocido";
};

export const neonColors = {
    'O2': '#00d1ff',
    'CO2': '#00ff7f',
    'NO2': '#ff9f0a',
    'CO': '#ff453a',
    'default': '#888888'
};

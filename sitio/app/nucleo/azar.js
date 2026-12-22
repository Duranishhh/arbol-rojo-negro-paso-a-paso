// Azar con semilla: la misma semilla da siempre la misma secuencia. Así una
// operación aleatoria se puede repetir, compartir por enlace y probar.

/** Un paso de mulberry32. Devuelve [semilla nueva, número entre 0 y 1). */
export function sortear(semilla) {
	const s = (semilla + 0x6D2B79F5) | 0;
	let t = Math.imul(s ^ (s >>> 15), 1 | s);
	t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
	return [s, ((t ^ (t >>> 14)) >>> 0) / 4294967296];
}

/** Generador suelto, para las pruebas y para proponer valores. */
export function crearAzar(semilla) {
	let s = semilla | 0;
	const real = () => {
		const [nueva, valor] = sortear(s);
		s = nueva;
		return valor;
	};
	return {
		real,
		/** Entero entre 0 y n - 1. */
		entero: n => Math.floor(real() * n),
		/** Entero entre a y b, ambos incluidos. */
		entre: (a, b) => a + Math.floor(real() * (b - a + 1)),
		elegir: lista => lista[Math.floor(real() * lista.length)]
	};
}

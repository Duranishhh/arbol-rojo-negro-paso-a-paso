// Lo que el alumno elige y lo que ya ha visitado, guardado en su navegador.

const PREFIJO = 'edpp:';

export function leer(clave, porDefecto = null) {
	try {
		const crudo = localStorage.getItem(PREFIJO + clave);
		return crudo === null ? porDefecto : JSON.parse(crudo);
	}
	catch {
		return porDefecto;
	}
}

export function guardar(clave, valor) {
	try {
		localStorage.setItem(PREFIJO + clave, JSON.stringify(valor));
	}
	catch {
		// Sin almacenamiento la página funciona igual; solo no se recuerda.
	}
}

export function temaActual() {
	return leer('tema') || (matchMedia('(prefers-color-scheme: dark)').matches ? 'oscuro' : 'claro');
}

export function aplicarTema(tema = temaActual()) {
	document.documentElement.dataset.tema = tema;
}

export const quiereCalma = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Progreso: { pila: { visto: true, retos: ['0'] } } */
export function anotar(id, cambios) {
	const progreso = leer('progreso', {});
	progreso[id] = { ...progreso[id], ...cambios };
	guardar('progreso', progreso);
}

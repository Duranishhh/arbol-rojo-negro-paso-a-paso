/** ¿Se cumple el reto con lo hecho desde la operación número «desde»? */
export function seLogra(reto, sesion, desde = 0) {
	const entradas = sesion.historial.slice(desde, sesion.operacion + 1);
	if (entradas.length === 0 || (reto.limite && entradas.length > reto.limite)) {
		return false;
	}
	const pasos = entradas.flatMap((_, i) => sesion.trazaDe(desde + i));
	return Boolean(reto.logrado({ modelo: sesion.modelo, pasos, claves: pasos.map(p => p.clave), operaciones: entradas.map(e => e.nombre) }));
}

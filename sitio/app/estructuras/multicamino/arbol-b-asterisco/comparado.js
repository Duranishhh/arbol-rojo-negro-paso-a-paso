// Un árbol B corriente al que llegan las mismas claves en el mismo orden. Solo
// sirve para verlo al lado, así que se construye de una vez y sin contar pasos.

export function arbolB(valores, orden) {
	let raiz = null;
	for (const v of valores) {
		const partes = raiz ? insertar(raiz, v, orden) : [nodo([v])];
		raiz = partes.length === 1 ? partes[0] : nodo([partes[1]], [partes[0], partes[2]]);
	}
	return raiz;
}

const nodo = (claves, hijos = []) => ({ claves, hijos });

/** Devuelve [nodo] o, si se ha partido por la mitad, [izquierda, clave que sube, derecha]. */
function insertar({ claves, hijos }, v, orden) {
	const i = claves.filter(c => c < v).length;
	const [c, h] = [[...claves], [...hijos]];
	if (h.length === 0) {
		c.splice(i, 0, v);
	}
	else {
		const [izquierda, sube, derecha] = insertar(h[i], v, orden);
		h.splice(i, 1, izquierda, ...(derecha ? [derecha] : []));
		c.splice(i, 0, ...(derecha ? [sube] : []));
	}
	if (c.length < orden) {
		return [nodo(c, h)];
	}
	const centro = (c.length - 1) >> 1;
	return [nodo(c.slice(0, centro), h.slice(0, centro + 1)), c[centro], nodo(c.slice(centro + 1), h.slice(centro + 1))];
}

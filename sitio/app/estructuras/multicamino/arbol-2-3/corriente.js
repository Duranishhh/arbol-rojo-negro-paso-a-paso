// El árbol de búsqueda corriente que saldría con las mismas claves, llegadas en
// el mismo orden. No se arregla nunca: sirve para comparar.

/** claves: los datos del modelo. Sus ids van por orden de llegada. */
export function corrienteCon(claves) {
	const llegada = clave => Number(clave.id.slice(1));
	let raiz = null;
	for (const clave of [...claves].sort((a, b) => llegada(a) - llegada(b))) {
		const nuevo = { id: `b${clave.id}`, v: clave.v, izq: null, der: null };
		const camino = caminoHasta(raiz, clave.v);
		if (camino.length === 0) {
			raiz = nuevo;
		}
		else {
			const padre = camino.at(-1);
			padre[clave.v < padre.v ? 'izq' : 'der'] = nuevo;
		}
	}
	return raiz;
}

/** Los nodos que se visitan al buscar un valor, hasta encontrarlo o acabar. */
export function caminoHasta(raiz, valor) {
	const camino = [];
	let n = raiz;
	while (n) {
		camino.push(n);
		n = n.v === valor ? null : valor < n.v ? n.izq : n.der;
	}
	return camino;
}

export function alturaDe(n) {
	return n ? 1 + Math.max(alturaDe(n.izq), alturaDe(n.der)) : 0;
}

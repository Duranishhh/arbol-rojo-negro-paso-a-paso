// Colocación de árboles: compacta, con cada padre centrado sobre sus hijos y sin
// que ningún subárbol pise a otro.

/**
 * @param {*} raiz
 * @param {(n) => Array} hijos Los huecos (null) se respetan: en un árbol binario
 *        un hijo único se dibuja a su lado, no debajo.
 * @param {(n) => number} ancho
 * @param {number} separacion Espacio mínimo entre nodos vecinos.
 * @returns {Array<{nodo, x, nivel, padre, indice}>} En preorden, con la raíz en x = 0.
 */
export function colocarArbol(raiz, hijos, ancho, separacion = 16) {
	if (!raiz) {
		return [];
	}

	function medirRama(nodo) {
		const w = ancho(nodo) / 2;
		const lista = hijos(nodo) || [];
		const ramas = lista.map(h => (h ? medirRama(h) : null));
		const presentes = ramas.filter(Boolean);
		if (presentes.length === 0) {
			return { nodo, ramas, dx: [], izq: [-w], der: [w] };
		}

		const dx = ramas.map(() => 0);
		if (lista.length === 2 && presentes.length === 1) {
			// Hijo único de un árbol binario: desplazado hacia su lado.
			const i = ramas[0] ? 0 : 1;
			const paso = Math.max(30, (ancho(lista[i]) + separacion) / 2);
			dx[i] = i === 0 ? -paso : paso;
		}
		else {
			// Se van poniendo de izquierda a derecha, lo más juntos posible.
			const contorno = [];
			let anterior = -1;
			ramas.forEach((rama, i) => {
				if (!rama) {
					return;
				}
				if (anterior >= 0) {
					let hueco = -Infinity;
					for (let k = 0; k < Math.min(contorno.length, rama.izq.length); k++) {
						hueco = Math.max(hueco, contorno[k] - rama.izq[k] + separacion);
					}
					dx[i] = Math.max(hueco, dx[anterior] + separacion);
				}
				rama.der.forEach((d, k) => {
					contorno[k] = Math.max(contorno[k] ?? -Infinity, dx[i] + d);
				});
				anterior = i;
			});
			const primero = ramas.findIndex(Boolean);
			const centro = (dx[primero] + dx[anterior]) / 2;
			ramas.forEach((rama, i) => {
				if (rama) {
					dx[i] -= centro;
				}
			});
		}

		const izq = [-w];
		const der = [w];
		ramas.forEach((rama, i) => {
			if (!rama) {
				return;
			}
			rama.izq.forEach((v, k) => {
				izq[k + 1] = Math.min(izq[k + 1] ?? Infinity, v + dx[i]);
			});
			rama.der.forEach((v, k) => {
				der[k + 1] = Math.max(der[k + 1] ?? -Infinity, v + dx[i]);
			});
		});
		return { nodo, ramas, dx, izq, der };
	}

	const colocados = [];
	(function bajar(rama, x, nivel, padre, indice) {
		colocados.push({ nodo: rama.nodo, x, nivel, padre, indice });
		rama.ramas.forEach((hija, i) => {
			if (hija) {
				bajar(hija, x + rama.dx[i], nivel + 1, rama.nodo, i);
			}
		});
	})(medirRama(raiz), 0, 0, null, 0);
	return colocados;
}

import { MAXIMO } from '../../_comun/arbol.js';
import { AvlAnotado } from '../../_comun/avl-anotado.js';

/** Cuántos nodos hay en una rama, según lo que tiene anotado el primero. */
const tamano = n => (n ? n.nota : 0);

/**
 * Árbol de búsqueda en el que cada nodo anota el tamaño de su rama. Con eso se
 * pasa de puesto a valor y de valor a puesto en una sola bajada.
 *
 * Mientras dura una consulta, puestos guarda lo que ya se sabe: cuántos van por
 * delante de lo que se busca, cuántos van detrás y qué puestos se han averiguado.
 */
export class ArbolPosiciones extends AvlAnotado {
	crear() {
		super.crear();
		this.puestos = null;
	}

	// ---- La nota: el tamaño ---------------------------------------------------

	calcular(n) {
		return tamano(n.izq) + 1 + tamano(n.der);
	}

	numeros(n) {
		return { izq: tamano(n.izq), der: tamano(n.der) };
	}

	/** Los dos fallos típicos: dejar el tamaño viejo y olvidarse de contarse a sí mismo. */
	predecirNota(n, antes) {
		return { respuesta: this.opciones(n.nota, antes, n.nota - 1) };
	}

	// ---- Insertar y eliminar --------------------------------------------------

	insertar({ valor }) {
		if (this.tamano >= MAXIMO) {
			this.paso('lleno', { maximo: MAXIMO });
			return;
		}
		let padre = null;
		let lado = null;
		for (let n = this.raiz; n; n = n[lado]) {
			if (n.v === valor) {
				this.contar('comparaciones');
				this.paso('insertar.repetido', { valor: n }, { encontrado: [n] });
				return;
			}
			padre = n;
			lado = this.comparar(valor, n);
		}
		const nuevo = this.nodo(valor, { alto: 1, nota: 1 });
		this.enganchar(padre, lado, nuevo);
		this.tamano++;
		if (!padre) {
			this.paso('insertar.raiz', { valor: nuevo }, { nuevo: [nuevo] });
			return;
		}
		this.paso('insertar.hoja', { valor: nuevo, padre }, { nuevo: [nuevo] });
		this.sumar(padre, 1);
		this.equilibrar(padre);
	}

	eliminar({ valor }) {
		const n = this.localizar(valor);
		if (n) {
			this.sacar(n);
		}
	}

	/** Se resta desde el nodo que se ha ido de verdad, no desde la copia. */
	rehacerNotas(n, copiado) {
		this.sumar(n, -1, copiado);
	}

	/** Suma 1 o −1 a los tamaños desde n hasta la raíz. */
	sumar(n, cuanto, copiado) {
		const camino = this.haciaLaRaiz(n);
		camino.forEach(x => { x.nota += cuanto; });
		this.contar('notas', camino.length);
		const datos = { camino, veces: camino.length, padre: n, copiado };
		if (cuanto > 0) {
			// Con todo el árbol en el camino, dos opciones dirían lo mismo.
			const preguntar = camino.length > 1 && camino.length < this.tamano - 1;
			this.paso('insertar.suma', datos, { activo: camino }, preguntar ? { respuesta: 1 } : {});
			return;
		}
		this.paso(copiado ? 'eliminar.resta.abajo' : 'eliminar.resta', datos, { activo: camino }, copiado && copiado !== n ? { respuesta: 1 } : {});
	}

	// ---- Del puesto al valor --------------------------------------------------

	elegir({ puesto }) {
		if (!this.raiz) {
			this.paso('vacio');
			return;
		}
		if (puesto < 1 || puesto > this.tamano) {
			this.paso('elegir.fuera', { puesto, total: this.tamano }, { activo: [this.raiz] });
			return;
		}
		this.abrirPuestos(puesto);
		this.paso('elegir.inicio', { puesto, total: this.tamano }, { activo: [this.raiz] });
		this.bajarAlPuesto(puesto);
	}

	mediana() {
		if (!this.raiz) {
			this.paso('vacio');
			return;
		}
		const puesto = Math.ceil(this.tamano / 2);
		this.abrirPuestos(puesto);
		this.paso(this.tamano % 2 ? 'mediana.impar' : 'mediana.par', { total: this.tamano, puesto, otro: puesto + 1 }, { activo: [this.raiz] });
		this.bajarAlPuesto(puesto, 'mediana.es');
	}

	/** k es siempre el puesto dentro de la rama de n, no el del árbol entero. */
	bajarAlPuesto(k, claveFinal = 'elegir.es') {
		const { puestos } = this;
		let n = this.raiz;
		while (true) {
			const izq = tamano(n.izq);
			const suyo = izq + 1;
			this.contar('visitas');
			this.averiguar(n, puestos.delante + suyo);
			const datos = { nodo: n, izq, k, suyo, puesto: puestos.buscado, vistos: this.cuenta.visitas, total: this.tamano };
			if (k === suyo) {
				// En una hoja no hay nada que predecir: solo puede ser ella.
				this.paso(claveFinal, datos, this.marcas({ encontrado: [n, `puesto[${puestos.buscado}]`] }), n.nota > 1 ? { respuesta: 1 } : {});
				break;
			}
			if (k < suyo) {
				this.apartarDetras(n);
				this.paso('elegir.izq', datos, this.marcas({ comparando: [n] }), { respuesta: 0 });
				n = n.izq;
				continue;
			}
			this.paso('elegir.der', datos, this.marcas({ comparando: [n] }), { respuesta: 2 });
			this.apartarDelante(n);
			this.paso('elegir.descuenta', { ...datos, hijo: n.der, resto: k - suyo }, this.marcas({ activo: [n.der] }),
				{ respuesta: this.opciones(k - suyo, k, k - izq) });
			k -= suyo;
			n = n.der;
		}
		this.puestos = null;
	}

	// ---- Del valor al puesto --------------------------------------------------

	puestoDe({ valor }) {
		if (!this.raiz) {
			this.paso('vacio');
			return;
		}
		const puestos = this.abrirPuestos();
		this.paso('puesto.inicio', { valor }, { activo: [this.raiz] });
		let n = this.raiz;
		while (n && n.v !== valor) {
			n = this.compararPuesto(valor, n);
		}
		if (n) {
			this.contar('comparaciones');
			const [izq, antes] = [tamano(n.izq), puestos.delante];
			puestos.delante += izq;
			const puesto = puestos.delante + 1;
			puestos.rama = null;
			this.averiguar(n, puesto);
			// Si es una hoja, la fila ya solo deja libre su casilla y daría la respuesta.
			this.paso('puesto.es', { valor: n, izq, antes, delante: puestos.delante, puesto }, this.marcas({ encontrado: [n, `puesto[${puesto}]`] }),
				antes > 0 && n.nota > 1 ? { respuesta: this.opciones(puesto, izq + 1, puestos.delante) } : {});
		}
		else {
			this.paso('puesto.no', { valor, delante: puestos.delante, puesto: puestos.delante + 1 }, this.marcas({}));
		}
		this.puestos = null;
	}

	/** Un paso de esa bajada. Devuelve el nodo por el que se sigue. */
	compararPuesto(valor, n) {
		const { puestos } = this;
		const suma = tamano(n.izq) + 1;
		this.contar('comparaciones');
		this.averiguar(n, puestos.delante + suma);
		// Sin rama izquierda, «solo él» y «él y su rama» serían la misma respuesta.
		const preguntar = suma > 1;
		if (valor < n.v) {
			this.apartarDetras(n);
			this.paso('puesto.menor', { valor, nodo: n, suma, delante: puestos.delante }, this.marcas({ comparando: [n] }), preguntar ? { respuesta: 0 } : {});
			return n.izq;
		}
		this.apartarDelante(n);
		this.paso('puesto.mayor', { valor, nodo: n, suma, delante: puestos.delante }, this.marcas({ comparando: [n] }), preguntar ? { respuesta: 2 } : {});
		return n.der;
	}

	// ---- Contar entre dos valores ---------------------------------------------

	/** Dos bajadas: una aparta a los que van antes; la otra, a los que van después. */
	contarEntre({ desde, hasta }) {
		if (!this.raiz) {
			this.paso('vacio');
			return;
		}
		const [a, b] = [Math.min(desde, hasta), Math.max(desde, hasta)];
		const puestos = this.abrirPuestos();
		puestos.rama = null;
		puestos.contando = true;
		this.paso('entre.inicio', { a, b, total: this.tamano }, { activo: [this.raiz] });
		this.apartarLosDeAntes(a, b);
		this.paso('entre.vuelta', { a, b, delante: puestos.delante }, this.marcas({ activo: [this.raiz] }));
		this.apartarLosDeDespues(a, b);
		const quedan = this.tamano - puestos.delante - puestos.detras;
		this.paso(quedan ? 'entre.fin' : 'entre.nadie', { a, b, total: this.tamano, delante: puestos.delante, detras: puestos.detras, quedan },
			this.marcas({ solucion: this.nodos().slice(puestos.delante, puestos.delante + quedan) }));
		this.puestos = null;
	}

	apartarLosDeAntes(a, b) {
		const { puestos } = this;
		let n = this.raiz;
		while (n) {
			const izq = tamano(n.izq);
			this.contar('comparaciones');
			this.averiguar(n, puestos.delante + izq + 1);
			const datos = { nodo: n, a, b, izq, suma: izq + 1 };
			if (n.v === a) {
				puestos.delante += izq;
				this.paso('entre.antes.justo', datos, this.marcas({ activo: [n] }));
				return;
			}
			if (n.v < a) {
				this.apartarDelante(n);
				this.paso('entre.antes.fuera', datos, this.marcas({ comparando: [n] }));
				n = n.der;
			}
			else {
				this.paso('entre.antes.sigue', datos, this.marcas({ comparando: [n] }));
				n = n.izq;
			}
		}
	}

	apartarLosDeDespues(a, b) {
		const { puestos } = this;
		let n = this.raiz;
		while (n) {
			const der = tamano(n.der);
			this.contar('comparaciones');
			this.averiguar(n, this.tamano - puestos.detras - der);
			const datos = { nodo: n, a, b, der, suma: der + 1 };
			if (n.v === b) {
				puestos.detras += der;
				this.paso('entre.despues.justo', datos, this.marcas({ activo: [n] }));
				return;
			}
			if (n.v > b) {
				this.apartarDetras(n);
				this.paso('entre.despues.fuera', datos, this.marcas({ comparando: [n] }));
				n = n.izq;
			}
			else {
				this.paso('entre.despues.sigue', datos, this.marcas({ comparando: [n] }));
				n = n.der;
			}
		}
	}

	// ---- Lo que ya se sabe durante una consulta -------------------------------

	abrirPuestos(buscado = null) {
		this.puestos = { buscado, delante: 0, detras: 0, rama: this.raiz, contando: false, fichas: [] };
		return this.puestos;
	}

	/** El puesto de n en todo el árbol, que sale de los tamaños sin recorrer nada. */
	averiguar(n, puesto) {
		if (!this.puestos.fichas.some(f => f.puesto === puesto)) {
			this.puestos.fichas.push({ id: `p${n.id}`, v: n.v, puesto, desde: `/${n.id}` });
		}
	}

	/** n y su rama izquierda van por delante de lo que se busca. */
	apartarDelante(n) {
		this.puestos.delante += tamano(n.izq) + 1;
		this.puestos.rama &&= n.der;
	}

	/** n y su rama derecha van detrás. */
	apartarDetras(n) {
		this.puestos.detras += tamano(n.der) + 1;
		this.puestos.rama &&= n.izq;
	}

	/** Lo apartado y, encima, lo que toca señalar en este paso. */
	marcas(propias) {
		const orden = this.nodos();
		const { delante, detras } = this.puestos;
		return { visitado: orden.slice(0, delante), descartado: orden.slice(orden.length - detras), ...propias };
	}

	/** El de una hoja es siempre 1 y no hace falta decirlo. */
	detalle(n) {
		if (n.nota === null) {
			return 'con tamaño pendiente';
		}
		return n.nota === 1 ? '' : `con tamaño ${n.nota}`;
	}
}

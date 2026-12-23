import { ArbolBusqueda, MAXIMO } from '../../_comun/arbol.js';
import { mostrar } from '../../../nucleo/textos.js';

const NOMBRE = { izq: 'izquierda', der: 'derecha' };
const ENLACE = { izq: 'izquierdo', der: 'derecho' };
const OTRO = { izq: 'der', der: 'izq' };

/** Padre e hijo con el mismo valor: la frase tiene que decir cuál es cuál. */
const pegado = (n, padre) => (padre.v === n.v ? '.pegado' : '');

/**
 * Árbol binario de búsqueda sin valores repetidos.
 *
 * Cuatro campos solo existen mientras dura una operación, para que se vean:
 * - viajero: el valor que baja comparándose, y el nodo junto al que va.
 * - hueco: el enlace nulo del que se está hablando.
 * - salto: un nodo al que ya nadie señala, justo antes de desaparecer.
 * - vuela: el valor que se copia de un nodo a otro.
 */
class ArbolSinEquilibrar extends ArbolBusqueda {
	crear() {
		super.crear();
		this.salida = null;
		this.ideal = null;
		this.despejar();
	}

	despejar() {
		this.viajero = null;
		this.hueco = null;
		this.salto = null;
		this.vuela = null;
	}

	// ---- Bajar comparando -----------------------------------------------------

	/**
	 * Baja desde la raíz con el viajero al lado. Devuelve { igual } si encuentra su
	 * valor, o { padre, lado, descartado } si termina en un hueco.
	 */
	bajar(viajero) {
		const descartado = [];
		let n = this.raiz;
		let desde = 'izq';
		for (;;) {
			this.viajero = { ...viajero, junto: n.id, lado: desde };
			this.contar('comparaciones');
			if (viajero.v === n.v) {
				this.viajero = null;
				return { igual: n };
			}
			const lado = viajero.v < n.v ? 'izq' : 'der';
			const sobra = this.rama(n, OTRO[lado]);
			this.paso(`bajar.${lado}${sobra.length ? '' : '.sola'}`, { valor: viajero, actual: n },
				{ descartado: [...descartado, ...sobra], comparando: [n] }, { respuesta: lado === 'izq' ? 0 : 1 });
			descartado.push(n, ...sobra);
			if (!n[lado]) {
				this.asomarse(n, lado);
				return { padre: n, lado, descartado };
			}
			desde = lado;
			n = n[lado];
		}
	}

	/** El viajero llega a un enlace nulo y se queda junto a él. */
	asomarse(padre, lado) {
		this.hueco = { id: `${padre.id}.${lado}.hueco`, padre: padre.id, lado };
		this.viajero = { ...this.viajero, junto: this.hueco.id, lado };
	}

	/** Todo lo que cuelga de n por un lado: nodos y enlaces. */
	rama(n, lado) {
		const hijo = n[lado];
		return hijo ? [`${n.id}.${lado}`, hijo, ...this.rama(hijo, 'izq'), ...this.rama(hijo, 'der')] : [];
	}

	/** Devuelve el nodo con ese valor, o null contando que no está. */
	localizar(valor) {
		if (!this.raiz) {
			this.paso('vacio');
			return null;
		}
		const { igual, padre, lado, descartado } = this.bajar({ id: 'buscado', v: valor });
		if (!igual) {
			this.paso('buscar.no', { valor: this.viajero, padre, lado: NOMBRE[lado] }, { descartado, activo: [this.hueco] });
			this.despejar();
			return null;
		}
		return igual;
	}

	buscar({ valor }) {
		const n = this.localizar(valor);
		if (n) {
			this.paso('buscar.si', { nodo: n, veces: this.cuenta.comparaciones, total: this.tamano }, { encontrado: [n] }, { respuesta: 2 });
		}
	}

	// ---- Insertar -------------------------------------------------------------

	insertar({ valor }) {
		if (this.tamano >= MAXIMO) {
			this.paso('lleno', { maximo: MAXIMO });
			return;
		}
		const nuevo = this.nodo(valor);
		if (!this.raiz) {
			this.colgarDe(null, null, nuevo);
			this.paso('insertar.raiz', { valor: nuevo }, { nuevo: [nuevo] });
			return;
		}
		const { igual, padre, lado, descartado } = this.bajar({ id: nuevo.id, v: valor });
		if (igual) {
			this.paso('insertar.repetido', { valor: igual }, { encontrado: [igual] }, { respuesta: 2 });
			return;
		}
		this.paso('insertar.hueco', { valor: nuevo, padre, lado: NOMBRE[lado] }, { descartado, activo: [this.hueco] });
		this.despejar();
		this.colgarDe(padre, lado, nuevo);
		this.paso('insertar.hoja', { valor: nuevo, padre, enlace: ENLACE[lado] }, { nuevo: [nuevo, `${padre.id}.${lado}`] });
	}

	colgarDe(padre, lado, nuevo) {
		this.enganchar(padre, lado, nuevo);
		this.contar('enlaces');
		this.tamano++;
	}

	// ---- Eliminar -------------------------------------------------------------

	eliminar({ valor }) {
		const n = this.localizar(valor);
		if (!n) {
			return;
		}
		if (n.izq && n.der) {
			this.paso('dosHijos.ver', { nodo: n }, { borrar: [n] }, { respuesta: 2 });
			this.quitar(this.relevar(n), 'abajo');
			return;
		}
		const hijo = n.izq || n.der;
		this.paso(hijo ? 'unHijo.ver' : n.padre ? 'hoja.ver' : 'hoja.verUnica', { nodo: n, hijo, padre: n.padre }, { borrar: [n] }, { respuesta: hijo ? 1 : 0 });
		this.quitar(n, hijo ? 'unHijo' : 'hoja');
	}

	/** Copia en n el valor que lo sustituye. Devuelve el nodo de abajo, que ahora sobra. */
	relevar(n) {
		const { textos, lado } = this.relevo;
		const vuelta = OTRO[lado];
		let r = n[lado];
		this.contar('visitas');
		this.paso(`${textos}.${r[vuelta] ? 'busca' : 'directo'}`, { nodo: n, hijo: r }, { borrar: [n], activo: [r] }, this.preguntarRelevo(n));
		while (r[vuelta]) {
			r = r[vuelta];
			this.contar('visitas');
			this.paso(`${textos}.${r[vuelta] ? 'baja' : 'llega'}`, { nodo: n, hijo: r }, { borrar: [n], activo: [r] });
		}
		const viejo = n.v;
		n.v = r.v;
		this.contar('copias');
		this.vuela = { ...this.copia(r), en: n.id };
		this.paso(`${textos}.copia`, { valor: n, viejo }, { nuevo: [n], borrar: [r] });
		this.vuela = null;
		return r;
	}

	/** Para confundir: el hijo de ese lado, que no siempre es él, y el vecino del otro lado. */
	preguntarRelevo(n) {
		const { lado } = this.relevo;
		const elegido = this.extremoDe(n[lado], OTRO[lado]);
		const vecino = this.extremoDe(n[OTRO[lado]], lado);
		const valores = [...new Set([elegido.v, n[lado].v, vecino.v])].sort((a, b) => a - b);
		return { respuesta: { correcta: valores.indexOf(elegido.v), opciones: valores.map(v => `El ${mostrar(v)}`) } };
	}

	/**
	 * Quita un nodo que tiene, como mucho, un hijo. caso: 'hoja', 'unHijo' o, si su
	 * valor ya está copiado más arriba, 'abajo'.
	 */
	quitar(n, caso) {
		const hijo = n.izq || n.der;
		if (hijo) {
			this.saltarse(n, hijo, caso);
		}
		else {
			this.soltar(n, caso);
		}
	}

	/** Sin hijos: el enlace que lo señalaba pasa a ser nulo. */
	soltar(n, caso) {
		const { padre } = n;
		const lado = this.ladoDe(n);
		this.enganchar(padre, lado, null);
		this.contar('enlaces');
		this.tamano--;
		if (!padre) {
			this.paso('hoja.ultima', { nodo: n.v });
			return;
		}
		this.hueco = { id: `${padre.id}.${lado}.hueco`, padre: padre.id, lado };
		this.paso(`${caso}.suelta${pegado(n, padre)}`, { nodo: n.v, padre, enlace: ENLACE[lado] }, { activo: [this.hueco] }, caso === 'abajo' ? { respuesta: 0 } : {});
		this.despejar();
	}

	/** Con un hijo: quien señalaba al nodo pasa a señalar a ese hijo. */
	saltarse(n, hijo, caso) {
		const { padre } = n;
		const lado = this.ladoDe(n);
		this.enganchar(padre, lado, hijo);
		this.contar('enlaces');
		this.tamano--;
		this.salto = { nodo: n, padre: padre && padre.id, lado, hijo: hijo.id };
		this.paso(padre ? `${caso}.salta${pegado(n, padre)}` : 'unHijo.saltaRaiz', { nodo: n, hijo, padre, enlace: ENLACE[lado] },
			{ borrar: [n], activo: [padre ? `${padre.id}.${lado}` : 'puntero:raíz'] }, caso === 'abajo' ? { respuesta: 1 } : {});
		this.despejar();
		this.paso(`${caso}.sube`, { nodo: n.v, hijo }, { activo: [hijo] });
	}

	// ---- Mínimo, máximo y siguiente ---------------------------------------------

	minimo() {
		this.irAlExtremo('izq', 'minimo');
	}

	maximo() {
		this.irAlExtremo('der', 'maximo');
	}

	/** El menor está al final de la rama izquierda; el mayor, al final de la derecha. */
	irAlExtremo(lado, textos) {
		if (!this.raiz) {
			this.paso('vacio');
			return;
		}
		const descartado = [];
		let n = this.raiz;
		this.contar('visitas');
		while (n[lado]) {
			descartado.push(...this.rama(n, OTRO[lado]));
			this.paso(`${textos}.sigue`, { nodo: n, hijo: n[lado] }, { descartado, activo: [n] }, { respuesta: 0 });
			descartado.push(n);
			n = n[lado];
			this.contar('visitas');
		}
		this.paso(`${textos}.es`, { nodo: n }, { descartado: [...descartado, ...this.rama(n, OTRO[lado])], encontrado: [n] }, { respuesta: 1 });
	}

	extremoDe(n, lado) {
		return n[lado] ? this.extremoDe(n[lado], lado) : n;
	}

	/**
	 * El menor de los valores mayores que uno dado, esté o no en el árbol. Cada vez
	 * que se tuerce a la izquierda, el nodo que se deja atrás es el mejor hasta ahora.
	 */
	siguiente({ valor }) {
		if (!this.raiz) {
			this.paso('vacio');
			return;
		}
		const buscado = { id: 'buscado', v: valor };
		const descartado = [];
		let candidato = null;
		let n = this.raiz;
		let desde = 'izq';
		while (n) {
			this.viajero = { ...buscado, junto: n.id, lado: desde };
			this.contar('comparaciones');
			const sirve = n.v > valor;
			const lado = sirve ? 'izq' : 'der';
			if (sirve) {
				descartado.push(candidato, ...this.rama(n, 'der'));
				candidato = n;
			}
			else {
				descartado.push(...this.rama(n, 'izq'));
			}
			this.paso(`siguiente.${sirve ? 'candidato' : n.v === valor ? 'igual' : 'pasa'}`, { nodo: n, valor: buscado },
				{ descartado, frontera: [candidato], comparando: sirve ? [] : [n] }, { respuesta: sirve ? 0 : 1 });
			if (!sirve) {
				descartado.push(n);
			}
			if (!n[lado]) {
				this.asomarse(n, lado);
			}
			desde = lado;
			n = n[lado];
		}
		this.paso(candidato ? 'siguiente.si' : 'siguiente.no', { valor: buscado, nodo: candidato }, { descartado, encontrado: [candidato] });
		this.despejar();
	}

	// ---- Recorrer ---------------------------------------------------------------

	recorrer() {
		if (!this.raiz) {
			this.paso('vacio');
			return;
		}
		this.salida = [];
		const vistos = [];
		for (const n of this.nodos()) {
			// La copia nace sobre el nodo y viaja hasta la salida.
			this.salida.push({ id: `s${n.id}`, v: n.v, desde: `/${n.id}` });
			this.contar('visitas');
			this.paso(n.izq ? 'recorrer.trasIzquierda' : 'recorrer.sinIzquierda', { nodo: n }, { visitado: vistos, activo: [n] });
			vistos.push(n);
		}
		this.paso('recorrer.fin', {}, { visitado: vistos });
		this.salida = null;
	}

	// ---- Comparar la altura -------------------------------------------------------

	/** Pone al lado el árbol más bajo que se puede hacer con los mismos valores. */
	compararAltura() {
		if (!this.raiz) {
			this.paso('vacio');
			return;
		}
		if (this.tamano === 1) {
			this.paso('altura.uno', { nodo: this.raiz }, { solucion: [this.raiz] });
			return;
		}
		const camino = this.caminoMasLargo(this.raiz);
		const hondo = camino.at(-1);
		const datos = { raiz: this.raiz, nodo: hondo, niveles: camino.length, total: this.tamano };
		this.paso('altura.camino', datos, { solucion: this.conEnlaces(camino) });

		const ideal = this.porMitades(this.nodos());
		const minimo = this.altura(ideal);
		if (minimo === camino.length) {
			this.paso('altura.optima', datos);
			return;
		}
		this.ideal = ideal;
		this.paso('altura.ideal', { ...datos, minimo }, {}, this.preguntarNiveles(minimo));
		const alli = this.caminoHasta(ideal, hondo.v);
		this.paso('altura.precio', { ...datos, alli: alli.length, medio: ideal }, { solucion: [...this.conEnlaces(camino), ...this.conEnlaces(alli)] });
		this.ideal = null;
	}

	/** Un árbol nuevo: el valor de en medio arriba y, a cada lado, lo mismo con su mitad. */
	porMitades(nodos) {
		if (nodos.length === 0) {
			return null;
		}
		const medio = nodos.length >> 1;
		const n = nodos[medio];
		return { id: `i${n.id}`, v: n.v, desde: `/${n.id}`, izq: this.porMitades(nodos.slice(0, medio)), der: this.porMitades(nodos.slice(medio + 1)) };
	}

	/** Para confundir: un nivel de menos, algo más de la mitad de los valores y tantos como valores. */
	preguntarNiveles(minimo) {
		const opciones = [...new Set([minimo - 1, minimo, Math.ceil(this.tamano / 2) + 1, this.tamano])].sort((a, b) => a - b);
		return { respuesta: { correcta: opciones.indexOf(minimo), opciones: opciones.map(String) } };
	}

	caminoMasLargo(n) {
		if (!n) {
			return [];
		}
		const [izq, der] = [this.caminoMasLargo(n.izq), this.caminoMasLargo(n.der)];
		return [n, ...(der.length > izq.length ? der : izq)];
	}

	caminoHasta(n, valor) {
		return n.v === valor ? [n] : [n, ...this.caminoHasta(valor < n.v ? n.izq : n.der, valor)];
	}

	/** Los nodos de un camino y los enlaces que los unen. */
	conEnlaces(camino) {
		return camino.flatMap((n, i) => (i === 0 ? [n] : [`${camino[i - 1].id}.${camino[i - 1].izq === n ? 'izq' : 'der'}`, n]));
	}
}

/** A un nodo con dos hijos lo sustituye el mayor de los menores. */
export class ConPredecesor extends ArbolSinEquilibrar {
	get relevo() {
		return { textos: 'pre', lado: 'izq' };
	}
}

/** A un nodo con dos hijos lo sustituye el menor de los mayores. */
export class ConSucesor extends ArbolSinEquilibrar {
	get relevo() {
		return { textos: 'suc', lado: 'der' };
	}
}

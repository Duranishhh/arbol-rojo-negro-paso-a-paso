import { Conjuntos, LETRA, leerOrden } from './modelo.js';

/**
 * Cada conjunto es una tabla de cubetas. El resto de dividir un valor entre el
 * número de cubetas dice en cuál va, así que preguntar por él es mirar solo una.
 */
export class ConjuntosHash extends Conjuntos {
	crear({ cubetas = 5 } = {}) {
		this.cubetas = cubetas;
		super.crear();
	}

	forma() {
		return { cubetas: this.cubetas };
	}

	vacio() {
		return Array.from({ length: this.cubetas }, () => []);
	}

	/** Todos los valores, cubeta por cubeta. */
	valores(cual) {
		return this[cual].flat();
	}

	guardar(cual, dato) {
		this[cual][this.cubetaDe(dato.v)].push(dato);
	}

	cubetaDe(valor) {
		return valor % this.cubetas;
	}

	/** Compara con los de la cubeta, uno a uno, hasta dar con el mismo valor. */
	mirar(cual, valor) {
		const cubeta = this[cual][this.cubetaDe(valor)];
		const k = cubeta.findIndex(d => d.v === valor);
		this.contar('comparaciones', k < 0 ? cubeta.length : k + 1);
		return k < 0 ? null : cubeta[k];
	}

	// ---- Un conjunto solo -------------------------------------------------------

	localizar(valor, cual) {
		const i = this.cubetaDe(valor);
		const dato = this.nuevo(valor, cual);
		this.viajera = { dato, donde: cual, i };
		this.contar('calculos');
		this.paso('cuenta', { valor: dato, m: this.cubetas, i, ultima: this.cubetas - 1, cual: LETRA[cual] }, { activo: [dato, `${cual}[${i}]`] }, { respuesta: this.candidatas(valor, i) });
		return { igual: this.mirar(cual, valor), dato };
	}

	/** Tres cubetas creíbles para la pregunta; una es el cociente, que se confunde con el resto. */
	candidatas(valor, i) {
		const m = this.cubetas;
		const posibles = [i, Math.floor(valor / m), valor % 10, (i + 1) % m, (i + 2) % m].filter(c => c < m);
		const elegidas = [...new Set(posibles)].slice(0, 3).sort((a, b) => a - b);
		return { correcta: elegidas.indexOf(i), opciones: elegidas.map(c => `La ${c}`) };
	}

	trasLaCuenta(respuesta) {
		return { respuesta };
	}

	contarQueNoEsta(cual) {
		const { dato, i } = this.viajera;
		this.paso('consultar.no', { valor: dato, i, cual: LETRA[cual], veces: this.comparaciones }, { activo: [`${cual}[${i}]`] });
	}

	entrar(cual, { dato }) {
		const i = this.cubetaDe(dato.v);
		this.viajera = null;
		this.guardar(cual, dato);
		this.contar('movimientos');
		this.paso('anadir.entra', { valor: dato, i, cual: LETRA[cual] }, { nuevo: [dato] }, this.trasLaCuenta(0));
	}

	sacar(cual, dato) {
		const i = this.cubetaDe(dato.v);
		this[cual][i] = this[cual][i].filter(d => d !== dato);
		this.contar('movimientos');
		this.paso('quitar.fuera', { valor: { texto: dato.v }, i, cual: LETRA[cual], quedan: this.valores(cual).length }, { activo: [`${cual}[${i}]`] });
	}

	// ---- Los dos a la vez ---------------------------------------------------------

	/** Lleva una copia del valor a la cubeta que le toca en otro conjunto y mira si está. */
	preguntar(dato, donde) {
		const i = this.cubetaDe(dato.v);
		this.viajera = { dato: this.duplicar(dato), donde, i };
		this.contar('calculos');
		return { igual: this.mirar(donde, dato.v), i };
	}

	/** Deja en el resultado la copia que se había llevado a preguntar. */
	pasar() {
		const { dato } = this.viajera;
		this.viajera = null;
		this.guardar('r', dato);
		this.contar('copias');
		return dato;
	}

	unir() {
		this.limpiar();
		if (this.nadaQueUnir()) {
			return;
		}
		this.r = this.vacio();
		this.nombreResultado = 'A ∪ B';
		const deA = this.valores('a').map(d => this.duplicar(d));
		deA.forEach(d => this.guardar('r', d));
		this.contar('copias', deA.length);
		this.paso(deA.length > 0 ? 'unir.copia' : 'unir.sinCopia', {}, { nuevo: deA });
		for (const dato of this.valores('b')) {
			const { igual, i } = this.preguntar(dato, 'r');
			if (igual) {
				this.paso('unir.repetido', { valor: dato, i, m: this.cubetas }, { activo: [dato], encontrado: [igual] }, { respuesta: 1 });
			}
			else {
				const copia = this.pasar();
				this.paso('unir.entra', { valor: dato, i, m: this.cubetas }, { activo: [dato], nuevo: [copia] }, { respuesta: 0 });
			}
		}
		this.terminar('unir');
	}

	/** Se recorre el que menos tiene, porque se hace una pregunta por cada valor. */
	cruzar() {
		this.limpiar();
		if (this.nadaQueCruzar()) {
			return;
		}
		const [n, k] = [this.valores('a').length, this.valores('b').length];
		const [de, otro] = n <= k ? ['a', 'b'] : ['b', 'a'];
		this.r = this.vacio();
		this.nombreResultado = 'A ∩ B';
		const datos = { de: LETRA[de], otro: LETRA[otro], n: Math.min(n, k), k: Math.max(n, k) };
		this.paso(n === k ? 'cruzar.empate' : 'cruzar.menor', datos, {}, n === k ? {} : { respuesta: de === 'a' ? 0 : 1 });
		this.filtrar(de, otro, { si: 'cruzar.esta', pasa: 'cruzar.pasa', no: 'cruzar.no' });
		this.terminar('cruzar');
	}

	restar({ orden }) {
		this.limpiar();
		const [de, otro] = leerOrden(orden);
		if (this.nadaQueRestar(de, otro)) {
			return;
		}
		this.r = this.vacio();
		this.nombreResultado = `${LETRA[de]} − ${LETRA[otro]}`;
		this.paso('restar.empieza', { de: LETRA[de], otro: LETRA[otro] });
		this.filtrar(de, otro, { si: 'restar.esta', no: 'restar.no', pasa: 'restar.pasa', alReves: true });
		this.terminar('restar', { de: LETRA[de], otro: LETRA[otro] });
	}

	/**
	 * Pregunta en un conjunto por cada valor del otro. Pasan al resultado los que
	 * están o, con alReves, los que no están.
	 */
	filtrar(de, otro, { si, no, pasa, alReves = false }) {
		for (const dato of this.valores(de)) {
			const { igual, i } = this.preguntar(dato, otro);
			const datos = { valor: dato, i, m: this.cubetas, de: LETRA[de], otro: LETRA[otro] };
			const marcas = igual ? { activo: [dato], encontrado: [igual] } : { activo: [dato, `${otro}[${i}]`] };
			const sirve = Boolean(igual) !== alReves;
			this.paso(igual ? si : no, datos, marcas, { respuesta: sirve ? 0 : 1 });
			if (sirve) {
				const copia = this.pasar();
				this.paso(pasa, datos, { nuevo: [copia] });
			}
		}
	}

	contenido({ orden }) {
		this.limpiar();
		const [de, otro] = leerOrden(orden);
		if (this.contenidoSinMirar(de, otro)) {
			return;
		}
		this.paso('contenido.recorre', { de: LETRA[de], otro: LETRA[otro] });
		for (const dato of this.valores(de)) {
			const { igual, i } = this.preguntar(dato, otro);
			const datos = { valor: dato, i, de: LETRA[de], otro: LETRA[otro] };
			if (!igual) {
				this.paso('contenido.falta', datos, { error: [dato], activo: [`${otro}[${i}]`] });
				this.viajera = null;
				return;
			}
			this.paso('contenido.esta', datos, { activo: [dato], encontrado: [igual] });
		}
		this.viajera = null;
		this.paso('contenido.si', { de: LETRA[de], otro: LETRA[otro] }, { encontrado: this.valores(de) });
	}
}

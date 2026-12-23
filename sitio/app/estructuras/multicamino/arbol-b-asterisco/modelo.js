import { Modelo } from '../../../nucleo/modelo.js';
import { mostrar } from '../../../nucleo/textos.js';

export const MAXIMO_CLAVES = 28;

/** Cómo se llama a un nodo en las frases: por sus claves. */
const nombre = nodo => ({ texto: nodo.claves.map(c => mostrar(c.v)).join(' · ') || 'vacío', id: nodo.id });

/** Una clave que ya no está en el dibujo. */
const quitada = clave => ({ texto: mostrar(clave.v) });

/** { c0, c1, ... } para nombrar las claves en las opciones de una pregunta. */
const numeradas = claves => Object.fromEntries(claves.map((c, k) => [`c${k}`, c]));

/**
 * Árbol B* de orden m, tal como lo define Knuth: un árbol B en el que todo nodo,
 * salvo la raíz, está lleno al menos en dos tercios.
 *
 * Todo se arregla con la misma operación: juntar las claves de unos hermanos y
 * repartirlas en partes iguales. De dos nodos a dos, de dos a tres, de tres a dos...
 */
export class ArbolBAsterisco extends Modelo {
	crear({ orden = 4 }) {
		this.orden = orden;
		this.raiz = null;
		// En qué orden llegaron las claves: así se puede comparar con un árbol B.
		this.llegadas = [];
		// Las claves que se están repartiendo, en orden, y cuáles irán al padre.
		this.fila = null;
	}

	get maximo() {
		return this.orden - 1;
	}

	/** Dos tercios del máximo, redondeando hacia abajo. */
	get minimo() {
		return Math.floor(2 * this.maximo / 3);
	}

	/** La raíz puede ser mayor: al partirse, cada mitad nace justo en el mínimo. */
	get maximoRaiz() {
		return 2 * this.minimo;
	}

	maximoDe(nodo) {
		return nodo === this.raiz ? this.maximoRaiz : this.maximo;
	}

	leFaltan(nodo) {
		return nodo !== this.raiz && nodo.claves.length < this.minimo;
	}

	// ---- Bajar y buscar -------------------------------------------------------

	/**
	 * Baja leyendo nodos hasta encontrar la clave o llegar a la hoja donde debería
	 * estar. i es su posición en el nodo; camino, los nodos de encima.
	 */
	bajar(valor) {
		const camino = [];
		let nodo = this.raiz;
		for (;;) {
			this.contar('lecturas');
			const i = nodo.claves.filter(c => c.v < valor).length;
			const esta = nodo.claves[i]?.v === valor;
			if (esta || nodo.hijos.length === 0) {
				return { nodo, i, esta, camino };
			}
			camino.push(nodo);
			this.contarRama(valor, nodo, i, camino);
			nodo = nodo.hijos[i];
		}
	}

	contarRama(valor, nodo, i, camino) {
		const [anterior, siguiente] = [nodo.claves[i - 1], nodo.claves[i]];
		const cual = !anterior ? 'primero' : !siguiente ? 'ultimo' : 'medio';
		const ultima = nodo.claves.length - 1;
		const opciones = ['Antes de {c0}', ...nodo.claves.slice(1).map((_, k) => `Entre {c${k}} y {c${k + 1}}`), `Después de {c${ultima}}`];
		this.paso(`bajar.${cual}`, { valor, nodo: nombre(nodo), anterior, siguiente, ...numeradas(nodo.claves) },
			{ visitado: camino, comparando: [anterior, siguiente], activo: [`${nodo.id}.h${i}`] }, { respuesta: { correcta: i, opciones } });
	}

	buscar({ valor }) {
		if (!this.raiz) {
			this.paso('vacio');
			return;
		}
		const { nodo, i, esta, camino } = this.bajar(valor);
		if (!esta) {
			this.noEsta(valor, nodo, camino);
			return;
		}
		this.paso('buscar.si', { clave: nodo.claves[i], nodo: nombre(nodo), lecturas: this.cuenta.lecturas }, { visitado: [...camino, nodo], encontrado: [nodo.claves[i]] });
	}

	noEsta(valor, hoja, camino) {
		this.paso('buscar.no', { valor, hoja: nombre(hoja), lecturas: this.cuenta.lecturas }, { visitado: camino, activo: [hoja] });
	}

	vaciar() {
		this.raiz = null;
		this.llegadas = [];
		this.paso('vaciar');
	}

	// ---- Insertar -------------------------------------------------------------

	insertar({ valor }) {
		if (this.llegadas.length >= MAXIMO_CLAVES) {
			this.paso('lleno', { tope: MAXIMO_CLAVES });
			return;
		}
		const clave = this.dato(valor);
		if (!this.raiz) {
			this.raiz = this.nuevoNodo([clave]);
			this.llegadas.push(valor);
			this.paso('insertar.primera', { clave }, { nuevo: [clave] });
			return;
		}
		const { nodo, i, esta, camino } = this.bajar(valor);
		if (esta) {
			this.paso('insertar.repetida', { clave: nodo.claves[i] }, { visitado: camino, encontrado: [nodo.claves[i]] });
			return;
		}
		const hoja = nombre(nodo);
		nodo.claves.splice(i, 0, clave);
		this.llegadas.push(valor);
		const cabe = nodo.claves.length <= this.maximoDe(nodo);
		this.paso(cabe ? 'insertar.cabe' : 'insertar.desborda', { clave, hoja, n: nodo.claves.length, maximo: this.maximoDe(nodo) },
			{ nuevo: [clave], error: cabe ? [] : [nodo] }, { respuesta: cabe ? 0 : 1 });
		if (!cabe) {
			this.aliviar(nodo, camino);
			this.paso('insertar.fin', { clave, repartos: this.cuenta.repartos || 0, divisiones: this.cuenta.divisiones || 0 }, { encontrado: [clave] });
		}
	}

	/** Le sobra una clave: se reparte con un hermano o, si están llenos, dos nodos pasan a ser tres. */
	aliviar(nodo, camino) {
		while (nodo.claves.length > this.maximoDe(nodo)) {
			if (nodo === this.raiz) {
				this.partirRaiz();
				return;
			}
			const padre = camino.pop();
			const i = padre.hijos.indexOf(nodo);
			const lado = this.hermanoCon(padre, i, h => h.claves.length < this.maximo);
			if (lado) {
				const hermano = padre.hijos[i + lado];
				this.paso(lado < 0 ? 'sobra.izquierda' : 'sobra.derecha', { nodo: nombre(nodo), hermano: nombre(hermano), maximo: this.maximo },
					{ error: [nodo], comparando: [hermano] }, { respuesta: lado < 0 ? 0 : 1 });
				this.repartirEntreDos(padre, i, lado, 'reparto.hecho');
				return;
			}
			this.dosEnTres(padre, i);
			nodo = padre;
		}
	}

	/** Se mira primero al hermano izquierdo: −1 o 1, o 0 si ninguno sirve. Mirarlo es leerlo. */
	hermanoCon(padre, i, sirve) {
		for (const lado of [-1, 1]) {
			const hermano = padre.hijos[i + lado];
			if (hermano) {
				this.contar('lecturas');
				if (sirve(hermano)) {
					return lado;
				}
			}
		}
		return 0;
	}

	dosEnTres(padre, i) {
		const [nodo, hermano] = [padre.hijos[i], padre.hijos[i > 0 ? i - 1 : 1]];
		this.paso('sobra.llenos', { nodo: nombre(nodo), hermano: nombre(hermano), maximo: this.maximo }, { error: [nodo], comparando: [hermano] }, { respuesta: 2 });
		const antes = nombre(padre);
		const { nodos, suben } = this.repartir(padre, Math.max(0, i - 1), 2, 3);
		this.contar('divisiones');
		const cabe = padre.claves.length <= this.maximoDe(padre);
		this.paso(cabe ? 'tres.cabe' : 'tres.desborda', { padre: antes, maximo: this.maximoDe(padre), ...nombrados(nodos), ...separadoras(suben) },
			{ nuevo: [nodos[2]], activo: suben, error: cabe ? [] : [padre] }, { respuesta: cabe ? 0 : 1 });
	}

	/** No tiene hermanos, así que se parte en dos como en un árbol B. */
	partirRaiz() {
		const vieja = this.raiz;
		const centro = this.minimo;
		const sube = vieja.claves[centro];
		this.paso('raiz.elige', { sube, n: vieja.claves.length, maximo: this.maximoRaiz }, { error: [vieja], activo: [sube] });
		const mitad = this.nuevoNodo(vieja.claves.splice(centro + 1), vieja.hijos.splice(centro + 1));
		vieja.claves.pop();
		this.raiz = this.nuevoNodo([sube], [vieja, mitad]);
		this.contar('divisiones');
		this.paso('raiz.parte', { sube, izquierda: nombre(vieja), derecha: nombre(mitad), minimo: this.minimo }, { activo: [sube], nuevo: [mitad] });
	}

	// ---- Repartir -------------------------------------------------------------

	/**
	 * Junta los hijos que hay desde uno dado, con las claves que los separan, y lo
	 * reparte todo a partes iguales en «partes» nodos.
	 */
	repartir(padre, desde, cuantos, partes) {
		const viejos = padre.hijos.slice(desde, desde + cuantos);
		const claves = viejos.flatMap((h, k) => (k === 0 ? h.claves : [padre.claves[desde + k - 1], ...h.claves]));
		const ramas = viejos.flatMap(h => h.hijos);
		const cortes = dondeCortar(claves.length, partes);
		const suben = cortes.map(c => claves[c]);
		this.mostrarFila(claves, cortes, viejos, padre.claves[desde]);

		const nodos = [...cortes, claves.length].map((fin, k) => {
			const nodo = viejos[k] || this.nuevoNodo([]);
			const principio = k === 0 ? 0 : cortes[k - 1] + 1;
			nodo.claves = claves.slice(principio, fin);
			nodo.hijos = ramas.slice(principio, fin + 1);
			return nodo;
		});
		padre.claves.splice(desde, cuantos - 1, ...suben);
		padre.hijos.splice(desde, cuantos, ...nodos);
		return { nodos, suben };
	}

	/** Enseña las claves en fila, como copias, antes de mover nada. */
	mostrarFila(claves, cortes, nodos, separa) {
		const copias = claves.map(c => ({ id: `f${c.id}`, v: c.v, desde: `/${c.id}` }));
		this.fila = { claves: copias, cortes };
		const datos = { n: claves.length, ...separadoras(cortes.map(c => claves[c])), ...numeradas(claves) };
		const marcas = { comparando: nodos, activo: cortes.map(c => copias[c]) };
		if (cortes.length === 1) {
			this.paso('fila.dos', datos, marcas, { respuesta: opcionesDeCorte(claves, cortes[0], claves.indexOf(separa)) });
		}
		else {
			this.paso('fila.tres', datos, marcas);
		}
		this.fila = null;
	}

	repartirEntreDos(padre, i, lado, clave) {
		const desde = lado < 0 ? i - 1 : i;
		const baja = padre.claves[desde];
		const { nodos, suben } = this.repartir(padre, desde, 2, 2);
		this.contar('repartos');
		this.paso(nodos[0].hijos.length > 0 ? 'reparto.conHijos' : clave, { sube: suben[0], baja, ...nombrados(nodos) }, { activo: [suben[0], baja] });
	}

	// ---- Eliminar -------------------------------------------------------------

	eliminar({ valor }) {
		if (!this.raiz) {
			this.paso('vacio');
			return;
		}
		const { nodo, i, esta, camino } = this.bajar(valor);
		if (!esta) {
			this.noEsta(valor, nodo, camino);
			return;
		}
		const hoja = nodo.hijos.length > 0 ? this.sustituir(nodo, i, camino) : this.quitar(nodo, i);
		if (this.raiz && this.leFaltan(hoja)) {
			this.completar(hoja, camino);
			this.paso('eliminar.fin', { valor });
		}
	}

	olvidar(clave) {
		this.llegadas = this.llegadas.filter(v => v !== clave.v);
	}

	/** Quita una clave de una hoja y cuenta cómo queda. */
	quitar(hoja, i) {
		const clave = hoja.claves[i];
		this.paso('eliminar.hoja', { clave }, { borrar: [clave] });
		hoja.claves.splice(i, 1);
		this.olvidar(clave);
		if (hoja !== this.raiz) {
			this.contarFalta('quitar', hoja, { clave: quitada(clave) });
		}
		else if (hoja.claves.length > 0) {
			this.paso('quitar.raiz', { clave: quitada(clave) }, { activo: [hoja] });
		}
		else {
			this.raiz = null;
			this.paso('eliminar.vacio', { clave: quitada(clave) });
		}
		return hoja;
	}

	/** La clave de un nodo con hijos se cambia por la mayor de su rama izquierda. */
	sustituir(nodo, i, camino) {
		const clave = nodo.claves[i];
		this.paso('eliminar.interna', { clave }, { visitado: camino, borrar: [clave] }, { respuesta: 0 });
		camino.push(nodo);
		let hoja = nodo.hijos[i];
		this.contar('lecturas');
		while (hoja.hijos.length > 0) {
			camino.push(hoja);
			this.paso('relevo.baja', { nodo: nombre(hoja) }, { borrar: [clave], activo: [`${hoja.id}.h${hoja.hijos.length - 1}`] });
			hoja = hoja.hijos.at(-1);
			this.contar('lecturas');
		}
		const relevo = hoja.claves.at(-1);
		this.paso('relevo.hoja', { relevo, hoja: nombre(hoja), clave }, { borrar: [clave], activo: [relevo] });
		hoja.claves.pop();
		nodo.claves[i] = relevo;
		this.olvidar(clave);
		this.paso('relevo.sube', { relevo, clave: quitada(clave) }, { activo: [relevo] });
		this.contarFalta('relevo', hoja, { relevo });
		return hoja;
	}

	/** ¿Le quedan claves suficientes a la hoja que acaba de perder una? */
	contarFalta(caso, hoja, datos) {
		const falta = this.leFaltan(hoja);
		this.paso(`${caso}.${falta ? 'falta' : 'basta'}`, { ...datos, n: hoja.claves.length, minimo: this.minimo },
			{ [falta ? 'error' : 'activo']: [hoja] }, { respuesta: falta ? 1 : 0 });
	}

	/** Le falta una clave: se reparte con quien tenga de sobra o, si no hay nadie, tres nodos pasan a ser dos. */
	completar(nodo, camino) {
		while (this.leFaltan(nodo)) {
			const padre = camino.pop();
			const i = padre.hijos.indexOf(nodo);
			const deSobra = h => h.claves.length > this.minimo;
			const lado = this.hermanoCon(padre, i, deSobra);
			if (lado) {
				this.paso(lado < 0 ? 'falta.izquierda' : 'falta.derecha', { nodo: nombre(nodo), hermano: nombre(padre.hijos[i + lado]), minimo: this.minimo },
					{ error: [nodo], comparando: [padre.hijos[i + lado]] }, { respuesta: lado < 0 ? 0 : 1 });
				this.repartirEntreDos(padre, i, lado, 'reparto.repone');
				return;
			}
			if (padre.hijos.length === 2) {
				this.dosEnUno(padre, nodo);
				return;
			}
			const desde = Math.max(0, Math.min(i - 1, padre.hijos.length - 3));
			const lejano = i === desde ? padre.hijos[i + 2] : i === desde + 2 ? padre.hijos[i - 2] : null;
			if (lejano && this.leido(lejano) && deSobra(lejano)) {
				this.repartirEntreTres(padre, desde, nodo, lejano);
				return;
			}
			this.tresEnDos(padre, desde, nodo);
			nodo = padre;
		}
	}

	leido(nodo) {
		this.contar('lecturas');
		return nodo;
	}

	/** El de al lado no puede dar, pero el siguiente sí: las claves pasan a través del de en medio. */
	repartirEntreTres(padre, desde, nodo, lejano) {
		this.paso('falta.lejos', { nodo: nombre(nodo), hermano: nombre(lejano), medio: nombre(padre.hijos[desde + 1]), minimo: this.minimo },
			{ error: [nodo], comparando: [lejano] }, { respuesta: 2 });
		const { nodos, suben } = this.repartir(padre, desde, 3, 3);
		this.contar('repartos');
		this.paso('reparto.entreTres', { ...nombrados(nodos), ...separadoras(suben) }, { activo: suben });
	}

	tresEnDos(padre, desde, nodo) {
		const hermanos = padre.hijos.slice(desde, desde + 3).filter(h => h !== nodo);
		this.paso('falta.nadie', { nodo: nombre(nodo), minimo: this.minimo }, { error: [nodo], comparando: hermanos }, { respuesta: 3 });
		const antes = nombre(padre);
		const { nodos, suben } = this.repartir(padre, desde, 3, 2);
		this.contar('fusiones');
		const falta = this.leFaltan(padre);
		this.paso(falta ? 'dos.falta' : 'dos.basta', { padre: antes, minimo: this.minimo, ...nombrados(nodos), sube: suben[0] },
			{ activo: suben, error: falta ? [padre] : [] }, { respuesta: falta ? 1 : 0 });
	}

	/** Solo pasa bajo la raíz: los demás nodos tienen siempre tres hijos o más. */
	dosEnUno(padre, nodo) {
		const [izquierda, derecha] = padre.hijos;
		const [separa] = padre.claves;
		this.paso('falta.dosSolos', { nodo: nombre(nodo), separa, maximo: this.maximoRaiz }, { error: [nodo], comparando: [nodo === izquierda ? derecha : izquierda] });
		izquierda.claves.push(separa, ...derecha.claves);
		izquierda.hijos.push(...derecha.hijos);
		this.raiz = izquierda;
		this.contar('fusiones');
		this.paso('uno.raiz', { separa, unido: nombre(izquierda) }, { activo: [separa] });
	}

	// ---- Consultas ------------------------------------------------------------

	nuevoNodo(claves, hijos = []) {
		return { id: this.id(), claves, hijos };
	}

	/** Todos los nodos, de arriba abajo y de izquierda a derecha en cada rama. */
	nodos(nodo = this.raiz) {
		return nodo ? [nodo, ...nodo.hijos.flatMap(h => this.nodos(h))] : [];
	}

	/** Las claves de menor a mayor, como datos. */
	enOrden(nodo = this.raiz) {
		if (!nodo) {
			return [];
		}
		return nodo.hijos.length === 0 ? nodo.claves : nodo.hijos.flatMap((h, i) => [...this.enOrden(h), ...nodo.claves.slice(i, i + 1)]);
	}

	valores() {
		return this.enOrden().map(c => c.v);
	}

	/** Cuántas claves caben en los nodos que hay ahora mismo. */
	capacidad() {
		return this.nodos().reduce((suma, n) => suma + this.maximoDe(n), 0);
	}

	describir() {
		if (!this.raiz) {
			return `Árbol B* de orden ${this.orden}, vacío.`;
		}
		const decir = n => (n.claves.map(c => mostrar(c.v)).join(', ') || 'vacío') + (n.hijos.length ? ` (${n.hijos.map(decir).join('; ')})` : '');
		return `Árbol B* de orden ${this.orden}. Raíz ${decir(this.raiz)}. Ocupación: ${this.valores().length} de ${this.capacidad()} sitios.`;
	}
}

/**
 * Qué posiciones irán al padre para que queden «partes» grupos lo más iguales
 * posible. Si no salen justos, los últimos se llevan una clave más.
 */
export function dondeCortar(total, partes) {
	const quedan = total - (partes - 1);
	const cortes = [];
	let hasta = -1;
	for (let k = 0; k < partes - 1; k++) {
		hasta += Math.floor((quedan + k) / partes) + 1;
		cortes.push(hasta);
	}
	return cortes;
}

const nombrados = nodos => Object.fromEntries(nodos.map((n, k) => [['primero', 'segundo', 'tercero'][k], nombre(n)]));
const separadoras = claves => Object.fromEntries(claves.map((c, k) => [`separa${k + 1}`, c]));

/** Tres claves entre las que elegir: la buena, la que separaba antes y otra. */
function opcionesDeCorte(claves, corte, antes) {
	// Con un número par hay dos en el medio: la otra no se ofrece, sería discutible.
	const dudosa = claves.length % 2 === 0 ? corte + 1 : -1;
	const candidatas = [corte, antes, corte - 2, corte + 2].filter((k, i, todas) => claves[k] && k !== dudosa && todas.indexOf(k) === i);
	const elegidas = candidatas.slice(0, 3).sort((a, b) => a - b);
	return { correcta: elegidas.indexOf(corte), opciones: elegidas.map(k => `{c${k}}`) };
}

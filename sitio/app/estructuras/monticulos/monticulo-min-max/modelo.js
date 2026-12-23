import { Modelo } from '../../../nucleo/modelo.js';

export const CAPACIDAD = 31;

export const padreDe = i => (i - 1) >> 1;

/** Lo que cambia entre buscar el menor y buscar el mayor. */
const MIN = { gana: (a, b) => a < b, orden: 'menor', tipo: 'mínimos' };
const MAX = { gana: (a, b) => a > b, orden: 'mayor', tipo: 'máximos' };

/** Lo común a las dos: un arreglo sin huecos con el menor y el mayor a mano. */
class DobleExtremo extends Modelo {
	crear() {
		this.datos = [];
	}

	insertar({ valor }) {
		const n = this.datos.length;
		if (n >= CAPACIDAD) {
			this.paso('insertar.lleno', { maximo: CAPACIDAD });
			return;
		}
		const nuevo = this.dato(valor);
		this.datos.push(nuevo);
		this.contar('movimientos');
		if (n === 0) {
			this.paso('insertar.primero', { valor: nuevo }, { nuevo: [nuevo] });
			return;
		}
		this.colocar(nuevo, n);
		this.terminar();
	}

	/** Los dos extremos, señalados, para cerrar la operación. */
	terminar() {
		if (this.datos.length === 1) {
			this.paso('uno', { valor: this.menor }, { encontrado: [this.menor] });
			return;
		}
		this.paso('fin', { menor: this.menor, mayor: this.mayor }, { encontrado: [this.menor, this.mayor] });
	}

	consultar() {
		if (this.datos.length === 0) {
			this.paso('vacio');
			return;
		}
		if (this.datos.length === 1) {
			this.contar('accesos');
			this.terminar();
			return;
		}
		this.mirarExtremos();
	}

	/** Las dos extracciones empiezan igual cuando no queda casi nada. */
	seAcaba() {
		const n = this.datos.length;
		if (n === 0) {
			this.paso('vacio');
		}
		else if (n === 1) {
			this.paso('sacar.unico', { valor: { texto: this.datos.pop().v } });
		}
		return n < 2;
	}

	/** El último del arreglo tapa el hueco i. Devuelve falso si el hueco era el suyo. */
	taparHueco(i) {
		const sale = this.datos[i];
		const ultimo = this.datos.pop();
		if (ultimo === sale) {
			this.paso('sacar.sinHueco', { valor: { texto: sale.v } });
			return false;
		}
		this.datos[i] = ultimo;
		this.contar('movimientos');
		this.paso('sacar.ultimo', { ultimo, valor: { texto: sale.v } }, { activo: [ultimo] });
		return true;
	}

	vaciar() {
		this.datos = [];
		this.paso('vaciar');
	}

	intercambiar(i, j) {
		[this.datos[i], this.datos[j]] = [this.datos[j], this.datos[i]];
		this.contar('intercambios');
	}

	/** Quién gana entre las posiciones dadas, comparando de una en una. */
	elegir(posiciones, gana) {
		this.contar('comparaciones', posiciones.length - 1);
		return posiciones.reduce((mejor, i) => (gana(this.datos[i].v, this.datos[mejor].v) ? i : mejor));
	}

	describir() {
		const n = this.datos.length;
		return n === 0 ? 'Montículo vacío.' : `Montículo con ${n} ${n === 1 ? 'valor' : 'valores'}, ${this.enPalabras()}.`;
	}
}

// ---- Niveles alternos ---------------------------------------------------------

export const esDeMinimos = i => Math.floor(Math.log2(i + 1)) % 2 === 0;

/** Montículo mín-máx: los niveles se turnan, uno de mínimos y uno de máximos. */
export class MonticuloMinMax extends DobleExtremo {
	crear() {
		super.crear();
		// Las dos posiciones que se comparan saltándose un nivel, para dibujar el salto.
		this.salto = null;
	}

	get menor() {
		return this.datos[0];
	}

	get mayor() {
		const [raiz, izq, der] = this.datos;
		return !izq ? raiz : !der || izq.v >= der.v ? izq : der;
	}

	mirarExtremos() {
		const { menor, mayor } = this;
		this.contar('accesos', Math.min(3, this.datos.length));
		if (this.datos.length === 2) {
			this.paso('consultar.dos', { menor, mayor }, { encontrado: [menor, mayor] });
			return;
		}
		this.contar('comparaciones');
		// Con tres valores los dos hijos son también las hojas: la pregunta tendría dos respuestas.
		this.paso('consultar.niveles', { menor, mayor }, { encontrado: [menor, mayor] }, this.datos.length > 3 ? { respuesta: 1 } : {});
	}

	// ---- Insertar -------------------------------------------------------------

	colocar(nuevo, i) {
		const propio = esDeMinimos(i) ? MIN : MAX;
		const contrario = propio === MIN ? MAX : MIN;
		this.paso('insertar.final', { valor: nuevo, posicion: i, tipo: propio.tipo }, { nuevo: [nuevo] });

		// La primera comparación es con el padre y decide por qué niveles se sube.
		const p = padreDe(i);
		const padre = this.datos[p];
		const datos = { valor: nuevo, padre, tipo: propio.tipo, contrario: contrario.tipo, orden: contrario.orden };
		this.contar('comparaciones');
		const cambia = contrario.gana(nuevo.v, padre.v);
		this.paso(cambia ? 'padre.cambia' : 'padre.sigue', datos, { comparando: [nuevo, padre] }, { respuesta: (cambia ? contrario : propio) === MIN ? 0 : 1 });
		if (cambia) {
			this.intercambiar(i, p);
			this.paso('padre.cambio', datos, { activo: [nuevo] });
		}
		this.subir(cambia ? p : i, cambia ? contrario : propio);
	}

	/** Sube de abuelo en abuelo, siempre por niveles del mismo tipo. */
	subir(i, { gana, orden, tipo }) {
		const inverso = orden === 'menor' ? 'mayor' : 'menor';
		const valor = this.datos[i];
		while (i > 2) {
			const g = padreDe(padreDe(i));
			const abuelo = this.datos[g];
			this.salto = [i, g];
			this.contar('comparaciones');
			const sube = gana(valor.v, abuelo.v);
			this.paso(sube ? 'abuelo.gana' : 'abuelo.para', { valor, abuelo, orden, inverso, tipo }, { comparando: [valor, abuelo] }, { respuesta: sube ? 0 : 1 });
			this.salto = null;
			if (!sube) {
				return;
			}
			this.intercambiar(i, g);
			this.paso('abuelo.cambio', { valor, abuelo }, { activo: [valor] });
			i = g;
		}
		this.paso('abuelo.noHay', { valor, tipo }, { activo: [valor] });
	}

	// ---- Sacar ----------------------------------------------------------------

	extraerMin() {
		if (this.seAcaba()) {
			return;
		}
		this.paso('sacar.menor', { valor: this.datos[0] }, { borrar: [this.datos[0]] });
		this.taparHueco(0);
		this.bajar(0);
		this.terminar();
	}

	extraerMax() {
		if (this.seAcaba()) {
			return;
		}
		const [raiz, a, b] = this.datos;
		const i = this.datos.indexOf(this.mayor);
		if (b) {
			this.contar('comparaciones');
			this.paso('sacar.mayor', { raiz, a, b, valor: this.datos[i] }, { borrar: [this.datos[i]] }, a.v === b.v ? {} : { respuesta: i });
		}
		else {
			this.paso('sacar.mayorUnHijo', { valor: a }, { borrar: [a] });
		}
		if (this.taparHueco(i)) {
			this.bajar(i);
		}
		this.terminar();
	}

	/**
	 * Nietos e hijos de una posición: hasta seis. Los nietos van delante para que ganen los
	 * empates: así, si gana un hijo, es que no tiene a nadie debajo.
	 */
	cercanos(i) {
		const hijos = k => [2 * k + 1, 2 * k + 2].filter(j => j < this.datos.length);
		return [...hijos(i).flatMap(hijos), ...hijos(i)];
	}

	/** Baja un dato mientras haya debajo, entre hijos y nietos, uno que le gane. */
	bajar(i) {
		const { gana, orden, tipo } = esDeMinimos(i) ? MIN : MAX;
		for (;;) {
			const dato = this.datos[i];
			const cerca = this.cercanos(i);
			if (cerca.length === 0) {
				this.paso('bajar.hoja', { dato }, { activo: [dato] });
				return;
			}
			const m = this.elegir(cerca, gana);
			this.contar('comparaciones');
			const esNieto = padreDe(m) !== i;
			const cambia = gana(this.datos[m].v, dato.v);
			this.contarCandidatos(i, cerca, m, { cambia, esNieto, orden, gana });
			if (!cambia) {
				return;
			}
			const mejor = this.datos[m];
			this.intercambiar(i, m);
			this.paso(esNieto ? 'bajar.cambioNieto' : 'bajar.cambioHijo', { dato, mejor }, { activo: [dato] });
			if (!esNieto) {
				return;
			}
			this.revisarPadre(m, { gana, orden, tipo });
			i = m;
		}
	}

	contarCandidatos(i, cerca, m, { cambia, esNieto, orden, gana }) {
		const [dato, mejor] = [this.datos[i], this.datos[m]];
		const hijos = cerca.filter(j => padreDe(j) === i);
		const nietos = cerca.filter(j => padreDe(j) !== i);
		const mejorDe = lista => this.datos[lista.reduce((a, b) => (gana(this.datos[b].v, this.datos[a].v) ? b : a))];
		const datos = { dato, mejor, orden, quienes: nietos.length ? 'hijos y nietos' : 'hijos', hijo: mejorDe(hijos), ...(nietos.length ? { nieto: mejorDe(nietos) } : {}) };
		const opciones = ['Su hijo {hijo}', ...(nietos.length ? ['Su nieto {nieto}'] : []), 'Nadie: {dato} se queda donde está'];
		const correcta = cambia ? (esNieto ? 1 : 0) : opciones.length - 1;
		const clave = cambia ? (esNieto ? 'bajar.nieto' : 'bajar.hijo') : 'bajar.para';
		const empate = cambia && nietos.length > 0 && datos.hijo.v === datos.nieto.v;
		this.salto = esNieto ? [m, i] : null;
		this.paso(cerca.length === 1 ? `${clave}.solo` : clave, datos,
			{ activo: [dato], comparando: [mejor], frontera: cerca.filter(j => j !== m).map(j => this.datos[j]) }, empate ? {} : { respuesta: { correcta, opciones } });
		this.salto = null;
	}

	/** Al bajar a un nieto se pasa por encima de su padre, que es del otro tipo. */
	revisarPadre(i, { gana, orden, tipo }) {
		const p = padreDe(i);
		const [dato, padre] = [this.datos[i], this.datos[p]];
		const datos = { dato, padre, tipo, contrario: tipo === 'mínimos' ? 'máximos' : 'mínimos', orden: orden === 'menor' ? 'mayor' : 'menor' };
		this.contar('comparaciones');
		const mal = gana(padre.v, dato.v);
		this.paso(mal ? 'extra.mal' : 'extra.bien', datos, { comparando: [dato, padre] }, { respuesta: mal ? 0 : 1 });
		if (mal) {
			this.intercambiar(i, p);
			this.paso('extra.cambio', datos, { activo: [padre] });
		}
	}

	// ---- Construir ------------------------------------------------------------

	/** Del último padre a la raíz, se baja cada uno a su sitio. */
	construir({ valores }) {
		this.datos = valores.map(v => this.dato(v));
		this.contar('movimientos', valores.length);
		if (valores.length === 1) {
			this.terminar();
			return;
		}
		this.paso('construir.copia', { cuantos: valores.length }, { nuevo: this.datos });
		const ultimoPadre = padreDe(valores.length - 1);
		this.paso('construir.hojas', { dato: this.datos[ultimoPadre] }, { descartado: this.datos.slice(ultimoPadre + 1), activo: [this.datos[ultimoPadre]] });
		for (let i = ultimoPadre; i >= 0; i--) {
			this.paso('construir.padre', { dato: this.datos[i], posicion: i, tipo: (esDeMinimos(i) ? MIN : MAX).tipo }, { activo: [this.datos[i]] });
			this.bajar(i);
		}
		this.terminar();
	}

	enPalabras() {
		return `por niveles: ${this.datos.map(d => d.v).join(', ')}`;
	}
}

// ---- Intervalos ---------------------------------------------------------------

const LADOS = [{ ...MIN, lado: 'izquierdo', hacia: 'izquierda' }, { ...MAX, lado: 'derecho', hacia: 'derecha' }];

/**
 * Montículo de intervalos: el nodo k guarda su menor en la posición 2k y su mayor
 * en la 2k + 1. Si la cantidad es impar, el último nodo tiene un solo valor.
 */
export class MonticuloIntervalos extends DobleExtremo {
	get menor() {
		return this.datos[0];
	}

	get mayor() {
		return this.datos[1] ?? this.datos[0];
	}

	get nodos() {
		return Math.ceil(this.datos.length / 2);
	}

	/** Posición de un extremo del nodo k. Con un solo valor, sirve de los dos. */
	extremo(k, lado) {
		return 2 * k + lado < this.datos.length ? 2 * k + lado : 2 * k;
	}

	estaCompleto(k) {
		return 2 * k + 1 < this.datos.length;
	}

	mirarExtremos() {
		this.contar('accesos', 2);
		this.paso('consultar.raiz', { menor: this.menor, mayor: this.mayor }, { encontrado: [this.menor, this.mayor] });
	}

	// ---- Insertar -------------------------------------------------------------

	colocar(nuevo, i) {
		const k = i >> 1;
		if (i % 2 === 0) {
			this.paso('nodo.nuevo', { valor: nuevo }, { nuevo: [nuevo] });
		}
		else {
			this.paso('nodo.completa', { valor: nuevo, otro: this.datos[i - 1] }, { nuevo: [nuevo] });
			this.ordenarNodo(k);
		}
		if (k > 0) {
			this.compararConPadre(nuevo, k);
		}
	}

	/** El menor de los dos, a la izquierda. */
	ordenarNodo(k) {
		const [a, b] = [this.datos[2 * k], this.datos[2 * k + 1]];
		this.contar('comparaciones');
		const mal = b.v < a.v;
		this.paso(mal ? 'nodo.alReves' : 'nodo.enOrden', { a, b }, { comparando: [a, b] });
		if (mal) {
			this.intercambiar(2 * k, 2 * k + 1);
			this.paso('nodo.ordena', { a: b, b: a }, { activo: [b, a] });
		}
	}

	/** ¿Cabe entre los extremos del padre? Si no, el lado por el que se sale dice por dónde sube. */
	compararConPadre(valor, k) {
		const [a, b] = [this.datos[2 * padreDe(k)], this.datos[2 * padreDe(k) + 1]];
		const posibles = LADOS.map((_, lado) => lado).filter(lado => this.datos[this.extremo(k, lado)] === valor);
		const lado = posibles.find(l => {
			this.contar('comparaciones');
			return LADOS[l].gana(valor.v, [a, b][l].v);
		}) ?? null;
		const clave = lado === null ? 'intervalo.dentro' : lado === 0 ? 'intervalo.izquierda' : 'intervalo.derecha';
		this.paso(clave, { valor, a, b }, { activo: [valor], comparando: [a, b] }, { respuesta: lado === null ? 0 : lado + 1 });
		if (lado !== null) {
			this.subir(k, lado);
		}
	}

	/** Sube por un solo lado. Se entra sabiendo que el primer cambio hace falta. */
	subir(k, lado) {
		const { gana, orden, lado: cual, tipo } = LADOS[lado];
		const valor = this.datos[this.extremo(k, lado)];
		for (;;) {
			const p = padreDe(k);
			const otro = this.datos[2 * p + lado];
			this.intercambiar(this.extremo(k, lado), 2 * p + lado);
			this.paso('lado.cambio', { valor, otro, lado: cual }, { activo: [valor] });
			k = p;
			if (k === 0) {
				this.paso('lado.raiz', { valor, orden }, { activo: [valor] });
				return;
			}
			const siguiente = this.datos[2 * padreDe(k) + lado];
			this.contar('comparaciones');
			const sube = gana(valor.v, siguiente.v);
			this.paso(sube ? 'lado.gana' : 'lado.para', { valor, otro: siguiente, orden, lado: cual, tipo }, { comparando: [valor, siguiente] }, { respuesta: sube ? 0 : 1 });
			if (!sube) {
				return;
			}
		}
	}

	// ---- Sacar ----------------------------------------------------------------

	extraerMin() {
		this.extraer(0);
	}

	extraerMax() {
		this.extraer(1);
	}

	extraer(lado) {
		if (this.seAcaba()) {
			return;
		}
		const { orden, lado: cual } = LADOS[lado];
		const sale = this.datos[lado];
		this.paso('nodo.sale', { valor: sale, orden, lado: cual }, { borrar: [sale] });
		if (this.taparHueco(lado)) {
			this.bajar(lado);
		}
		this.terminar();
	}

	/** Baja por un lado; dentro de cada nodo puede cambiar de papel con el otro extremo. */
	bajar(lado) {
		const { gana, orden, lado: cual } = LADOS[lado];
		for (let k = 0; ;) {
			const dato = this.datos[this.extremo(k, lado)];
			const hijos = [2 * k + 1, 2 * k + 2].filter(h => h < this.nodos);
			if (hijos.length === 0) {
				this.paso('lado.hoja', { dato }, { activo: [dato] });
				return;
			}
			const extremos = hijos.map(h => this.extremo(h, lado));
			const m = this.elegir(extremos, gana);
			const mejor = this.datos[m];
			this.contar('comparaciones');
			const cambia = gana(mejor.v, dato.v);
			this.contarExtremos(dato, extremos, m, { cambia, orden, cual });
			if (!cambia) {
				return;
			}
			this.intercambiar(this.extremo(k, lado), m);
			k = m >> 1;
			this.paso(this.estaCompleto(k) ? 'lado.baja' : 'lado.baja.solo', { dato, mejor, lado: cual }, { activo: [dato] });
			this.revisarNodo(k, lado);
		}
	}

	contarExtremos(dato, extremos, m, { cambia, orden, cual }) {
		const [a, b] = extremos.map(j => this.datos[j]);
		const datos = { dato, mejor: this.datos[m], orden, lado: cual, a, ...(b ? { b } : {}) };
		const opciones = ['Se cambia con {a}', ...(b ? ['Se cambia con {b}'] : []), 'Se queda donde está'];
		const correcta = cambia ? extremos.indexOf(m) : opciones.length - 1;
		const empate = cambia && a.v === b?.v;
		const clave = cambia ? 'lado.pierde' : 'lado.aguanta';
		this.paso(b ? clave : `${clave}.solo`, datos, { activo: [dato], comparando: b ? [a, b] : [a] }, empate ? {} : { respuesta: { correcta, opciones } });
	}

	/** Al caer en un nodo, puede que el dato ya no sea el extremo de ese lado. */
	revisarNodo(k, lado) {
		if (!this.estaCompleto(k)) {
			return;
		}
		const { orden, lado: cual, hacia } = LADOS[lado];
		const [dato, otro] = [this.datos[2 * k + lado], this.datos[2 * k + 1 - lado]];
		const datos = { dato, otro, lado: cual, hacia, contrario: LADOS[1 - lado].hacia, orden: LADOS[1 - lado].orden, suyo: orden };
		this.contar('comparaciones');
		const mal = LADOS[lado].gana(otro.v, dato.v);
		this.paso(mal ? 'dentro.mal' : 'dentro.bien', datos, { comparando: [dato, otro] }, { respuesta: mal ? 0 : 1 });
		if (mal) {
			this.intercambiar(2 * k, 2 * k + 1);
			this.paso('dentro.cambio', datos, { activo: [otro] });
		}
	}

	enPalabras() {
		const nodo = k => (this.estaCompleto(k) ? `de ${this.datos[2 * k].v} a ${this.datos[2 * k + 1].v}` : `solo ${this.datos[2 * k].v}`);
		return `nodo a nodo: ${Array.from({ length: this.nodos }, (_, k) => nodo(k)).join('; ')}`;
	}
}

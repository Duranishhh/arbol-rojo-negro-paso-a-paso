import { Modelo } from '../../../nucleo/modelo.js';

/**
 * Conjunto de números del 0 al universo − 1, guardado en dos arreglos.
 *
 * Solo valen las primeras «cuantos» posiciones del denso. Lo demás, en los dos
 * arreglos, es basura: nunca se limpia, porque cada respuesta se comprueba.
 */
export class ConjuntoDisperso extends Modelo {
	crear({ universo = 10, memoria = 'ceros' } = {}) {
		this.universo = universo;
		this.memoria = memoria;
		this.denso = Array.from({ length: universo }, () => this.dato(this.restoDeMemoria()));
		this.disperso = Array.from({ length: universo }, () => this.restoDeMemoria());
		this.cuantos = 0;
		// El número por el que se pregunta, para dibujar adónde señala su casilla aunque mienta.
		this.preguntado = null;
		// Cierto mientras el que entra ya está en el denso y todavía no se cuenta.
		this.porContar = false;
	}

	/** Lo que había en la memoria antes de usarla. */
	restoDeMemoria() {
		if (this.memoria === 'ceros') {
			return 0;
		}
		return this.azar(3) === 0 ? 10 + this.azar(90) : this.azar(this.universo);
	}

	get valores() {
		return this.dentro.map(d => d.v);
	}

	get dentro() {
		return this.denso.slice(0, this.cuantos);
	}

	// ---- La doble comprobación --------------------------------------------------

	/** Qué pasa al seguir la casilla de un número: vacio, fuera, otro o esta. */
	mirarCasilla(valor) {
		const p = this.disperso[valor];
		if (this.cuantos === 0) {
			return 'vacio';
		}
		if (p >= this.cuantos) {
			return 'fuera';
		}
		return this.denso[p].v === valor ? 'esta' : 'otro';
	}

	consultar({ valor }) {
		const p = this.disperso[valor];
		const resultado = this.mirarCasilla(valor);
		const datos = { valor, p, n: this.cuantos };
		this.preguntado = valor;
		this.contar('accesos');
		this.paso('consultar.lee', datos, { activo: [enDisperso(valor)] });
		if (resultado === 'vacio' || resultado === 'fuera') {
			this.paso(`consultar.${resultado}`, datos, { descartado: [enlaceDe(valor)], activo: [enDisperso(valor)] }, { respuesta: 0 });
			this.preguntado = null;
			return;
		}
		this.paso('consultar.vale', datos, { activo: [enDisperso(valor), enlaceDe(valor)] }, { respuesta: 1 });
		this.contar('accesos');
		if (resultado === 'esta') {
			this.paso('consultar.esta', { ...datos, valor: this.denso[p] }, { encontrado: [this.denso[p], enlaceDe(valor)] });
		}
		else {
			this.paso('consultar.otro', { ...datos, otro: this.denso[p] }, { comparando: [this.denso[p]], activo: [enDisperso(valor)] });
		}
		this.preguntado = null;
	}

	/** Las dos comprobaciones contadas en un solo paso, cuando son el principio de otra operación. */
	comprobar(valor) {
		const p = this.disperso[valor];
		const resultado = this.mirarCasilla(valor);
		this.preguntado = valor;
		this.contar('accesos', resultado === 'esta' || resultado === 'otro' ? 2 : 1);
		if (resultado !== 'esta') {
			const senalado = resultado === 'otro' ? [this.denso[p]] : [];
			this.paso(`comprobar.${resultado}`, { valor, p, n: this.cuantos, otro: this.denso[p] }, { activo: [enDisperso(valor)], comparando: senalado });
		}
		return resultado === 'esta';
	}

	// ---- Añadir y quitar ----------------------------------------------------------

	anadir({ valor }) {
		if (this.comprobar(valor)) {
			const p = this.disperso[valor];
			this.paso('anadir.repetido', { valor: this.denso[p], p }, { encontrado: [this.denso[p], enlaceDe(valor)] });
			this.preguntado = null;
			return;
		}
		const p = this.cuantos;
		this.denso[p] = this.dato(valor);
		this.porContar = true;
		this.contar('accesos');
		this.paso('anadir.denso', { valor, p }, { nuevo: [enDenso(p)] }, this.preguntarSitio(valor));
		this.disperso[valor] = p;
		this.contar('accesos');
		this.paso('anadir.disperso', { valor, p }, { nuevo: [enDisperso(valor), enlaceDe(valor)] });
		this.preguntado = null;
		this.porContar = false;
		this.cuantos++;
		this.paso('anadir.cuenta', { valor: this.denso[p], p, n: this.cuantos }, { activo: [CUENTA], nuevo: [this.denso[p]] });
	}

	/** Dónde entra un número: en la primera libre, y no en la que lleva su nombre ni en otra. */
	preguntarSitio(valor) {
		const p = this.cuantos;
		const vecina = p + 1 < this.universo ? p + 1 : p - 1;
		const sitios = [...new Set([p, valor, vecina])].sort((a, b) => a - b);
		return { respuesta: { correcta: sitios.indexOf(p), opciones: sitios.map(i => `En la ${i}`) } };
	}

	quitar({ valor }) {
		if (!this.comprobar(valor)) {
			this.preguntado = null;
			this.paso('quitar.nada', { valor });
			return;
		}
		const p = this.disperso[valor];
		const fin = this.cuantos - 1;
		this.paso('quitar.esta', { valor: this.denso[p], p }, { borrar: [this.denso[p]], activo: [enDisperso(valor)] });
		if (p === fin) {
			this.preguntado = null;
			this.cuantos--;
			this.paso('quitar.ultimo', { valor, p, n: this.cuantos }, { activo: [CUENTA] }, { respuesta: 1 });
			return;
		}
		this.taparCon(this.denso[fin], p, fin, valor);
		this.preguntado = null;
		this.cuantos--;
		this.paso('quitar.cuenta', { valor, p, fin, ultimo: this.denso[p], n: this.cuantos }, { activo: [CUENTA] });
	}

	/** El último ocupa la posición del que sale. Primero el denso y después su casilla del disperso. */
	taparCon(ultimo, p, fin, valor) {
		const datos = { valor, p, fin };
		// Si detrás solo va uno, traer el último y correrlos a todos es lo mismo: no hay nada que preguntar.
		const pregunta = fin - p >= 2 ? { respuesta: 1 } : {};
		this.denso[p] = this.copia(ultimo);
		this.contar('accesos', 2);
		this.paso('quitar.tapa', { ...datos, ultimo: this.denso[p] }, { activo: [this.denso[p]] }, pregunta);
		this.disperso[ultimo.v] = p;
		this.contar('accesos');
		this.paso('quitar.avisa', { ...datos, ultimo: this.denso[p] }, { activo: [enDisperso(ultimo.v), enlaceDe(ultimo.v)] });
	}

	vaciar() {
		const n = this.cuantos;
		if (n === 0) {
			this.paso('vaciar.nada');
			return;
		}
		this.cuantos = 0;
		this.paso('vaciar', { n }, { activo: [CUENTA] }, this.preguntarBorradas(n));
	}

	/** Cuántas casillas se borran al vaciar. Si están todos, «todas» y «dos por cada uno» son lo mismo. */
	preguntarBorradas(n) {
		const opciones = [`Todas: ${2 * this.universo}`, `Dos por cada uno: ${2 * n}`, 'Ninguna'];
		if (n === this.universo) {
			opciones.shift();
		}
		return { respuesta: { correcta: opciones.length - 1, opciones } };
	}

	// ---- Aprovechar que no hay huecos -----------------------------------------------

	elegir() {
		if (this.cuantos === 0) {
			this.paso('vacio');
			return;
		}
		const p = this.azar(this.cuantos);
		this.paso('elegir.sortea', { p, n: this.cuantos }, { activo: [enDenso(p)] });
		this.contar('accesos');
		this.paso('elegir.sale', { p, valor: this.denso[p] }, { encontrado: [this.denso[p]] });
	}

	recorrer() {
		if (this.cuantos === 0) {
			this.paso('vacio');
			return;
		}
		this.contar('accesos', this.cuantos);
		this.paso('recorrer.lee', { valores: this.dentro }, { activo: this.dentro });
		this.paso('recorrer.fin', { n: this.cuantos, universo: this.universo }, { visitado: this.dentro });
	}

	describir() {
		return this.cuantos === 0 ? 'Conjunto vacío.' : `Dentro: ${this.cuantos}. En el denso, por orden: ${this.valores.join(', ')}.`;
	}
}

// ---- Nombres de las piezas del dibujo -------------------------------------------------

export const CUENTA = 'puntero:cuantos';
export const enDenso = p => `d[${p}]`;
export const enDisperso = valor => `s[${valor}]`;
export const enlaceDe = valor => `s${valor}.pos`;

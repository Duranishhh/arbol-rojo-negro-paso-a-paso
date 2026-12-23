import { Modelo } from '../../../nucleo/modelo.js';

export const NOMBRES = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];

const padreDe = i => (i - 1) >> 1;

/** Montículo de nombres más una tabla que dice qué prioridad tiene y dónde está cada uno. */
export class MonticuloIndexado extends Modelo {
	crear() {
		// El identificador es el propio nombre, para poder elegirlo tocando el dibujo.
		this.elementos = NOMBRES.map(v => ({ id: v, v }));
		this.prioridad = NOMBRES.map(() => null);
		this.posicion = NOMBRES.map(() => null);
		this.monticulo = [];
		// El elemento cuya posición se está siguiendo de la tabla al montículo.
		this.consultado = null;
	}

	insertar({ nombre, valor }) {
		const e = this.elemento(nombre);
		this.contar('accesos');
		if (this.contiene(e)) {
			this.seguir(e, 'insertar.repetido', { encontrado: [e] });
			return;
		}
		const i = this.monticulo.length;
		this.monticulo.push(e);
		this.prioridad[this.fila(e)] = valor;
		this.paso('insertar.final', { nombre: e, prioridad: valor, posicion: i }, { nuevo: [e] });
		this.anotar(i);
		this.paso('insertar.anota', { nombre: e, posicion: i }, { activo: [e, this.celdaPosicion(e)] });
		this.subir(i);
		this.paso('insertar.fin', { nombre: e, posicion: this.posicionDe(e), primero: this.monticulo[0] }, { encontrado: [e] });
	}

	consultar() {
		if (this.monticulo.length === 0) {
			this.paso('vacio');
			return;
		}
		const raiz = this.monticulo[0];
		this.contar('accesos');
		this.paso('consultar', { raiz, prioridad: this.prioridadDe(raiz) }, { encontrado: [raiz] });
	}

	buscar({ nombre }) {
		this.localizar(this.elemento(nombre));
	}

	sacar() {
		if (this.monticulo.length === 0) {
			this.paso('vacio');
			return;
		}
		const raiz = this.monticulo[0];
		this.paso('sacar.raiz', { raiz, prioridad: this.prioridadDe(raiz) }, { borrar: [raiz] });
		this.retirar(0);
	}

	quitar({ nombre }) {
		const e = this.elemento(nombre);
		if (this.localizar(e)) {
			this.retirar(this.posicionDe(e));
		}
	}

	cambiar({ nombre, valor }) {
		const e = this.elemento(nombre);
		if (!this.localizar(e)) {
			return;
		}
		const i = this.posicionDe(e);
		const antes = this.prioridadDe(e);
		if (valor === antes) {
			this.paso('cambiar.igual', { nombre: e, prioridad: valor }, { encontrado: [e] });
			return;
		}
		this.prioridad[this.fila(e)] = valor;
		const mejora = valor < antes;
		const hayDuda = mejora ? i > 0 : this.tieneHijos(i);
		this.paso(mejora ? 'cambiar.menor' : 'cambiar.mayor', { nombre: e, antes, ahora: valor },
			{ activo: [e, this.celdaPrioridad(e)] }, hayDuda ? { respuesta: mejora ? 0 : 1 } : {});
		if (mejora) {
			this.subir(i);
		}
		else {
			this.bajar(i);
		}
		this.paso('cambiar.fin', { nombre: e, prioridad: valor, posicion: this.posicionDe(e) }, { encontrado: [e] });
	}

	vaciar() {
		if (this.monticulo.length === 0) {
			this.paso('vacio');
			return;
		}
		this.monticulo = [];
		this.prioridad.fill(null);
		this.posicion.fill(null);
		this.paso('vaciar');
	}

	// ---- Piezas de las operaciones --------------------------------------------

	/** Mira en la tabla dónde está. Devuelve si está dentro. */
	localizar(e) {
		this.contar('accesos');
		if (!this.contiene(e)) {
			this.paso('falta', { nombre: e }, { activo: [e, this.celdaPosicion(e)] });
			return false;
		}
		this.seguir(e, 'localiza', { activo: [e, this.celdaPosicion(e)] });
		return true;
	}

	seguir(e, clave, marcas) {
		this.consultado = e;
		this.paso(clave, { nombre: e, posicion: this.posicionDe(e) }, marcas);
		this.consultado = null;
	}

	/** Quita al que ocupa la posición i y tapa el hueco con el último. */
	retirar(i) {
		const fuera = this.monticulo[i];
		this.prioridad[this.fila(fuera)] = null;
		this.posicion[this.fila(fuera)] = null;
		this.contar('anotaciones');
		if (i === this.monticulo.length - 1) {
			this.monticulo.pop();
			this.paso('retirar.ultimo', { nombre: fuera }, { borrar: [fuera] });
		}
		else {
			this.monticulo[i] = null;
			this.paso('retirar.hueco', { nombre: fuera, posicion: i }, { borrar: [fuera] });
			this.tapar(i);
			this.recolocar(i);
		}
		if (this.monticulo.length === 0) {
			this.paso('retirar.vacio', { nombre: fuera });
			return;
		}
		this.paso('retirar.fin', { nombre: fuera, primero: this.monticulo[0] }, { encontrado: [this.monticulo[0]] });
	}

	tapar(i) {
		const hayDuda = this.tieneHijos(i) && !this.ultimoEsMejorHijo(i);
		const ultimo = this.monticulo.pop();
		this.monticulo[i] = ultimo;
		this.contar('movimientos');
		this.anotar(i);
		this.paso('retirar.tapa', { ultimo, posicion: i }, { activo: [ultimo, this.celdaPosicion(ultimo)] }, hayDuda ? { respuesta: 1 } : {});
	}

	/** Cierto si el último es también el hijo con el número más bajo: preguntar quién tapa no tendría una sola respuesta. */
	ultimoEsMejorHijo(i) {
		const ultimo = this.monticulo.at(-1);
		const hijos = this.monticulo.slice(2 * i + 1, 2 * i + 3);
		return hijos.includes(ultimo) && hijos.every(h => !this.vaAntes(h, ultimo));
	}

	/** El sustituto viene de otra rama: puede ganar a su padre o perder con sus hijos. */
	recolocar(i) {
		if (i === 0) {
			this.bajar(i);
			return;
		}
		const dato = this.monticulo[i];
		const padre = this.monticulo[padreDe(i)];
		if (this.vaAntes(dato, padre)) {
			this.subir(i);
			return;
		}
		this.contar('comparaciones');
		this.paso('recolocar.noSube', this.pareja(dato, padre), { comparando: [dato, padre] }, { respuesta: 1 });
		this.bajar(i);
	}

	subir(i) {
		while (i > 0) {
			const p = padreDe(i);
			const hijo = this.monticulo[i];
			const padre = this.monticulo[p];
			const sube = this.vaAntes(hijo, padre);
			this.contar('comparaciones');
			this.paso(sube ? 'subir.gana' : 'subir.para', this.pareja(hijo, padre), { comparando: [hijo, padre] }, { respuesta: sube ? 0 : 1 });
			if (!sube) {
				return;
			}
			this.intercambiar(i, p);
			this.pasoCambio(hijo, padre);
			i = p;
		}
		this.paso('subir.raiz', { nombre: this.monticulo[0] }, { activo: [this.monticulo[0]] });
	}

	bajar(i) {
		while (this.tieneHijos(i)) {
			const dato = this.monticulo[i];
			const mejor = this.compararConHijos(i);
			if (mejor === null) {
				return;
			}
			const hijo = this.monticulo[mejor];
			this.intercambiar(i, mejor);
			this.pasoCambio(dato, hijo);
			i = mejor;
		}
		this.paso('bajar.hoja', { nombre: this.monticulo[i] }, { activo: [this.monticulo[i]] });
	}

	/** Cuenta la comparación con los hijos. Devuelve la posición del que debe subir, o null. */
	compararConHijos(i) {
		const dato = this.monticulo[i];
		const [izq, der] = [this.monticulo[2 * i + 1], this.monticulo[2 * i + 2]];
		if (!der) {
			const cambia = this.vaAntes(izq, dato);
			this.contar('comparaciones');
			this.paso(cambia ? 'bajar.uno.cambia' : 'bajar.uno.queda', this.pareja(izq, dato), { comparando: [dato, izq] }, { respuesta: cambia ? 0 : 1 });
			return cambia ? 2 * i + 1 : null;
		}
		const porDerecha = this.vaAntes(der, izq);
		const mejor = porDerecha ? der : izq;
		const cambia = this.vaAntes(mejor, dato);
		this.contar('comparaciones', 2);
		const datos = {
			dato, izq, der, mejor, prioridad: this.prioridadDe(dato), pizq: this.prioridadDe(izq), pder: this.prioridadDe(der), pmejor: this.prioridadDe(mejor)
		};
		// Con dos hijos empatados que ganan, elegir uno u otro valdría igual.
		const ambiguo = cambia && datos.pizq === datos.pder;
		this.paso(cambia ? 'bajar.dos.cambia' : 'bajar.dos.queda', datos, { activo: [dato], comparando: [izq, der] },
			ambiguo ? {} : { respuesta: !cambia ? 2 : porDerecha ? 1 : 0 });
		return cambia ? this.posicionDe(mejor) : null;
	}

	/** Mover a dos en el montículo obliga a corregir sus dos posiciones en la tabla. */
	intercambiar(i, j) {
		[this.monticulo[i], this.monticulo[j]] = [this.monticulo[j], this.monticulo[i]];
		this.contar('intercambios');
		this.anotar(i);
		this.anotar(j);
	}

	pasoCambio(uno, otro) {
		this.paso('cambio', { uno, otro, puno: this.posicionDe(uno), potro: this.posicionDe(otro) },
			{ activo: [uno, this.celdaPosicion(uno), this.celdaPosicion(otro)] });
	}

	anotar(i) {
		this.posicion[this.fila(this.monticulo[i])] = i;
		this.contar('anotaciones');
	}

	pareja(hijo, padre) {
		return { hijo, padre, phijo: this.prioridadDe(hijo), ppadre: this.prioridadDe(padre) };
	}

	// ---- Consultas ------------------------------------------------------------

	fila(e) { return NOMBRES.indexOf(e.v); }
	elemento(nombre) { return this.elementos[NOMBRES.indexOf(nombre)]; }
	prioridadDe(e) { return this.prioridad[this.fila(e)]; }
	posicionDe(e) { return this.posicion[this.fila(e)]; }
	contiene(e) { return this.posicionDe(e) !== null; }
	vaAntes(a, b) { return this.prioridadDe(a) < this.prioridadDe(b); }
	tieneHijos(i) { return 2 * i + 1 < this.monticulo.length; }
	celdaPrioridad(e) { return `t[0,${this.fila(e)}]`; }
	celdaPosicion(e) { return `t[1,${this.fila(e)}]`; }

	describir() {
		if (this.monticulo.length === 0) {
			return 'Montículo indexado vacío.';
		}
		const partes = this.monticulo.map((e, i) => (e ? `${e.v} con prioridad ${this.prioridadDe(e)}` : `hueco en la posición ${i}`));
		return `Montículo indexado de ${this.monticulo.length}, por niveles: ${partes.join(', ')}.`;
	}
}

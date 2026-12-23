import { ArbolDePalabras, entreComillas, leer } from '../../_comun/palabras.js';

// Los cuatro finales posibles al seguir una palabra. Son también el orden de las
// opciones cuando se pregunta qué va a pasar.
const [ENTERA, SEPARA, CORTA, FALTA] = [0, 1, 2, 3];

/**
 * Trie comprimido, o árbol radix: cada rama lleva todas las letras que se leen
 * seguidas sin que ninguna palabra termine ni se separe de las demás.
 */
export class TrieComprimido extends ArbolDePalabras {
	crear() {
		super.crear();
		this.desplegado = false;
	}

	// ---- Seguir una palabra -------------------------------------------------------

	/**
	 * Avanza mientras las ramas coincidan enteras. Devuelve en qué acaba:
	 * ENTERA (no quedan letras y hay un nodo), SEPARA o CORTA (a mitad de una rama,
	 * con la rama y cuántas letras coinciden) o FALTA (no hay rama para esa letra).
	 */
	seguir(preguntar = true) {
		while (this.leidas < this.palabra.length) {
			const rama = this.rama(this.actual, this.palabra[this.leidas]);
			if (!rama) {
				this.contar('letras');
				return { final: FALTA };
			}
			const iguales = this.coinciden(rama.letras);
			const separa = this.leidas + iguales < this.palabra.length && iguales < rama.letras.length;
			this.contar('letras', iguales + (separa ? 1 : 0));
			if (iguales < rama.letras.length) {
				return { final: separa ? SEPARA : CORTA, rama, iguales };
			}
			this.pasar(rama, preguntar);
		}
		return { final: ENTERA };
	}

	/** Cuántas letras seguidas de la rama son las que tocan en la palabra. */
	coinciden(letras) {
		const distinta = letras.findIndex((letra, i) => letra.v !== this.palabra[this.leidas + i]?.v);
		return distinta < 0 ? letras.length : distinta;
	}

	/** Si no hay ramas, o solo una de una letra, lo que va a pasar se ve sin pensar. */
	hayDuda() {
		const { hijos } = this.actual;
		return hijos.length > 1 || (hijos.length === 1 && hijos[0].letras.length > 1);
	}

	/** Recorre una rama entera. */
	pasar(rama, preguntar) {
		const extra = preguntar && this.hayDuda() ? { respuesta: ENTERA } : {};
		const datos = { ...this.situacion(), trozo: trozoDe(rama) };
		this.camino = [...this.camino, rama];
		this.leidas += rama.letras.length;
		this.paso('seguir', { ...datos, siguiente: this.nombrar() }, { activo: [rama] }, extra);
	}

	/** Dónde estamos y qué queda por leer. */
	situacion() {
		return { nodo: this.nombrar(), resto: entreComillas(leer(this.palabra.slice(this.leidas))), palabra: this.escrita };
	}

	/** Cuenta cómo se compara la palabra con una rama que no coincide entera. */
	comparar(clave, { final, rama, iguales }, preguntar = true) {
		const extra = preguntar ? { respuesta: final } : {};
		const quedan = this.palabra.slice(this.leidas);
		const comunes = [...rama.letras.slice(0, iguales), ...quedan.slice(0, iguales)];
		const datos = { ...this.situacion(), trozo: trozoDe(rama), iguales: entreComillas(leer(rama.letras.slice(0, iguales))) };
		if (final === SEPARA) {
			const [letra, otra] = [quedan[iguales], rama.letras[iguales]];
			Object.assign(datos, { letra: entreComillas(letra.v, letra.id), otra: entreComillas(otra.v, otra.id) });
			this.paso(clave, datos, { visitado: comunes, comparando: [letra, otra] }, extra);
			return;
		}
		this.paso(clave, datos, { visitado: comunes }, extra);
	}

	/** Cuenta que ninguna rama empieza por la letra que toca. */
	contarFalta(clave, preguntar = true) {
		const extra = preguntar && this.hayDuda() ? { respuesta: FALTA } : {};
		const letra = this.palabra[this.leidas];
		this.paso(clave, { ...this.situacion(), letra: entreComillas(letra.v, letra.id) }, { activo: [this.actual], comparando: [letra] }, extra);
	}

	// ---- Insertar -------------------------------------------------------------------

	insertar({ palabra }) {
		if (this.noCabe(palabra)) {
			return;
		}
		this.empezar(palabra);
		this.paso('insertar.inicio', { palabra: this.escrita }, { activo: [this.raiz] });
		const parada = this.seguir();
		if (parada.final === ENTERA) {
			this.marcarExistente();
		}
		else if (parada.final === FALTA) {
			this.colgarResto('insertar.cuelga', this.hayDuda() ? { respuesta: FALTA } : {});
		}
		else if (parada.final === SEPARA) {
			this.comparar('insertar.separa', parada);
			this.partir(parada);
			this.colgarResto('insertar.otraRama');
		}
		else {
			this.comparar('insertar.corta', parada);
			this.partir(parada);
			this.actual.fin = true;
			this.cuantas++;
			this.paso('insertar.marcaMedio', { nodo: this.nombrar() }, { encontrado: [this.actual] });
		}
		this.soltar();
	}

	/** No quedan letras y ya hay un nodo ahí: solo puede faltar la marca. */
	marcarExistente() {
		const { actual } = this;
		const yaEstaba = actual.fin;
		if (!yaEstaba) {
			actual.fin = true;
			this.cuantas++;
		}
		this.paso(yaEstaba ? 'insertar.repetida' : 'insertar.soloMarca', { nodo: this.nombrar(), palabra: this.escrita }, { encontrado: [actual] }, { respuesta: yaEstaba ? 1 : 0 });
	}

	/** Una sola rama nueva con todo lo que falta, y su nodo final ya marcado. */
	colgarResto(clave, extra) {
		const datos = this.situacion();
		const quedan = this.palabra.slice(this.leidas);
		const hoja = this.nodo(quedan.map(letra => this.copia(letra)), true);
		this.colgar(this.actual, hoja);
		this.camino = [...this.camino, hoja];
		this.leidas = this.palabra.length;
		this.cuantas++;
		this.contar('creados');
		// La primera ya se contó al ver que ninguna rama servía.
		this.contar('letras', quedan.length - 1);
		this.paso(clave, { ...datos, letra: entreComillas(quedan[0].v) }, { nuevo: [hoja] }, extra);
	}

	/** Corta una rama tras las letras que coinciden y pone un nodo en el corte. */
	partir({ rama, iguales }) {
		const trozo = { texto: trozoDe(rama).texto };
		const medio = this.nodo(rama.letras.slice(0, iguales));
		rama.letras = rama.letras.slice(iguales);
		this.cambiarRama(this.actual, rama, medio);
		medio.hijos = [rama];
		this.camino = [...this.camino, medio];
		this.leidas += iguales;
		this.contar('creados');
		this.paso('insertar.parte', { trozo, primera: trozoDe(medio), segunda: trozoDe(rama), nodo: this.nombrar() }, { nuevo: [medio] });
	}

	/** Pone una rama en el sitio de otra. Empiezan igual, así que el orden no cambia. */
	cambiarRama(padre, vieja, nueva) {
		padre.hijos = padre.hijos.map(h => (h === vieja ? nueva : h));
	}

	// ---- Buscar -----------------------------------------------------------------------

	buscar({ palabra }) {
		this.empezar(palabra);
		this.paso('buscar.inicio', { palabra: this.escrita }, { activo: [this.raiz] });
		if (this.encontrar()) {
			this.paso('buscar.si', { nodo: this.nombrar(), palabra: this.escrita, letras: this.cuenta.letras }, { encontrado: [this.actual] }, { respuesta: 0 });
		}
		this.soltar();
	}

	/** Llega al nodo de la palabra. Si no está guardada, lo cuenta y devuelve false. */
	encontrar({ preguntar = true } = {}) {
		const parada = this.seguir(preguntar);
		if (parada.final === FALTA) {
			this.contarFalta('buscar.falta', preguntar);
		}
		else if (parada.final === SEPARA) {
			this.comparar('buscar.separa', parada, preguntar);
		}
		else if (parada.final === CORTA) {
			this.comparar('buscar.corta', parada, preguntar);
		}
		else if (!this.actual.fin) {
			this.paso('buscar.sinMarca', { nodo: this.nombrar(), palabra: this.escrita }, { activo: [this.actual] }, preguntar ? { respuesta: 1 } : {});
		}
		else {
			return true;
		}
		return false;
	}

	// ---- Autocompletar ------------------------------------------------------------------

	autocompletar({ palabra }) {
		this.empezar(palabra, 'Prefijo');
		this.paso('completar.inicio', { palabra: this.escrita }, { activo: [this.raiz] });
		const parada = this.seguir();
		if (parada.final === FALTA) {
			this.contarFalta('completar.falta');
		}
		else if (parada.final === SEPARA) {
			this.comparar('completar.separa', parada);
		}
		else {
			this.completarDesde(parada);
		}
		this.soltar();
	}

	/** Si el prefijo se acaba a mitad de una rama, sirve todo lo que hay tras ella. */
	completarDesde({ final, rama }) {
		if (final === CORTA) {
			const datos = this.situacion();
			this.camino = [...this.camino, rama];
			this.leidas = this.palabra.length;
			this.zona = rama;
			this.paso('completar.corta', { ...datos, trozo: trozoDe(rama), siguiente: this.nombrar() }, { activo: [rama] }, { respuesta: CORTA });
		}
		else {
			this.zona = this.actual;
			this.paso('completar.zona', { nodo: this.nombrar() }, { activo: [this.actual] });
		}
		this.recoger();
		this.paso('completar.fin', { palabra: this.escrita, cuantas: this.salida.length });
	}

	// ---- Eliminar -------------------------------------------------------------------------

	eliminar({ palabra }) {
		this.empezar(palabra);
		this.paso('eliminar.inicio', { palabra: this.escrita }, { activo: [this.raiz] });
		if (this.encontrar({ preguntar: false })) {
			this.actual.fin = false;
			this.cuantas--;
			this.paso('eliminar.marca', { nodo: this.nombrar() }, { activo: [this.actual] });
			if (this.actual.hijos.length === 0) {
				this.quitarHoja();
			}
			this.revisarNodo();
		}
		this.soltar();
	}

	/** Borra el último nodo del camino, que no lleva a ninguna parte, y su rama. */
	quitarHoja() {
		const hoja = this.actual;
		const nodo = { texto: this.nombrar().texto };
		this.camino = this.camino.slice(0, -1);
		this.actual.hijos = this.actual.hijos.filter(h => h !== hoja);
		this.contar('borrados');
		this.paso('eliminar.hoja', { nodo, trozo: { texto: trozoDe(hoja).texto } }, { activo: [this.actual] }, { respuesta: 0 });
	}

	/** Un nodo sin marca y con una sola rama ya no separa nada: sobra. */
	revisarNodo() {
		const { actual } = this;
		const datos = { nodo: this.nombrar(), palabra: this.escrita };
		if (actual === this.raiz) {
			this.paso('eliminar.raiz', datos, { activo: [actual] });
		}
		else if (actual.fin) {
			this.paso('eliminar.otroFin', datos, { activo: [actual] }, { respuesta: 2 });
		}
		else if (actual.hijos.length > 1) {
			this.paso('eliminar.masRamas', datos, { activo: [actual] }, { respuesta: 2 });
		}
		else {
			this.unir(actual);
		}
	}

	/** Quita un nodo con una sola rama: sus letras pasan delante de las de esa rama. */
	unir(sobra) {
		const [rama] = sobra.hijos;
		const datos = { nodo: { texto: this.nombrar().texto }, primera: { texto: trozoDe(sobra).texto }, segunda: { texto: trozoDe(rama).texto } };
		rama.letras = [...sobra.letras, ...rama.letras];
		this.camino = this.camino.slice(0, -1);
		this.cambiarRama(this.actual, sobra, rama);
		this.contar('borrados');
		this.paso('eliminar.une', { ...datos, trozo: trozoDe(rama) }, { activo: [rama] }, { respuesta: 1 });
	}

	vaciar() {
		if (this.cuantas === 0) {
			this.paso('vaciar.nada');
			return;
		}
		super.vaciar();
	}

	// ---- Comparar con el trie normal -----------------------------------------------------------

	desplegar() {
		if (this.cuantas === 0) {
			this.paso('vacio');
			return;
		}
		const nodos = this.nodos();
		const total = 1 + nodos.reduce((suma, n) => suma + n.letras.length, 0);
		this.paso('desplegar.inicio', { nodos: nodos.length, palabras: this.cuantas });
		this.desplegado = true;
		if (total === nodos.length) {
			this.paso('desplegar.igual', { total });
		}
		else {
			this.paso('desplegar.abre', { total, ahorro: total - nodos.length });
			this.desplegado = false;
			this.paso('desplegar.cierra', { nodos: nodos.length, ahorro: total - nodos.length });
		}
		this.desplegado = false;
	}
}

/** Las letras de una rama, enlazadas con su dibujo. */
const trozoDe = rama => entreComillas(leer(rama.letras), `${rama.letras[0].id}.tira`);

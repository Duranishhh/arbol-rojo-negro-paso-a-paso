import { ArbolDePalabras, entreComillas } from '../../_comun/palabras.js';

/** Trie: cada rama lleva una sola letra. */
export class Trie extends ArbolDePalabras {
	// ---- Insertar ---------------------------------------------------------------

	insertar({ palabra }) {
		if (this.noCabe(palabra)) {
			return;
		}
		this.empezar(palabra);
		this.paso('insertar.inicio', { palabra: this.escrita }, { activo: [this.raiz] });
		let creados = 0;
		this.palabra.forEach((letra, i) => {
			this.leidas = i;
			this.contar('letras');
			creados += this.abrirPaso(letra, creados > 0) ? 1 : 0;
		});
		this.leidas = this.palabra.length;
		this.marcarFin(creados);
		this.soltar();
	}

	/** Avanza por la rama de esa letra. Si no existe, la crea y devuelve true. */
	abrirPaso(letra, reciente) {
		const pregunta = this.hayQueElegir() ? { respuesta: 0 } : {};
		const nodo = this.nombrar();
		const existente = this.rama(this.actual, letra);
		const siguiente = existente || this.nodo([this.copia(letra)]);
		if (!existente) {
			this.colgar(this.actual, siguiente);
			this.contar('creados');
		}
		this.camino = [...this.camino, siguiente];
		const datos = { nodo, letra: entreComillas(letra.v, siguiente.id), siguiente: this.nombrar() };
		if (existente) {
			this.paso('insertar.sigue', datos, { activo: [siguiente, letra] }, pregunta);
		}
		else if (reciente) {
			this.paso('insertar.resto', datos, { nuevo: [siguiente], activo: [letra] });
		}
		else {
			this.paso('insertar.crea', datos, { nuevo: [siguiente], activo: [letra] }, { respuesta: 1 });
		}
		return !existente;
	}

	marcarFin(creados) {
		const { actual } = this;
		const datos = { nodo: this.nombrar(), palabra: this.escrita };
		if (actual.fin) {
			this.paso('insertar.repetida', datos, { encontrado: [actual] }, { respuesta: 1 });
			return;
		}
		actual.fin = true;
		this.cuantas++;
		if (creados > 0) {
			this.paso('insertar.marca', datos, { encontrado: [actual] });
		}
		else {
			this.paso('insertar.soloMarca', datos, { encontrado: [actual] }, { respuesta: 0 });
		}
	}

	// ---- Buscar -----------------------------------------------------------------

	buscar({ palabra }) {
		this.empezar(palabra);
		this.paso('buscar.inicio', { palabra: this.escrita }, { activo: [this.raiz] });
		if (this.encontrar()) {
			this.paso('buscar.si', { nodo: this.nombrar(), letras: this.cuenta.letras }, { encontrado: [this.actual] }, { respuesta: 0 });
		}
		this.soltar();
	}

	/** Llega al nodo de la palabra. Si no está guardada, lo cuenta y devuelve false. */
	encontrar({ preguntar = true } = {}) {
		if (!this.seguir('buscar.falta', preguntar)) {
			return false;
		}
		if (!this.actual.fin) {
			this.paso('buscar.prefijo', { nodo: this.nombrar(), palabra: this.escrita }, { activo: [this.actual] }, preguntar ? { respuesta: 1 } : {});
			return false;
		}
		return true;
	}

	/** Sigue la rama de cada letra. Si falta alguna, lo cuenta y devuelve false. */
	seguir(claveFalta, preguntar = true) {
		for (const [i, letra] of this.palabra.entries()) {
			this.leidas = i;
			this.contar('letras');
			const nodo = this.nombrar();
			const siguiente = this.rama(this.actual, letra);
			if (!siguiente) {
				this.paso(claveFalta, { nodo, letra: entreComillas(letra.v), palabra: this.escrita }, { activo: [this.actual], comparando: [letra] }, preguntar ? { respuesta: 1 } : {});
				return false;
			}
			const pregunta = preguntar && this.hayQueElegir() ? { respuesta: 0 } : {};
			this.camino = [...this.camino, siguiente];
			this.paso('seguir', { nodo, letra: entreComillas(letra.v, siguiente.id), siguiente: this.nombrar() }, { activo: [siguiente, letra] }, pregunta);
		}
		this.leidas = this.palabra.length;
		return true;
	}

	/** Solo hay algo que decidir si del nodo sale más de una rama. */
	hayQueElegir() {
		return this.actual.hijos.length > 1;
	}

	// ---- Autocompletar ------------------------------------------------------------

	autocompletar({ palabra }) {
		this.empezar(palabra, 'Prefijo');
		this.paso('completar.inicio', { palabra: this.escrita }, { activo: [this.raiz] });
		if (this.seguir('completar.falta')) {
			this.zona = this.actual;
			this.paso('completar.zona', { nodo: this.nombrar() }, { activo: [this.actual] });
			this.recoger();
			this.paso('completar.fin', { palabra: this.escrita, cuantas: this.salida.length });
		}
		this.soltar();
	}

	// ---- Eliminar -----------------------------------------------------------------

	eliminar({ palabra }) {
		this.empezar(palabra);
		this.paso('eliminar.inicio', { palabra: this.escrita }, { activo: [this.raiz] });
		if (this.encontrar({ preguntar: false })) {
			this.actual.fin = false;
			this.cuantas--;
			this.paso('eliminar.marca', { nodo: this.nombrar() }, { activo: [this.actual] });
			this.podar();
		}
		this.soltar();
	}

	/** Vuelve hacia la raíz borrando los nodos que ya no llevan a ninguna palabra. */
	podar() {
		while (this.actual !== this.raiz && !this.actual.fin && this.actual.hijos.length === 0) {
			const { texto } = this.nombrar();
			const sobra = this.actual;
			this.camino = this.camino.slice(0, -1);
			this.actual.hijos = this.actual.hijos.filter(h => h !== sobra);
			this.contar('borrados');
			this.paso('eliminar.poda', { nodo: { texto } }, { activo: [this.actual] }, { respuesta: 0 });
		}
		const datos = { nodo: this.nombrar(), palabra: this.escrita };
		const marcas = { activo: [this.actual] };
		if (this.actual === this.raiz) {
			this.paso('eliminar.raiz', datos, marcas);
		}
		else if (this.actual.fin) {
			// Si además salen ramas, habría dos respuestas buenas: entonces no se pregunta.
			this.paso('eliminar.otroFin', datos, marcas, this.actual.hijos.length === 0 ? { respuesta: 2 } : {});
		}
		else {
			this.paso('eliminar.masRamas', datos, marcas, { respuesta: 1 });
		}
	}
}

import { Modelo } from '../../../nucleo/modelo.js';

export const CAPACIDAD = 21;

/**
 * Montículo de mínimos en el que cada nodo tiene hasta d hijos. Se guarda en un
 * arreglo: los hijos de i empiezan en d·i + 1 y su padre está en (i − 1) / d.
 */
export class MonticuloD extends Modelo {
	crear({ d = 3 }) {
		this.d = d;
		this.datos = [];
		// Mientras dura una operación: el padre cuyos hijos se miran y el menor de ellos.
		this.padre = null;
		this.menor = null;
	}

	posicionPadre(i) {
		return Math.floor((i - 1) / this.d);
	}

	/** Posiciones ocupadas por los hijos de i. El último padre puede tener menos de d. */
	posicionesHijos(i) {
		const primero = this.d * i + 1;
		return Array.from({ length: this.d }, (_, k) => primero + k).filter(p => p < this.datos.length);
	}

	niveles() {
		let cuantos = 0;
		for (let i = this.datos.length - 1; i >= 0; i = i === 0 ? -1 : this.posicionPadre(i)) {
			cuantos++;
		}
		return cuantos;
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
		this.paso('insertar.final', { valor: nuevo, posicion: n, d: this.d }, { nuevo: [nuevo] });
		this.subir(n);
		this.paso('insertar.fin', { valor: nuevo, hechas: this.comparacionesHechas(), niveles: this.niveles() }, { encontrado: [nuevo] });
	}

	/** Sube un dato mientras sea menor que su padre. Una sola comparación por nivel. */
	subir(i) {
		while (i > 0) {
			const p = this.posicionPadre(i);
			const hijo = this.datos[i];
			const padre = this.datos[p];
			this.padre = p;
			this.contar('comparaciones');
			const sube = hijo.v < padre.v;
			this.paso(sube ? 'subir.gana' : 'subir.para', { hijo, padre, desde: i, posicion: p, d: this.d }, { comparando: [hijo, padre] }, { respuesta: sube ? 0 : 1 });
			if (!sube) {
				this.padre = null;
				return;
			}
			this.intercambiar(i, p);
			this.padre = null;
			this.paso('subir.cambio', { hijo, padre, posicion: p }, { activo: [hijo] });
			i = p;
		}
		this.paso('subir.raiz', { valor: this.datos[0] }, { activo: [this.datos[0]] });
	}

	extraer() {
		if (this.datos.length === 0) {
			this.paso('vacio');
			return;
		}
		const raiz = this.datos[0];
		this.paso('extraer.raiz', { raiz }, { borrar: [raiz] });
		if (this.datos.length === 1) {
			this.datos.pop();
			this.paso('extraer.unico', { raiz: { texto: raiz.v } });
			return;
		}
		const ultimo = this.datos.at(-1);
		this.ponerUltimoEnLaRaiz();
		this.bajar(0);
		this.paso('extraer.fin', { raiz: { texto: raiz.v }, primero: this.datos[0], ultimo, hechas: this.comparacionesHechas() }, { encontrado: [this.datos[0]] });
	}

	ponerUltimoEnLaRaiz() {
		const raiz = this.datos[0];
		const segundo = this.elMenor(this.posicionesHijos(0));
		const ultimo = this.datos.pop();
		this.datos[0] = ultimo;
		this.contar('movimientos');
		this.paso('extraer.ultimo', { ultimo, raiz: { texto: raiz.v }, segundo }, { activo: [ultimo] }, segundo.v === ultimo.v ? {} : { respuesta: 1 });
	}

	elMenor(posiciones) {
		return posiciones.map(p => this.datos[p]).reduce((a, b) => (b.v < a.v ? b : a));
	}

	/** Baja un dato mientras el menor de sus hijos sea menor que él. */
	bajar(i) {
		const dato = this.datos[i];
		for (;;) {
			const hijos = this.posicionesHijos(i);
			if (hijos.length === 0) {
				this.paso('bajar.hoja', { dato }, { activo: [dato] });
				return;
			}
			this.padre = i;
			this.elegirMenor(dato, hijos);
			const donde = this.menor;
			const hijo = this.datos[donde];
			this.contar('comparaciones');
			const baja = hijo.v < dato.v;
			this.paso(baja ? 'bajar.pierde' : 'bajar.para', { hijo, dato, cuantos: hijos.length }, { comparando: [dato, hijo] }, { respuesta: baja ? 0 : 1 });
			this.padre = null;
			this.menor = null;
			if (!baja) {
				return;
			}
			this.intercambiar(i, donde);
			this.paso('bajar.cambio', { hijo, dato, posicion: donde }, { activo: [dato] });
			i = donde;
		}
	}

	/** Recorre todos los hijos y deja en this.menor la posición del más pequeño. */
	elegirMenor(dato, hijos) {
		this.menor = hijos[0];
		const primero = this.datos[hijos[0]];
		if (hijos.length === 1) {
			this.paso('bajar.unico', { dato, hijo: primero }, { activo: [dato] });
			return;
		}
		this.paso('bajar.hijos', { dato, hijos: hijos.map(p => this.datos[p]), primero, i: this.padre, d: this.d, posicion: hijos[0] }, { activo: [dato] });
		for (const p of hijos.slice(1)) {
			const antes = this.datos[this.menor];
			const otro = this.datos[p];
			this.contar('comparaciones');
			const mejora = otro.v < antes.v;
			if (mejora) {
				this.menor = p;
			}
			this.paso(mejora ? 'bajar.mejora' : 'bajar.sigue', { otro, antes }, { activo: [dato], comparando: [otro, antes] });
		}
	}

	rebajar({ valor, nuevo }) {
		if (this.datos.length === 0) {
			this.paso('vacio');
			return;
		}
		const i = this.datos.findIndex(x => x.v === valor);
		if (i < 0) {
			this.paso('rebajar.falta', { valor });
			return;
		}
		const dato = this.datos[i];
		if (nuevo >= valor) {
			this.paso('rebajar.no', { dato, nuevo }, { activo: [dato] });
			return;
		}
		this.paso('rebajar.sitio', { dato, posicion: i }, { activo: [dato] });
		dato.v = nuevo;
		this.paso('rebajar.cambia', { antes: valor, dato }, { nuevo: [dato] });
		this.subir(i);
		this.paso('rebajar.fin', { dato, hechas: this.comparacionesHechas() }, { encontrado: [dato] });
	}

	/** Construye el montículo de abajo arriba, en tiempo lineal. */
	construir({ valores }) {
		this.datos = valores.map(v => this.dato(v));
		this.paso('construir.copia', { cuantos: valores.length }, { nuevo: this.datos });
		if (this.datos.length < 2) {
			this.paso('construir.trivial', { valor: this.datos[0] }, { encontrado: [this.datos[0]] });
			return;
		}
		const ultimoPadre = this.posicionPadre(this.datos.length - 1);
		const hojas = this.datos.slice(ultimoPadre + 1);
		this.paso('construir.hojas', { hojas: hojas.length, dato: this.datos[ultimoPadre] }, { descartado: hojas });
		for (let i = ultimoPadre; i >= 0; i--) {
			this.paso('construir.padre', { dato: this.datos[i], posicion: i }, { activo: [this.datos[i]] });
			this.bajar(i);
		}
		this.paso('construir.fin', { primero: this.datos[0], hechas: this.comparacionesHechas() }, { encontrado: [this.datos[0]] });
	}

	vaciar() {
		if (this.datos.length === 0) {
			this.paso('vacio');
			return;
		}
		this.datos = [];
		this.paso('vaciar');
	}

	intercambiar(i, j) {
		[this.datos[i], this.datos[j]] = [this.datos[j], this.datos[i]];
		this.contar('intercambios');
	}

	comparacionesHechas() {
		return this.cuenta.comparaciones || 0;
	}

	describir() {
		if (this.datos.length === 0) {
			return 'Montículo vacío.';
		}
		const k = this.niveles();
		return `Montículo con hasta ${this.d} hijos por nodo y ${k} ${k === 1 ? 'nivel' : 'niveles'}, por posiciones: ${this.datos.map(x => x.v).join(', ')}.`;
	}
}

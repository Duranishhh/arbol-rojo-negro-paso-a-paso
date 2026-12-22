import { Modelo } from '../../../nucleo/modelo.js';

export const CAPACIDAD = 31;

/** Montículo binario guardado en un arreglo: el padre de i está en (i − 1) / 2. */
class Monticulo extends Modelo {
	crear() {
		this.datos = [];
		// Lo que ya salió al ordenar; se dibuja al final del arreglo.
		this.ordenados = [];
	}

	insertar({ valor }) {
		const n = this.datos.length;
		this.ordenados = [];
		if (n >= CAPACIDAD) {
			this.paso('insertar.lleno', { maximo: CAPACIDAD });
			return;
		}
		const nuevo = this.dato(valor);
		this.datos.push(nuevo);
		this.contar('movimientos');
		this.paso('insertar.final', { valor: nuevo, posicion: n }, { nuevo: [nuevo] });
		this.subir(n);
		this.paso('insertar.fin', { valor: nuevo, primero: this.datos[0] }, { encontrado: [nuevo] });
	}

	/** Sube un dato mientras gane a su padre. */
	subir(i) {
		while (i > 0) {
			const p = (i - 1) >> 1;
			const hijo = this.datos[i];
			const padre = this.datos[p];
			this.contar('comparaciones');
			const sube = this.gana(hijo.v, padre.v);
			this.paso(sube ? 'subir.gana' : 'subir.para', { hijo, padre, orden: this.orden }, { comparando: [hijo, padre] }, { respuesta: sube ? 0 : 1 });
			if (!sube) {
				return;
			}
			this.intercambiar(i, p);
			this.paso('subir.cambio', { hijo, padre, posicion: p }, { activo: [hijo] });
			i = p;
		}
		this.paso('subir.raiz', { valor: this.datos[0] }, { activo: [this.datos[0]] });
	}

	extraer() {
		this.ordenados = [];
		const n = this.datos.length;
		if (n === 0) {
			this.paso('vacio');
			return;
		}
		const raiz = this.datos[0];
		this.paso('extraer.raiz', { raiz, extremo: this.extremo }, { borrar: [raiz] });
		if (n === 1) {
			this.datos.pop();
			this.paso('extraer.unico', { raiz });
			return;
		}
		const ultimo = this.datos.pop();
		this.datos[0] = ultimo;
		this.contar('movimientos');
		this.paso('extraer.ultimo', { ultimo, raiz }, { activo: [ultimo] });
		this.bajar(0, this.datos.length);
		this.paso('extraer.fin', { raiz, primero: this.datos[0] }, { encontrado: [this.datos[0]] });
	}

	/** Baja un dato mientras alguno de sus hijos le gane. */
	bajar(i, n) {
		for (;;) {
			const izq = 2 * i + 1;
			const der = izq + 1;
			const dato = this.datos[i];
			if (izq >= n) {
				this.paso('bajar.hoja', { dato }, { activo: [dato] });
				return;
			}
			let mejor = izq;
			if (der < n) {
				this.contar('comparaciones');
				mejor = this.gana(this.datos[der].v, this.datos[izq].v) ? der : izq;
				this.paso('bajar.hijos', { izq: this.datos[izq], der: this.datos[der], mejor: this.datos[mejor], orden: this.orden },
					{ activo: [dato], comparando: [this.datos[izq], this.datos[der]] },
					this.datos[izq].v === this.datos[der].v ? {} : { respuesta: mejor === izq ? 0 : 1 });
			}
			const hijo = this.datos[mejor];
			this.contar('comparaciones');
			const baja = this.gana(hijo.v, dato.v);
			this.paso(baja ? 'bajar.pierde' : 'bajar.para', { hijo, dato, orden: this.orden }, { comparando: [dato, hijo] });
			if (!baja) {
				return;
			}
			this.intercambiar(i, mejor);
			this.paso('bajar.cambio', { hijo, dato, posicion: mejor }, { activo: [dato] });
			i = mejor;
		}
	}

	consultar() {
		this.ordenados = [];
		if (this.datos.length === 0) {
			this.paso('vacio');
			return;
		}
		this.contar('accesos');
		this.paso('consultar', { raiz: this.datos[0], extremo: this.extremo }, { encontrado: [this.datos[0]] });
	}

	/** Construye el montículo de abajo arriba, en tiempo lineal. */
	construir({ valores }) {
		this.ordenados = [];
		this.datos = valores.map(v => this.dato(v));
		this.paso('construir.copia', { cuantos: valores.length }, { nuevo: this.datos });
		const ultimoPadre = (this.datos.length >> 1) - 1;
		if (ultimoPadre < 0) {
			this.paso('construir.trivial');
			return;
		}
		this.paso('construir.hojas', { posicion: ultimoPadre }, { descartado: this.datos.slice(ultimoPadre + 1) });
		for (let i = ultimoPadre; i >= 0; i--) {
			this.paso('construir.padre', { dato: this.datos[i], posicion: i }, { activo: [this.datos[i]] });
			this.bajar(i, this.datos.length);
		}
		this.paso('construir.fin', { primero: this.datos[0], extremo: this.extremo }, { encontrado: [this.datos[0]] });
	}

	/** Ordenación por montículo: saca la raíz una y otra vez al final del arreglo. */
	ordenar() {
		this.ordenados = [];
		if (this.datos.length < 2) {
			this.paso('ordenar.trivial');
			return;
		}
		this.paso('ordenar.inicio', { extremo: this.extremo }, { activo: [this.datos[0]] });
		while (this.datos.length > 1) {
			const n = this.datos.length;
			this.intercambiar(0, n - 1);
			const fuera = this.datos.pop();
			this.ordenados.unshift(fuera);
			this.paso('ordenar.saca', { fuera, posicion: n - 1 }, { encontrado: [fuera], activo: [this.datos[0]] });
			this.bajar(0, this.datos.length);
		}
		this.ordenados.unshift(this.datos.pop());
		this.paso('ordenar.fin', { sentido: this.sentido }, { encontrado: this.ordenados });
	}

	vaciar() {
		this.datos = [];
		this.ordenados = [];
		this.paso('vaciar');
	}

	intercambiar(i, j) {
		[this.datos[i], this.datos[j]] = [this.datos[j], this.datos[i]];
		this.contar('intercambios');
	}

	describir() {
		if (this.ordenados.length > 0 && this.datos.length === 0) {
			return `Arreglo ordenado: ${this.ordenados.map(d => d.v).join(', ')}.`;
		}
		return this.datos.length === 0 ? 'Montículo vacío.' : `Montículo de ${this.datos.length}, por niveles: ${this.datos.map(d => d.v).join(', ')}.`;
	}
}

export class MonticuloMinimo extends Monticulo {
	gana(a, b) { return a < b; }
	get orden() { return 'menor'; }
	get extremo() { return 'mínimo'; }
	get sentido() { return 'de mayor a menor'; }
}

export class MonticuloMaximo extends Monticulo {
	gana(a, b) { return a > b; }
	get orden() { return 'mayor'; }
	get extremo() { return 'máximo'; }
	get sentido() { return 'de menor a mayor'; }
}

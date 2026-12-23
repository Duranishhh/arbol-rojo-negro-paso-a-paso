import { Ordenacion } from '../../_comun/ordenacion.js';

/** Las tres de siempre: un tramo ordenado que crece de uno en uno. */
class OrdenacionPorTramo extends Ordenacion {
	reiniciar() {
		this.ordenados = 0;
		// El menor visto en esta vuelta; solo lo usa la selección.
		this.menor = null;
	}

	acabar() {
		this.ordenados = this.casillas.length;
		this.terminado = true;
	}
}

export class Insercion extends OrdenacionPorTramo {
	get estable() { return true; }
	get claveFin() { return 'insercion.fin'; }

	/** Mete el primero sin ordenar en su sitio dentro del tramo. */
	ronda() {
		if (this.ordenados === 0) {
			this.ordenados = 1;
			this.paso('insercion.empieza', { primero: this.casillas[0] }, { activo: [this.casillas[0]] });
		}
		const valor = this.levantar(this.ordenados);
		this.ordenados++;
		this.paso('insercion.saca', { valor }, { activo: [valor] });
		this.insertar(valor);
		this.terminado = this.ordenados === this.casillas.length;
	}

	/** Va hacia la izquierda mientras encuentre valores mayores. */
	insertar(valor) {
		while (this.mano.sobre > 0) {
			const vecino = this.casillas[this.mano.sobre - 1];
			const marcas = { activo: [valor], comparando: [vecino] };
			this.anotar('comparaciones');
			if (vecino.v <= valor.v) {
				const seHaMovido = this.soltar();
				const clave = vecino.v === valor.v ? 'insercion.igual' : seHaMovido ? 'insercion.coloca' : 'insercion.quieto';
				this.paso(clave, { valor, vecino }, marcas, { respuesta: 1 });
				return;
			}
			this.correr(this.mano.sobre - 1);
			this.paso('insercion.corre', { valor, vecino }, marcas, { respuesta: 0 });
		}
		this.soltar();
		this.paso('insercion.primero', { valor }, { activo: [valor] });
	}
}

export class Seleccion extends OrdenacionPorTramo {
	get estable() { return false; }
	get claveFin() { return 'seleccion.fin'; }

	/** Busca el menor de los que quedan y lo pone detrás del tramo. */
	ronda() {
		const destino = this.ordenados;
		this.colocar(this.buscarMenor(destino), destino);
		if (this.ordenados === this.casillas.length - 1) {
			const valor = this.casillas.at(-1);
			this.acabar();
			this.paso('seleccion.ultimo', { valor }, { encontrado: [valor] });
		}
	}

	/** Devuelve la posición del menor, mirando de «desde» al final. */
	buscarMenor(desde) {
		let posicion = desde;
		this.menor = this.casillas[desde];
		this.paso('seleccion.empieza', { primero: this.menor, posicion: desde }, { activo: [this.menor] });
		for (let i = desde + 1; i < this.casillas.length; i++) {
			const actual = this.casillas[i];
			const menor = this.menor;
			this.anotar('comparaciones');
			if (actual.v < menor.v) {
				posicion = i;
				this.menor = actual;
			}
			this.paso(this.menor === actual ? 'seleccion.menor' : 'seleccion.sigue', { actual, menor }, { comparando: [actual] });
		}
		return posicion;
	}

	colocar(posicion, destino) {
		const [menor, otro] = [this.menor, this.casillas[destino]];
		this.menor = null;
		this.ordenados++;
		if (posicion === destino) {
			this.paso('seleccion.quieto', { menor, posicion }, { encontrado: [menor] }, { respuesta: 2 });
			return;
		}
		this.intercambiar(posicion, destino);
		// Entre vecinos no se pregunta: cambiarse y correrse serían lo mismo.
		const pregunta = posicion > destino + 1 ? { respuesta: 0 } : {};
		this.paso('seleccion.cambia', { menor, otro, posicion: destino }, { encontrado: [menor], activo: [otro] }, pregunta);
	}
}

/** El tramo ordenado crece por la derecha. Se para si una pasada no cambia nada. */
export class Burbuja extends OrdenacionPorTramo {
	get estable() { return true; }
	get claveFin() { return 'burbuja.fin'; }

	ronda() {
		if (this.ordenados === 0) {
			this.paso('burbuja.empieza');
		}
		const enJuego = this.casillas.length - this.ordenados;
		let cambios = 0;
		for (let i = 0; i < enJuego - 1; i++) {
			cambios += this.revisarPareja(i);
		}
		this.cerrarPasada(cambios, enJuego);
	}

	/** Compara el de la posición i con su vecino. Devuelve 1 si los cambia. */
	revisarPareja(i) {
		const [a, b] = [this.casillas[i], this.casillas[i + 1]];
		const marcas = { comparando: [a, b] };
		this.anotar('comparaciones');
		if (a.v > b.v) {
			this.intercambiar(i, i + 1);
			this.paso('burbuja.cambia', { a, b }, marcas, { respuesta: 0 });
			return 1;
		}
		this.paso(a.v === b.v ? 'burbuja.igual' : 'burbuja.queda', { a, b }, marcas, { respuesta: 1 });
		return 0;
	}

	cerrarPasada(cambios, enJuego) {
		if (cambios === 0) {
			this.acabar();
			this.paso('burbuja.sinCambios', {}, {}, { respuesta: 1 });
			return;
		}
		const [primero, valor] = [this.casillas[0], this.casillas[enJuego - 1]];
		this.ordenados++;
		if (enJuego === 2) {
			this.acabar();
			this.paso('burbuja.ultima', { valor, primero }, { encontrado: [primero, valor] });
			return;
		}
		this.paso('burbuja.vuelta', { valor }, { encontrado: [valor] }, { respuesta: 0 });
	}
}

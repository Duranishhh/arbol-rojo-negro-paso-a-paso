import { Modelo } from '../../../nucleo/modelo.js';
import { mostrar } from '../../../nucleo/textos.js';

export const MAXIMO = 10;
const DE_SALIDA = [6, 3, 8, 2, 7, 4];
const CUANTOS = 7;

/** Cómo se lee un dato: con su letra si está repetido. */
export const nombreDe = dato => dato.texto ?? mostrar(dato.v);

/**
 * Lo que comparten las ordenaciones que comparan y mueven valores dentro de un
 * arreglo. Cada una define reiniciar() y ronda(), que hace un trozo del trabajo
 * y pone «terminado» cuando ya no queda nada.
 */
export class Ordenacion extends Modelo {
	crear() {
		this.poner(DE_SALIDA);
	}

	// ---- Los datos --------------------------------------------------------------

	poner(valores) {
		this.casillas = this.datosDe(valores);
		// El valor que está en alto mientras los demás se corren: { dato, sobre }.
		this.mano = null;
		this.empezarDeNuevo();
	}

	/** Los repetidos llevan letra (4a, 4b) para ver si alguno adelanta a otro. */
	datosDe(valores) {
		const vistos = {};
		return valores.map(v => {
			const dato = this.dato(v);
			if (valores.filter(x => x === v).length > 1) {
				vistos[v] = (vistos[v] ?? 0) + 1;
				dato.texto = mostrar(v) + 'abcdefghij'[vistos[v] - 1];
			}
			return dato;
		});
	}

	empezarDeNuevo() {
		this.terminado = false;
		this.trabajo = { comparaciones: 0, movimientos: 0, intercambios: 0 };
		this.reiniciar();
	}

	cargar({ valores }) {
		this.poner(valores);
		this.presentar('cargar');
	}

	generar({ tipo }) {
		this.poner(this.valoresDe(tipo));
		this.presentar(`generar.${tipo}`);
	}

	presentar(clave) {
		this.paso(clave, { valores: this.casillas });
		const segundo = this.casillas.find(d => d.texto?.endsWith('b'));
		if (segundo) {
			const primero = this.casillas.find(d => d.v === segundo.v);
			this.paso('repetidos.letras', { primero, segundo }, { activo: [primero, segundo] });
		}
	}

	valoresDe(tipo) {
		if (tipo === 'repetidos') {
			const tres = this.distintos(3);
			return this.barajar([...tres, ...tres, tres[0]]);
		}
		const valores = this.distintos(CUANTOS);
		if (tipo === 'azar') {
			return valores;
		}
		valores.sort((a, b) => a - b);
		if (tipo === 'reves') {
			valores.reverse();
		}
		if (tipo === 'casi') {
			// Dos parejas de vecinos cambiadas, una en cada mitad.
			for (const i of [this.azar(3), 3 + this.azar(3)]) {
				[valores[i], valores[i + 1]] = [valores[i + 1], valores[i]];
			}
		}
		return valores;
	}

	distintos(cuantos) {
		const valores = [];
		while (valores.length < cuantos) {
			const v = 1 + this.azar(99);
			if (!valores.includes(v)) {
				valores.push(v);
			}
		}
		return valores;
	}

	barajar(valores) {
		for (let i = valores.length - 1; i > 0; i--) {
			const j = this.azar(i + 1);
			[valores[i], valores[j]] = [valores[j], valores[i]];
		}
		return valores;
	}

	// ---- Ordenar ----------------------------------------------------------------

	ordenar() {
		if (this.esTrivial()) {
			return;
		}
		if (this.terminado) {
			this.empezarDeNuevo();
		}
		while (!this.terminado) {
			this.ronda();
		}
		this.cerrar();
	}

	/** Solo el siguiente trozo, para ir despacio. */
	vuelta() {
		if (this.esTrivial()) {
			return;
		}
		if (this.terminado) {
			this.paso('terminado');
			return;
		}
		this.ronda();
		if (this.terminado) {
			this.cerrar();
		}
	}

	esTrivial() {
		if (this.casillas.length > 1) {
			return false;
		}
		this.empezarDeNuevo();
		this.terminado = true;
		this.paso('trivial', { valor: this.casillas[0] });
		return true;
	}

	/** Cuenta para el medidor de esta operación y para el total del arreglo. */
	anotar(que) {
		this.contar(que);
		this.trabajo[que]++;
	}

	intercambiar(i, j) {
		[this.casillas[i], this.casillas[j]] = [this.casillas[j], this.casillas[i]];
		this.anotar('intercambios');
	}

	// ---- El valor en alto -------------------------------------------------------

	levantar(i) {
		this.mano = { dato: this.casillas[i], sobre: i, salida: i };
		this.casillas[i] = null;
		return this.mano.dato;
	}

	/** El de la casilla «desde» se corre al hueco, y el hueco pasa a ser la suya. */
	correr(desde) {
		this.casillas[this.mano.sobre] = this.casillas[desde];
		this.casillas[desde] = null;
		this.mano.sobre = desde;
		this.anotar('movimientos');
	}

	/** El de arriba baja al hueco. Volver a su propia casilla no es moverse. */
	soltar() {
		const { dato, sobre, salida } = this.mano;
		this.casillas[sobre] = dato;
		this.mano = null;
		if (sobre !== salida) {
			this.anotar('movimientos');
		}
		return sobre !== salida;
	}

	// ---- El resultado -----------------------------------------------------------

	/** El último paso y, si había repetidos, qué ha pasado con ellos. */
	cerrar() {
		const n = this.casillas.length;
		this.paso(this.claveFin, { ...this.trabajo, n, maximo: n * (n - 1) / 2 });
		if (!this.casillas.some(d => d.texto)) {
			return;
		}
		const i = this.casillas.findIndex((d, k) => k > 0 && d.v === this.casillas[k - 1].v && d.texto < this.casillas[k - 1].texto);
		if (i > 0) {
			const [delante, detras] = [this.casillas[i - 1], this.casillas[i]];
			this.paso('repetidos.cambian', { delante, detras }, { activo: [delante, detras] });
			return;
		}
		this.paso(this.estable ? 'repetidos.conservan' : 'repetidos.suerte', { repetidos: this.casillas.filter(d => d.texto) });
	}

	describir() {
		const valores = this.casillas.map(d => (d ? nombreDe(d) : 'hueco')).join(', ');
		const enAlto = this.mano ? ` En alto, ${nombreDe(this.mano.dato)}.` : '';
		return `${this.terminado ? 'Arreglo ordenado' : 'Arreglo'}: ${valores}.${enAlto}`;
	}
}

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

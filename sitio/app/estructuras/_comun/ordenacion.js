import { Modelo } from '../../nucleo/modelo.js';
import { mostrar } from '../../nucleo/textos.js';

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

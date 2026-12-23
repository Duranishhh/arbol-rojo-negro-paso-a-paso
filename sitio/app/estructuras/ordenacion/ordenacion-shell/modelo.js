import { Ordenacion } from '../ordenacion-simple/modelo.js';
import { enumerar } from '../../../nucleo/textos.js';

export const letraDe = grupo => 'ABCDEFGHIJ'[grupo];

/** De qué tamaño son los saltos, del mayor al 1, para n valores. */
export const SECUENCIAS = {
	mitades(n) {
		const saltos = [];
		for (let h = Math.max(1, n >> 1); h > 0; h >>= 1) {
			saltos.push(h);
		}
		return saltos;
	},
	knuth(n) {
		const saltos = [1];
		while (saltos[0] < Math.floor(n / 3)) {
			saltos.unshift(3 * saltos[0] + 1);
		}
		return saltos;
	}
};

const enPalabras = salto => (salto === 1 ? 'una casilla' : `${salto} casillas`);

/** Las letras de los grupos: «A, B, C y D». */
function letrasDe(grupos) {
	return enumerar(Array.from({ length: grupos }, (_, i) => letraDe(i)));
}

/**
 * Ordenación de Shell: la inserción de siempre, pero comparando con el que está
 * a «salto» casillas en vez de con el vecino. Se repite con saltos más cortos.
 */
export class Shell extends Ordenacion {
	/** Con un solo salto, el de 1, es la inserción: los iguales no se adelantan. */
	get estable() { return this.saltos.length === 1; }

	get claveFin() { return 'fin'; }

	crear({ secuencia = 'mitades' } = {}) {
		this.secuencia = secuencia;
		super.crear();
	}

	reiniciar() {
		this.saltos = SECUENCIAS[this.secuencia](this.casillas.length);
		this.hechos = [];
		this.salto = null;
		// Hasta dónde se ha recorrido el arreglo con el salto actual.
		this.recorridos = 0;
		// Las dos posiciones que se están comparando.
		this.comparadas = null;
		this.trabajo.corridos = 0;
		this.trabajo.alReves = this.parejasAlReves();
	}

	/** Cuántas parejas, vecinas o no, tienen delante al mayor. */
	parejasAlReves() {
		return this.casillas.reduce((total, d, i) => total + this.casillas.slice(0, i).filter(x => x.v > d.v).length, 0);
	}

	/** Un salto completo: deja ordenado cada grupo. */
	ronda() {
		if (this.hechos.length === 0) {
			this.paso(`empieza.${this.secuencia}`, { n: this.casillas.length, saltos: this.saltos });
		}
		const salto = this.saltos[this.hechos.length];
		this.salto = salto;
		this.recorridos = salto;
		this.presentarSalto(salto);
		for (let i = salto; i < this.casillas.length; i++) {
			this.recorridos = i + 1;
			this.insertar(i);
		}
		this.comparadas = null;
		this.hechos.push(salto);
		this.terminado = salto === 1;
		if (!this.terminado) {
			this.paso('salto.fin', { salto, quedan: this.parejasAlReves(), habia: this.trabajo.alReves });
		}
	}

	presentarSalto(salto) {
		if (salto === 1) {
			this.paso('salto.uno');
			return;
		}
		const [otro, vecino, valor] = [0, salto - 1, salto].map(i => this.casillas[i]);
		this.paso('salto.grupos', { salto, letras: letrasDe(salto), otro, vecino, valor }, {}, { respuesta: 1 });
	}

	/** Mete el valor de la posición i en su sitio dentro de su grupo. */
	insertar(i) {
		const { casillas, salto } = this;
		const valor = casillas[i];
		let sitio = i;
		while (sitio >= salto) {
			const anterior = sitio - salto;
			const otro = casillas[anterior];
			const datos = { valor, otro, distancia: enPalabras(salto) };
			const marcas = { activo: [valor], comparando: [otro] };
			this.comparadas = [anterior, sitio];
			this.anotar('comparaciones');
			if (otro.v <= valor.v) {
				this.quedarse(datos, marcas);
				return;
			}
			const primera = sitio === i;
			if (primera) {
				this.levantar(i);
			}
			this.correr(anterior);
			this.trabajo.corridos++;
			this.paso(primera ? 'grupo.saca' : 'grupo.corre', datos, marcas, { respuesta: 0 });
			sitio = anterior;
		}
		this.comparadas = null;
		this.soltar();
		this.paso('grupo.primero', { valor }, { activo: [valor] });
	}

	/** El anterior del grupo no es mayor: aquí termina el viaje. */
	quedarse(datos, marcas) {
		if (this.mano) {
			this.soltar();
			this.paso('grupo.coloca', datos, marcas, { respuesta: 1 });
			return;
		}
		this.paso('grupo.quieto', datos, marcas, { respuesta: 1 });
	}

	describir() {
		return super.describir() + (this.salto && !this.terminado ? ` Salto de ${this.salto}.` : '');
	}
}

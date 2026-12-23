import { Reparto, leer } from './modelo.js';

export const MAYOR = 999;
const NOMBRES = ['unidades', 'decenas', 'centenas'];
const CUANTAS = ['una cifra', 'dos cifras', 'tres cifras'];
const VISTAS = ['las unidades', 'las dos últimas cifras'];

/** La cifra k de un número, contando desde la última. Las que no tiene son ceros. */
export const cifraDe = (v, k) => Math.floor(v / 10 ** k) % 10;
export const largoDe = v => String(v).length;

const cubetasVacias = () => Array.from({ length: 10 }, () => []);

/**
 * Radix por la última cifra: se reparte en diez cubetas mirando una sola cifra,
 * se recoge en orden y se repite con la cifra siguiente.
 */
export class Radix extends Reparto {
	get deSalida() { return [70, 45, 75, 90, 2, 24, 66, 5]; }

	reiniciar() {
		this.cubetas = cubetasVacias();
		this.pasadas = largoDe(Math.max(...this.fila.map(d => d.v)));
		this.hechas = 0;
		// La cifra que se mira en esta pasada: 0 son las unidades.
		this.cifra = null;
		// La cubeta donde acaba de caer un número.
		this.destino = null;
	}

	valoresDe(tipo) {
		switch (tipo) {
			case 'dos': return this.valoresEntre(8, 10, 99);
			case 'tres': return this.valoresEntre(6, 100, 999);
			default: return [...this.valoresEntre(2, 1, 9), ...this.valoresEntre(3, 100, 999), ...this.valoresEntre(2, 10, 99)];
		}
	}

	/** Una pasada: repartir por una cifra y volver a juntar. */
	trabajar() {
		const k = this.hechas;
		if (k === 0) {
			const mayor = this.fila.find(d => largoDe(d.v) === this.pasadas && this.fila.every(x => x.v <= d.v));
			this.paso(this.pasadas === 1 ? 'radix.empiezaUna' : 'radix.empieza', { mayor, cifras: CUANTAS[this.pasadas - 1] }, { activo: [mayor] });
		}
		this.cifra = k;
		this.paso(k === 0 ? 'pasada.primera' : 'pasada.otra', { cifra: NOMBRES[k] });
		this.fila.forEach((valor, i) => this.repartir(valor, i));
		this.recoger();
	}

	repartir(valor, i) {
		const k = this.cifra;
		const c = cifraDe(valor.v, k);
		const cubeta = this.cubetas[c];
		const anterior = cubeta.at(-1);
		cubeta.push(valor);
		this.fila[i] = null;
		this.destino = c;
		this.contar('movimientos');
		const datos = { valor, c, cifra: NOMBRES[k] };
		const marcas = { activo: [valor] };
		const pregunta = this.elegirEntre(c, [k + 1, k - 1, 0, 1].map(j => cifraDe(valor.v, Math.max(0, j))).concat(0, 1, 2));
		if (k >= largoDe(valor.v)) {
			this.paso('reparte.sinCifra', datos, marcas, anterior ? {} : pregunta);
		}
		else if (anterior) {
			this.paso('reparte.detras', { ...datos, anterior }, marcas);
		}
		else {
			this.paso('reparte.vacia', datos, marcas, i === 0 ? pregunta : {});
		}
	}

	recoger() {
		const pareja = this.cubetas.find(c => c.length > 1 && c[0].v !== c[1].v);
		const c = this.cubetas.indexOf(pareja);
		this.contar('movimientos', this.fila.length);
		this.fila = this.cubetas.flat();
		this.cubetas = cubetasVacias();
		this.destino = null;
		this.hechas++;
		if (pareja) {
			// Las dos opciones van de menor a mayor, así que la buena no está siempre en el mismo lado.
			const [a, b] = pareja[0].v < pareja[1].v ? pareja : [pareja[1], pareja[0]];
			this.paso('recoge', { c, a, b }, {}, { respuesta: { correcta: a === pareja[0] ? 0 : 1, opciones: ['{a}', '{b}'] } });
		}
		else {
			this.paso('recoge');
		}
		this.cifra = null;
		if (this.hechas === this.pasadas) {
			this.terminado = true;
			this.paso('radix.fin', { n: this.fila.length, cifras: CUANTAS[this.pasadas - 1] });
			this.contarRepetidos(this.fila);
			return;
		}
		const restos = this.fila.map(d => String(d.v % 10 ** this.hechas).padStart(this.hechas, '0'));
		this.paso('pasada.queda', { vistas: VISTAS[this.hechas - 1], restos });
	}

	describir() {
		const llenas = this.cubetas.flatMap((c, i) => (c.length ? [`en la ${i}, ${leer(c)}`] : []));
		return `${this.terminado ? 'Arreglo ordenado' : 'Arreglo'}: ${leer(this.fila)}.${llenas.length ? ` Cubetas: ${llenas.join('; ')}.` : ''}`;
	}
}

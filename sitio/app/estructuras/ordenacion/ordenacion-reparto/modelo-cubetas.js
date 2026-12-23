import { Reparto, leer, enumerar } from './modelo.js';

const TOTAL = 100;

/** Cuántas veces compararía la inserción si no hubiera cubetas. */
function comparacionesSinCubetas(datos) {
	return datos.reduce((total, d, i) => {
		const mayores = datos.slice(0, i).filter(x => x.v > d.v).length;
		// Se para al dar con uno que no es mayor, y eso también es comparar.
		return total + mayores + (mayores < i ? 1 : 0);
	}, 0);
}

/**
 * Ordenación por cubetas: cada una se queda con un tramo de valores. Después se
 * ordena cada cubeta por su cuenta y se juntan en orden.
 */
export class Cubetas extends Reparto {
	get deSalida() { return [52, 17, 94, 23, 40, 68, 35, 81]; }

	crear({ cubetas = 5 } = {}) {
		this.cuantas = cubetas;
		super.crear();
	}

	reiniciar() {
		this.cubetas = this.vacias();
		this.hechas = 0;
		// La cubeta en la que se está trabajando.
		this.destino = null;
		this.comparaciones = 0;
		this.sinCubetas = comparacionesSinCubetas(this.fila);
	}

	vacias() {
		return Array.from({ length: this.cuantas }, () => []);
	}

	get ancho() { return TOTAL / this.cuantas; }

	/** «20–39»: los valores que van a una cubeta. */
	rango(c) {
		return `${c * this.ancho}–${(c + 1) * this.ancho - 1}`;
	}

	valoresDe(tipo) {
		switch (tipo) {
			case 'repartidos': return this.valoresEntre(8, 0, TOTAL - 1);
			case 'juntos': {
				const desde = this.azar(this.cuantas) * this.ancho;
				return this.valoresEntre(6, desde, desde + this.ancho - 1);
			}
			default: {
				const tres = this.valoresEntre(3, 0, TOTAL - 1);
				return Array.from({ length: 7 }, (_, i) => (i < 3 ? tres[i] : tres[this.azar(3)]));
			}
		}
	}

	trabajar() {
		[() => this.repartirTodos(), () => this.ordenarCubetas(), () => this.juntar()][this.hechas]();
		this.hechas++;
	}

	// ---- 1. Repartir ----------------------------------------------------------------

	repartirTodos() {
		this.paso('reparto.empieza', { cuantas: this.cuantas, ancho: this.ancho, ultimo: TOTAL - 1 });
		this.fila.forEach((valor, i) => this.repartir(valor, i));
		this.destino = null;
	}

	repartir(valor, i) {
		const c = Math.floor(valor.v / this.ancho);
		this.cubetas[c].push(valor);
		this.fila[i] = null;
		this.destino = c;
		this.contar('movimientos');
		const enElBorde = c > 0 && valor.v % this.ancho === 0;
		const datos = {
			valor, v: valor.v, c, ancho: this.ancho, desde: c * this.ancho, hasta: (c + 1) * this.ancho - 1, rango: this.rango(c), anterior: c > 0 ? this.rango(c - 1) : ''
		};
		this.paso(enElBorde ? 'reparto.borde' : 'reparto.cae', datos, { activo: [valor] }, i === 0 || enElBorde ? this.preguntarRango(c) : {});
	}

	/** Las opciones son la cubeta buena y sus vecinas. */
	preguntarRango(c) {
		const desde = Math.max(0, Math.min(this.cuantas - 3, c - 1));
		const cerca = [desde, desde + 1, desde + 2];
		return { respuesta: { correcta: cerca.indexOf(c), opciones: cerca.map(x => this.rango(x)) } };
	}

	// ---- 2. Ordenar cada cubeta por dentro --------------------------------------------

	ordenarCubetas() {
		if (this.cubetas.every(c => c.length < 2)) {
			this.paso('dentro.nadie');
			return;
		}
		this.paso('dentro.empieza');
		this.cubetas.forEach((_, c) => this.ordenarCubeta(c));
		this.destino = null;
	}

	/** Inserción: cada uno va hacia delante mientras encuentre mayores. */
	ordenarCubeta(c) {
		const cubeta = this.cubetas[c];
		this.destino = c;
		for (let i = 1; i < cubeta.length; i++) {
			const valor = cubeta[i];
			let sitio = i;
			while (sitio > 0 && this.esMayor(cubeta[sitio - 1], valor)) {
				sitio--;
			}
			const adelantados = cubeta.slice(sitio, i);
			const anterior = cubeta[i - 1];
			cubeta.splice(i, 1);
			cubeta.splice(sitio, 0, valor);
			this.contar('movimientos', adelantados.length);
			this.contarInsercion(this.rango(c), valor, anterior, adelantados);
		}
	}

	esMayor(otro, valor) {
		this.contar('comparaciones');
		this.comparaciones++;
		return otro.v > valor.v;
	}

	contarInsercion(rango, valor, anterior, adelantados) {
		if (adelantados.length > 0) {
			this.paso('dentro.pasa', { rango, valor, adelantados: enumerar(adelantados) }, { activo: [valor], comparando: adelantados }, { respuesta: 0 });
			return;
		}
		const clave = anterior.v === valor.v ? 'dentro.igual' : 'dentro.queda';
		this.paso(clave, { rango, valor, anterior }, { activo: [valor], comparando: [anterior] }, { respuesta: 1 });
	}

	// ---- 3. Juntar --------------------------------------------------------------------

	juntar() {
		this.contar('movimientos', this.fila.length);
		this.fila = this.cubetas.flat();
		this.cubetas = this.vacias();
		this.terminado = true;
		this.paso('juntar');
		this.paso('cubetas.fin', { comparaciones: this.comparaciones, sinCubetas: this.sinCubetas });
		this.contarRepetidos(this.fila);
	}

	describir() {
		const llenas = this.cubetas.flatMap((datos, c) => (datos.length ? [`de ${this.rango(c)}, ${leer(datos)}`] : []));
		return `${this.terminado ? 'Arreglo ordenado' : 'Arreglo'}: ${leer(this.fila)}.${llenas.length ? ` Cubetas: ${llenas.join('; ')}.` : ''}`;
	}
}

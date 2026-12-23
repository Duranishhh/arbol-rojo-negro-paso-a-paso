import { Flujo, casillaCuenta, casillaLetra, margen } from './modelo.js';

/**
 * Space-Saving. Ninguna cuenta baja nunca: si no queda contador libre, la letra
 * que llega se queda con el más bajo y hereda su cuenta como fichas ajenas.
 */
export class SpaceSaving extends Flujo {
	crear({ contadores = 3 } = {}) {
		super.crear({ contadores });
	}

	get opciones() {
		return ['Sube el suyo', 'Ocupa uno libre', 'Le quita el suyo a otra'];
	}

	sinSitio(dato) {
		const i = this.masBajo();
		const contador = this.contadores[i];
		const minimo = contador.fichas.length;
		const empatan = this.contadores.filter(c => c.fichas.length === minimo).length > 1;
		this.paso(empatan ? 'ahorro.empate' : 'ahorro.menor', { letra: dato, otra: this.nombre(i), minimo }, { activo: [dato], borrar: [casillaLetra(i)] }, this.preguntar(2));

		const otra = { texto: contador.letra };
		contador.letra = dato.v;
		contador.fichas.forEach(f => { f.ajena = true; });
		const ficha = this.contarEn(i, dato);
		this.paso('ahorro.hereda', { letra: dato, otra, minimo, cuenta: minimo + 1 }, { activo: [dato, casillaCuenta(i)], nuevo: [ficha] }, preguntarCuenta(minimo));
	}

	/** El primero de los que tienen la cuenta más baja. */
	masBajo() {
		return this.contadores.reduce((mejor, c, i) => (c.fichas.length < this.contadores[mejor].fichas.length ? i : mejor), 0);
	}

	/** Lo que se sabe sin repasar: lo propio es seguro; lo heredado puede ser suyo o no. */
	consultar() {
		if (this.nadieDestaca()) {
			return;
		}
		const cuentas = this.ocupados.map(i => ({ ...this.contadores[i], ajenas: this.contadores[i].fichas.filter(f => f.ajena).length }));
		const veces = cuentas.map(c => margen(c.letra, c.fichas.length - c.ajenas, c.ajenas)).join('; ');
		const exactas = cuentas.every(c => c.ajenas === 0);
		const minimo = this.contadores[this.masBajo()].fichas.length;
		this.paso(exactas ? 'consultar.exactas' : 'consultar.largas', { veces, minimo }, { activo: this.ocupados.map(casillaCuenta) });
	}
}

function preguntarCuenta(minimo) {
	const cuentas = [...new Set([1, minimo, minimo + 1])];
	return { respuesta: { correcta: cuentas.indexOf(minimo + 1), opciones: cuentas.map(c => `En ${c}`) } };
}

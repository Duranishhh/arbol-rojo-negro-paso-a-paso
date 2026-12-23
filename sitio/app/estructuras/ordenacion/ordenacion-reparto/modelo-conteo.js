import { Reparto, leer } from './modelo.js';

/** El mayor valor que cabe en el dibujo: hace falta una columna por cada uno. */
export const MAYOR = 11;

/**
 * Ordenación por conteo. Se cuenta cuántas veces sale cada valor, de ahí se
 * deduce en qué posición empieza, y cada uno va directo a su sitio.
 */
export class Conteo extends Reparto {
	get deSalida() { return [3, 1, 4, 1, 0, 3, 5, 3]; }

	crear({ recorrido = 'delante' } = {}) {
		this.recorrido = recorrido;
		super.crear();
	}

	reiniciar() {
		// cuentas[v]: cuántos v hay. sitios[v]: la posición donde irá el próximo v.
		this.cuentas = null;
		this.sitios = null;
		this.salida = null;
		this.contados = 0;
		// El dato que se está tratando: { dato, sitio }. Lleva flechas en el dibujo.
		this.mirando = null;
	}

	valoresDe(tipo) {
		switch (tipo) {
			case 'azar': return this.valoresEntre(8, 0, 7);
			case 'repetidos': return this.valoresEntre(8, 0, 2);
			default: return [MAYOR, ...this.valoresEntre(3, 0, 2)];
		}
	}

	trabajar() {
		if (!this.cuentas) {
			this.contarTodos();
		}
		else if (!this.sitios) {
			this.calcularSitios();
		}
		else {
			this.colocarTodos();
		}
	}

	// ---- 1. Contar ----------------------------------------------------------------

	contarTodos() {
		const mayor = Math.max(...this.fila.map(d => d.v));
		this.cuentas = Array(mayor + 1).fill(0);
		this.paso(mayor === 0 ? 'contar.preparaUna' : 'contar.prepara', { mayor });
		for (const valor of this.fila) {
			this.cuentas[valor.v]++;
			this.contados++;
			this.contar('calculos');
			this.mirando = { dato: valor, sitio: null };
			this.paso('contar.uno', { valor, v: valor.v, cuenta: this.cuentas[valor.v] }, { activo: [valor, `cuenta[${valor.v}]`] });
		}
		this.mirando = null;
	}

	// ---- 2. Calcular dónde empieza cada valor -----------------------------------------

	calcularSitios() {
		this.sitios = Array(this.cuentas.length).fill(null);
		this.salida = Array(this.fila.length).fill(null);
		this.paso('sitios.empieza');
		let ocupadas = 0;
		for (let v = 0; v < this.cuentas.length; v++) {
			if (this.cuentas[v] === 0) {
				v = this.saltarAusentes(v, ocupadas);
				continue;
			}
			this.situar(v, ocupadas);
			ocupadas += this.cuentas[v];
		}
	}

	situar(v, antes) {
		this.sitios[v] = antes;
		this.contar('calculos');
		const marcas = { activo: [`sitio[${v}]`] };
		if (antes === 0) {
			this.paso('sitios.primero', { v }, marcas);
			return;
		}
		if (this.cuentas[v - 1] === 0) {
			// El valor de al lado no sale, así que ya se ve la respuesta en su columna.
			this.paso('sitios.hay', { v, antes }, marcas);
			return;
		}
		const anterior = this.sitios[v - 1];
		this.paso('sitios.hay', { v, antes }, marcas, this.elegirEntre(antes, [anterior, v, antes + this.cuentas[v], antes - 1]));
	}

	/** Valores seguidos que no salen ni una vez. Devuelve el último de ellos. */
	saltarAusentes(desde, ocupadas) {
		let hasta = desde;
		while (this.cuentas[hasta + 1] === 0) {
			hasta++;
		}
		const huecos = [];
		for (let v = desde; v <= hasta; v++) {
			this.sitios[v] = ocupadas;
			this.contar('calculos');
			huecos.push(`sitio[${v}]`);
		}
		this.paso(desde === hasta ? 'sitios.nadie' : 'sitios.nadieVarios', { desde, hasta, ocupadas }, { activo: huecos });
		return hasta;
	}

	// ---- 3. Colocar -----------------------------------------------------------------

	colocarTodos() {
		const orden = [...this.fila.keys()];
		if (this.recorrido === 'atras') {
			orden.reverse();
		}
		orden.forEach((i, k) => this.colocar(i, k === 0));
		this.terminado = true;
		this.paso('conteo.fin', { n: this.salida.length, cuentas: this.cuentas.length });
		this.contarRepetidos(this.salida);
	}

	colocar(i, esElPrimero) {
		const valor = this.fila[i];
		const { v } = valor;
		const sitio = this.sitios[v];
		if (esElPrimero) {
			this.mirando = { dato: valor, sitio };
			this.paso(`colocar.${this.recorrido}`, { valor, v, sitio }, { activo: [valor, `sitio[${v}]`] });
			this.mirando = null;
		}
		this.salida[sitio] = valor;
		this.fila[i] = null;
		this.sitios[v]++;
		this.contar('movimientos');
		const quedan = this.fila.some(d => d?.v === v);
		const pregunta = esElPrimero ? {} : this.elegirEntre(sitio, [sitio - 1, v, sitio + 1].filter(p => p >= 0 && p < this.salida.length));
		this.paso(quedan ? 'colocar.pone' : 'colocar.completa', { valor, v, sitio, proximo: sitio + 1 }, { activo: [valor, `sitio[${v}]`] }, pregunta);
	}

	describir() {
		if (this.terminado) {
			return `Salida ordenada: ${leer(this.salida ?? this.fila)}.`;
		}
		const cuentas = this.cuentas ? ` Cuentas, del 0 en adelante: ${this.cuentas.join(', ')}.` : '';
		const sitios = this.sitios ? ` Próximo sitio de cada valor: ${this.sitios.map(s => s ?? 'sin calcular').join(', ')}.` : '';
		const salida = this.salida ? ` Salida: ${leer(this.salida)}.` : '';
		return `Entrada: ${leer(this.fila)}.${cuentas}${sitios}${salida}`;
	}
}

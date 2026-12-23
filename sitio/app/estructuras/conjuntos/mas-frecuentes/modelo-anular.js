import { Flujo, casillaCuenta, margen } from './modelo.js';

/**
 * Misra-Gries. Si llega una letra y no queda contador, se anula con una de cada
 * contador: todos bajan 1. En cada grupo anulado hay solo letras distintas.
 */
export class MisraGries extends Flujo {
	crear({ contadores = 2 } = {}) {
		super.crear({ contadores });
		this.grupos = [];
	}

	/** En cada grupo van una de cada contador y la que llega. */
	get partes() {
		return this.contadores.length + 1;
	}

	get opciones() {
		return ['Sube el suyo', 'Ocupa uno libre', 'Bajan todos'];
	}

	sinSitio(dato) {
		const grupo = this.anular(dato);
		this.paso('misra.anula', { letra: dato, partes: this.partes, n: this.pasadas, caben: Math.floor(this.limite) }, { activo: [dato], borrar: [grupo] }, this.preguntar(2));
		const aCero = this.ocupados.filter(i => this.contadores[i].fichas.length === 0);
		if (aCero.length > 0) {
			const letras = aCero.map(i => ({ texto: this.contadores[i].letra }));
			aCero.forEach(i => { this.contadores[i].letra = null; });
			this.paso(aCero.length === 1 ? 'misra.libera' : 'misra.liberaVarios', { letra: dato, letras }, { activo: aCero.map(casillaCuenta) });
		}
	}

	/** La que llega y una ficha de cada contador se van juntas. */
	anular(dato) {
		const grupo = { id: this.id('g'), fichas: [...this.contadores.map(c => c.fichas.pop()), this.copia(dato)] };
		this.grupos.push(grupo);
		this.pasadas++;
		return grupo;
	}

	/** Lo que se sabe sin repasar: cada grupo anulado se llevó, como mucho, una de cada letra. */
	consultar() {
		if (this.nadieDestaca()) {
			return;
		}
		const perdidas = this.grupos.length;
		const veces = this.ocupados.map(i => margen(this.contadores[i].letra, this.contadores[i].fichas.length, perdidas)).join('; ');
		this.paso(perdidas === 0 ? 'consultar.exactas' : 'consultar.cortas', { veces, perdidas }, { activo: this.ocupados.map(casillaCuenta) });
	}
}

/** Boyer-Moore: lo mismo con un solo contador. Las letras se anulan entonces de dos en dos. */
export class Mayoria extends MisraGries {
	crear() {
		super.crear({ contadores: 1 });
	}

	get opciones() {
		return ['La candidata suma 1', 'Pasa a ser la candidata', 'Se anula con una de la candidata'];
	}

	clave(que) {
		return `mayoria.${que}`;
	}

	sinSitio(dato) {
		const [candidata] = this.contadores;
		const rival = { texto: candidata.letra };
		const grupo = this.anular(dato);
		const cuenta = candidata.fichas.length;
		if (cuenta === 0) {
			candidata.letra = null;
		}
		this.paso(cuenta === 0 ? 'mayoria.empate' : 'mayoria.anula', { letra: dato, rival, cuenta }, { activo: [dato], borrar: [grupo] }, this.preguntar(2));
	}

	consultar() {
		if (!this.nadieDestaca()) {
			this.paso('consultar.mayoria', { letra: this.nombre(0) }, { activo: [this.nombre(0)] });
		}
	}

	get claves() {
		return { nadie: 'mayoria.nadie', empieza: 'comprobar.candidata', pasa: 'comprobar.mayoria', noPasa: 'comprobar.sinMayoria' };
	}

	/** Solo había una candidata: al repasarla ya está todo dicho. */
	acabarRepaso() {}

	describirContadores() {
		const [{ letra, fichas }] = this.contadores;
		return letra === null ? 'Nadie va por delante.' : `La candidata es la ${letra}, con ${fichas.length} a su favor.`;
	}
}

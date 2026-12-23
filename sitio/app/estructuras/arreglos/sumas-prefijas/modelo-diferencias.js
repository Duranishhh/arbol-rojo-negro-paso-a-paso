import { Modelo } from '../../../nucleo/modelo.js';
import { conSigno } from './cuentas.js';

const INICIALES = [12, 12, 15, 15, 15, 10, 10, 14];

/**
 * El arreglo de diferencias: cada casilla de abajo dice cuánto cambia un valor
 * respecto al anterior. Sumar lo mismo a un tramo solo toca sus dos bordes.
 *
 * Los valores de arriba no se cambian en el momento. Los que están sin poner al
 * día llevan «viejo», y «reales» dice cuánto tendrían que valer.
 */
export class Diferencias extends Modelo {
	crear() {
		this.valores = INICIALES.map(v => this.dato(v));
		this.reales = [...INICIALES];
		this.diferencias = INICIALES.map((v, i) => this.dato(i === 0 ? v : v - INICIALES[i - 1]));
		this.corchetes = [];
		// Sumas a tramos hechas desde la última puesta al día.
		this.pendientes = 0;
	}

	// ---- Construir --------------------------------------------------------------------

	construir({ valores }) {
		this.valores = valores.map(v => this.dato(v));
		this.reales = [...valores];
		this.diferencias = Array(valores.length).fill(null);
		this.pendientes = 0;
		this.paso('dif.copia', {}, { activo: this.valores.map((_, i) => `raya${i}`) });
		this.diferencias[0] = this.copia(this.valores[0]);
		this.paso('dif.primera', { valor: this.valores[0] }, { nuevo: [this.diferencias[0]], comparando: [this.valores[0]] });
		for (let i = 1; i < valores.length; i++) {
			if (i > 2 && valores.length - i > 1) {
				this.restarResto(i);
				return;
			}
			this.restar(i);
			const [anterior, valor, diferencia] = [this.valores[i - 1], this.valores[i], this.diferencias[i]];
			this.paso('dif.resta', { anterior, valor, posicion: i, cambio: { texto: conSigno(diferencia.v), id: diferencia.id } }, { nuevo: [diferencia], comparando: [anterior, valor] });
		}
	}

	restar(i) {
		this.diferencias[i] = this.dato(this.valores[i].v - this.valores[i - 1].v);
		this.contar('calculos');
	}

	restarResto(desde) {
		for (let i = desde; i < this.valores.length; i++) {
			this.restar(i);
		}
		this.paso('dif.resto', { primera: desde, ultima: this.valores.length - 1 }, { nuevo: this.diferencias.slice(desde) });
	}

	// ---- Sumar a un tramo ---------------------------------------------------------------

	sumarTramo({ valor, desde, hasta }) {
		[desde, hasta] = [Math.min(desde, hasta), Math.max(desde, hasta)];
		if (valor === 0) {
			this.paso('tramo.cero');
			return;
		}
		const datos = { cambio: conSigno(valor), contrario: conSigno(-valor), desde, hasta, salida: hasta + 1 };
		this.corchetes = [{ id: 'tramo', desde, hasta, texto: conSigno(valor), piso: 0 }];
		this.paso(desde === hasta ? 'tramo.pideUno' : 'tramo.pide', datos, { activo: this.valores.slice(desde, hasta + 1) });

		for (let i = desde; i <= hasta; i++) {
			this.reales[i] += valor;
			this.valores[i] = { ...this.valores[i], viejo: true };
		}
		this.pendientes++;
		this.apuntar(desde, valor);
		this.paso('tramo.entra', { ...datos, queda: this.conId(desde) }, { activo: [this.diferencias[desde], `raya${desde}`] }, desde < hasta && hasta < this.valores.length - 1 ? { respuesta: 1 } : {});

		if (hasta === this.valores.length - 1) {
			this.paso('tramo.sinSalida', datos);
		}
		else {
			this.apuntar(hasta + 1, -valor);
			this.paso('tramo.sale', { ...datos, queda: this.conId(hasta + 1) }, { activo: [this.diferencias[hasta + 1], `raya${hasta + 1}`] });
		}
		this.corchetes = [];
	}

	apuntar(i, cambio) {
		const { id, v } = this.diferencias[i];
		this.diferencias[i] = { id, v: v + cambio };
		this.contar('cambios');
	}

	/** Una diferencia, con su signo y enlazada con el dibujo. */
	conId(i) {
		const { id, v } = this.diferencias[i];
		return { texto: i === 0 ? String(v).replace('-', '−') : conSigno(v), id };
	}

	// ---- Volver a tener los valores ------------------------------------------------------

	reconstruir() {
		const viejos = this.valores.flatMap((d, i) => (d.viejo ? [i] : []));
		if (viejos.length === 0) {
			this.paso('reconstruir.nada');
			return;
		}
		const [primero, ultimo] = [viejos[0], viejos.at(-1)];
		const n = this.valores.length;
		this.contar('calculos', primero);
		this.paso(primero === 0 ? 'reconstruir.inicio' : 'reconstruir.igual', { anterior: primero - 1 }, { visitado: this.valores.slice(0, primero) });
		for (let i = primero; i <= ultimo; i++) {
			this.ponerAlDia(i, i === primero);
		}
		if (ultimo < n - 1) {
			this.contar('calculos', n - 1 - ultimo);
			this.paso('reconstruir.resto', { siguiente: ultimo + 1 }, { visitado: this.valores });
		}
		this.paso('reconstruir.fin', { pendientes: this.pendientes }, { encontrado: this.valores });
		this.pendientes = 0;
	}

	ponerAlDia(i, preguntar) {
		const viejo = this.valores[i].v;
		const diferencia = this.diferencias[i];
		const anterior = i === 0 ? null : this.valores[i - 1];
		const valor = this.dato((anterior?.v ?? 0) + diferencia.v);
		this.valores[i] = valor;
		this.contar('calculos');
		const marcas = { nuevo: [valor], comparando: [diferencia, anterior], visitado: this.valores.slice(0, Math.max(0, i - 1)) };
		if (i === 0) {
			this.paso('reconstruir.primero', { valor }, marcas);
			return;
		}
		const signo = diferencia.v < 0 ? '−' : '+';
		const datos = { anterior, signo, diferencia: { texto: Math.abs(diferencia.v), id: diferencia.id }, valor, posicion: i };
		this.paso(diferencia.v === 0 ? 'reconstruir.mismo' : 'reconstruir.suma', datos, marcas, preguntar && diferencia.v !== 0 ? this.opcionesDeValor(valor.v, viejo, diferencia.v) : {});
	}

	/** La buena entre dos despistes: dejarlo como estaba, o quedarse solo con la diferencia. */
	opcionesDeValor(buena, viejo, diferencia) {
		const posibles = [...new Set([buena, viejo, diferencia])].sort((a, b) => a - b);
		return posibles.length < 2 ? {} : { respuesta: { correcta: posibles.indexOf(buena), opciones: posibles.map(v => String(v).replace('-', '−')) } };
	}

	/** Sin reconstruir, un solo valor obliga a acumular todas las de delante. */
	leer({ posicion }) {
		if (this.pendientes === 0) {
			this.contar('accesos');
			this.paso('leer.alDia', { posicion, valor: this.valores[posicion] }, { encontrado: [this.valores[posicion]] });
			return;
		}
		const hasta = this.diferencias.slice(0, posicion + 1);
		const corchete = { id: 'leido', desde: posicion, hasta: posicion, texto: '?', piso: 0 };
		this.corchetes = [corchete];
		this.paso('leer.pide', { posicion }, { activo: hasta });
		this.contar('accesos', hasta.length);
		const total = hasta.reduce((s, d) => s + d.v, 0);
		corchete.texto = total;
		if (posicion === 0) {
			this.paso('leer.primera', { valor: hasta[0] }, { encontrado: [hasta[0]] });
			this.corchetes = [];
			return;
		}
		const cuenta = hasta.map((d, i) => (i === 0 ? String(d.v).replace('-', '−') : `${d.v < 0 ? '−' : '+'} ${Math.abs(d.v)}`)).join(' ');
		this.paso('leer.total', { posicion, cuenta, total, miradas: hasta.length }, { visitado: hasta });
		this.corchetes = [];
	}

	describir() {
		const lista = datos => datos.map(d => d?.v ?? 'sin calcular').join(', ');
		return `Diferencias: ${lista(this.diferencias)}. ${this.valores.some(d => d.viejo) ? 'Valores, algunos sin poner al día' : 'Valores'}: ${lista(this.valores)}.`;
	}
}

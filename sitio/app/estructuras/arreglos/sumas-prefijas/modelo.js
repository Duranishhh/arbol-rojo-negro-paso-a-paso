import { Modelo } from '../../../nucleo/modelo.js';
import { trasSigno } from './cuentas.js';

const INICIALES = [12, 9, 15, 10, 20, 11, 30, 13];

/**
 * Un arreglo y, debajo, sus sumas acumuladas. La casilla i de abajo guarda la
 * suma de los i primeros valores, así que hay una más que valores: la 0 vale 0.
 */
export class SumasPrefijas extends Modelo {
	crear() {
		this.valores = INICIALES.map(v => this.dato(v));
		this.sumas = [this.dato(0)];
		this.valores.forEach((d, i) => { this.sumas[i + 1] = this.dato(this.sumas[i].v + d.v); });
		this.recoger();
	}

	/** Quita del dibujo lo que solo hace falta durante una operación. */
	recoger() {
		// Corchetes sobre los valores: [{ id, desde, hasta, texto, piso }].
		this.corchetes = [];
		// La resta, con los números sacados de las casillas.
		this.operacion = null;
	}

	// ---- Construir ----------------------------------------------------------------

	construir({ valores }) {
		this.valores = valores.map(v => this.dato(v));
		this.sumas = Array(valores.length + 1).fill(null);
		this.paso('construir.copia', { casillas: this.sumas.length }, { activo: this.sumas.map((_, i) => `raya${i}`) });
		this.sumas[0] = this.dato(0);
		this.paso('construir.cero', {}, { nuevo: [this.sumas[0]] });
		this.acumular(0, 3);
		this.paso('construir.fin', { total: this.sumas.at(-1) }, { encontrado: [this.sumas.at(-1)] });
	}

	/** Rellena las sumas desde un valor. Las primeras, de una en una; el resto, de golpe. */
	acumular(desde, sueltas) {
		const n = this.valores.length;
		for (let i = desde; i < n; i++) {
			if (i - desde >= sueltas && n - i > 1) {
				this.acumularResto(i);
				return;
			}
			this.sumarCasilla(i);
			const [anterior, valor, suma] = [this.sumas[i], this.valores[i], this.sumas[i + 1]];
			this.paso('acumular.suma', { anterior, valor, sumando: trasSigno(valor), suma, casilla: i + 1 }, { nuevo: [suma], comparando: [anterior, valor] }, i === 2 && desde === 0 ? this.opcionesDeSuma(i) : {});
		}
	}

	acumularResto(desde) {
		for (let i = desde; i < this.valores.length; i++) {
			this.sumarCasilla(i);
		}
		this.paso('acumular.resto', { primera: desde + 1, ultima: this.valores.length }, { nuevo: this.sumas.slice(desde + 1) });
	}

	sumarCasilla(i) {
		const suma = this.copia(this.sumas[i]);
		suma.v += this.valores[i].v;
		this.sumas[i + 1] = suma;
		this.contar('calculos');
	}

	/** La buena entre dos despistes: copiar el valor, o sumar solo los dos últimos. */
	opcionesDeSuma(i) {
		const buena = this.sumas[i + 1].v;
		const posibles = [...new Set([buena, this.valores[i].v, this.valores[i].v + this.valores[i - 1].v])].sort((a, b) => a - b);
		return posibles.length < 2 ? {} : { respuesta: { correcta: posibles.indexOf(buena), opciones: posibles.map(v => String(v).replace('-', '−')) } };
	}

	// ---- Sumar un tramo -------------------------------------------------------------

	sumar({ desde, hasta }) {
		[desde, hasta] = [Math.min(desde, hasta), Math.max(desde, hasta)];
		const dentro = this.valores.slice(desde, hasta + 1);
		const [antes, final] = [this.sumas[desde], this.sumas[hasta + 1]];
		const datos = { desde, hasta, antes, final, siguiente: hasta + 1, delante: desde - 1 };
		const partes = [{ signo: '', dato: null, pie: 'todo hasta ahí' }, { signo: '−', dato: null, pie: 'lo de delante' }];
		this.operacion = { partes, total: null, pie: 'el tramo' };
		const tramo = { id: 'tramo', desde, hasta, texto: '?', piso: 0 };
		this.corchetes = [tramo];
		this.paso(desde === hasta ? 'sumar.pideUno' : 'sumar.pide', datos, { activo: dentro });

		partes[0].dato = this.copia(final);
		this.corchetes.push({ id: 'todo', desde: 0, hasta, texto: final.v, piso: 1 });
		this.contar('accesos');
		this.paso('sumar.hasta', { ...datos, corta: this.sumas[hasta] }, { activo: [final, `raya${hasta + 1}`] }, { respuesta: 1 });

		partes[1].dato = this.copia(antes);
		this.contar('accesos');
		if (desde === 0) {
			this.paso('sumar.desdeCero', datos, { activo: [antes, 'raya0'] });
		}
		else {
			this.corchetes.push({ id: 'sobra', desde: 0, hasta: desde - 1, texto: antes.v, piso: 0 });
			this.paso('sumar.desde', datos, { activo: [antes, `raya${desde}`], descartado: this.valores.slice(0, desde) });
		}

		this.operacion.total = this.dato(final.v - antes.v);
		tramo.texto = final.v - antes.v;
		this.contar('calculos');
		this.paso('sumar.resta', { ...datos, resta: trasSigno(antes), total: this.operacion.total }, { solucion: [...dentro, this.operacion.total] });
		this.recoger();
	}

	// ---- Cambiar un valor --------------------------------------------------------------

	cambiar({ valor, posicion }) {
		const viejo = this.valores[posicion];
		if (viejo.v === valor) {
			this.paso('cambiar.igual', { valor: viejo, posicion }, { activo: [viejo] });
			return;
		}
		const nuevo = this.dato(valor);
		this.valores[posicion] = nuevo;
		const cuantas = this.valores.length - posicion;
		// Con el último valor no se pregunta: la de al lado y todas las de su derecha son la misma.
		this.paso('cambiar.valor', { valor: nuevo, viejo: { texto: viejo.v }, posicion, cuantas }, { nuevo: [nuevo], error: this.sumas.slice(posicion + 1) }, cuantas > 1 ? { respuesta: 1 } : {});
		this.acumular(posicion, 1);
		this.paso('cambiar.fin', { cuantas }, { encontrado: this.sumas.slice(posicion + 1) });
	}

	describir() {
		return `Valores: ${this.valores.map(d => d.v).join(', ')}. Sumas: ${this.sumas.map(d => d?.v ?? 'sin calcular').join(', ')}.`;
	}
}

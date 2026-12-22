import { Modelo } from '../../../nucleo/modelo.js';

export const MAX_PROCESOS = 5;
export const MAX_DURACION = 8;
export const INSTANTES = 24;

/** «1 instante», «3 instantes». */
const instantes = n => `${n} ${n === 1 ? 'instante' : 'instantes'}`;

/**
 * Reparto por turnos («round robin»). Cada proceso lleva sus trozos de trabajo,
 * uno por instante. Al usar el procesador, los trozos pasan a la línea de tiempo.
 */
export class Turnos extends Modelo {
	crear({ turno = 2 } = {}) {
		this.turno = turno;
		this.procesos = [];
		this.cola = [];
		this.enProcesador = null;
		// Un elemento por instante transcurrido: { trozo, proceso }.
		this.linea = [];
		// Dónde empieza en la línea lo que se acaba de usar.
		this.recienteDesde = null;
	}

	get reloj() {
		return this.linea.length;
	}

	// ---- Llegar -----------------------------------------------------------------

	anadir({ valor: duracion }) {
		this.recienteDesde = null;
		if (this.procesos.length === MAX_PROCESOS) {
			this.paso('anadir.tope', { maximo: MAX_PROCESOS });
			return;
		}
		const libres = INSTANTES - this.procesos.reduce((suma, p) => suma + p.duracion, 0);
		if (libres === 0) {
			this.paso('anadir.completa', { total: INSTANTES });
			return;
		}
		if (duracion > libres) {
			this.paso('anadir.noCabe', { cuanto: instantes(duracion), total: INSTANTES, libres });
			return;
		}
		const proceso = {
			id: this.id('p'), v: `P${this.procesos.length + 1}`, duracion, llegada: this.reloj, fin: null,
			trozos: Array.from({ length: duracion }, () => this.id('t'))
		};
		const ultimo = this.cola.at(-1);
		this.procesos.push(proceso);
		this.cola.push(proceso);
		this.paso(ultimo ? 'anadir.final' : 'anadir.primero', { proceso, cuanto: instantes(duracion), ultimo }, { nuevo: [proceso] });
	}

	// ---- Dar un turno -----------------------------------------------------------

	darTurno() {
		this.recienteDesde = null;
		if (this.cola.length === 0) {
			this.paso('nadie');
			return;
		}
		this.entrar();
		this.usarContandolo();
		this.salir();
	}

	entrar() {
		const proceso = this.cola.shift();
		this.enProcesador = proceso;
		// La duda razonable: ¿no sería mejor atender antes al que menos pide?
		const minimo = Math.min(...this.cola.map(p => p.trozos.length));
		const corto = minimo < proceso.trozos.length && this.cola.find(p => p.trozos.length === minimo);
		this.paso('turno.entra', { proceso, ...(corto && { corto }) }, { activo: [proceso] }, corto ? { respuesta: 0 } : {});
	}

	usarContandolo() {
		const proceso = this.enProcesador;
		const falta = proceso.trozos.length;
		const usados = this.usar(proceso);
		const datos = { proceso, cuanto: instantes(usados), resto: instantes(falta - usados), turno: this.turno, falta };
		const marcas = { activo: [proceso, 'reciente'] };
		if (falta > this.turno) {
			this.paso('turno.entero', datos, marcas, { respuesta: 0 });
		}
		else if (falta === this.turno) {
			this.paso('turno.justo', datos, marcas);
		}
		else {
			this.paso('turno.corto', datos, marcas, { respuesta: 1 });
		}
	}

	salir() {
		const proceso = this.enProcesador;
		const ultimo = this.cola.at(-1);
		this.enProcesador = null;
		this.recienteDesde = null;
		if (this.volverOTerminar(proceso)) {
			this.paso('turno.termina', { proceso: this.nombrar(proceso), fin: proceso.fin, espera: instantes(this.espera(proceso)) }, { encontrado: [`${proceso.id}.fila`] });
		}
		else if (ultimo) {
			this.paso('turno.vuelve', { proceso, ultimo }, { activo: [proceso, 'vuelta'] }, { respuesta: 2 });
		}
		else {
			this.paso('turno.solo', { proceso }, { activo: [proceso, 'vuelta'] });
		}
	}

	// ---- Las piezas de un turno -------------------------------------------------

	/** Gasta un turno, o menos si le falta menos. Devuelve cuántos instantes ha usado. */
	usar(proceso) {
		const usados = Math.min(this.turno, proceso.trozos.length);
		if (this.linea.length > 0 && this.linea.at(-1).proceso !== proceso) {
			this.contar('cambios');
		}
		this.contar('instantes', usados);
		this.recienteDesde = this.reloj;
		for (const trozo of proceso.trozos.splice(-usados)) {
			this.linea.push({ trozo, proceso });
		}
		return usados;
	}

	/** Si le queda trabajo, vuelve al final de la cola. Devuelve si ha terminado. */
	volverOTerminar(proceso) {
		if (proceso.trozos.length > 0) {
			this.cola.push(proceso);
			return false;
		}
		proceso.fin = this.reloj;
		return true;
	}

	/** Quien termina ya no está en la cola: su nombre se enlaza con su fila. */
	nombrar(proceso) {
		return { texto: proceso.v, id: `${proceso.id}.fila` };
	}

	espera(proceso) {
		return proceso.fin - proceso.llegada - proceso.duracion;
	}

	// ---- Hasta el final ---------------------------------------------------------

	/** Cada turno se cuenta en un solo paso: por dentro ya se vio en darTurno(). */
	ejecutar() {
		this.recienteDesde = null;
		if (this.cola.length === 0) {
			this.paso('nadie');
			return;
		}
		while (this.cola.length > 0) {
			const proceso = this.cola.shift();
			const cuanto = instantes(this.usar(proceso));
			if (this.volverOTerminar(proceso)) {
				this.paso('ejecutar.termina', { proceso: this.nombrar(proceso), cuanto, fin: proceso.fin }, { activo: ['reciente'], encontrado: [`${proceso.id}.fila`] });
			}
			else {
				this.paso('ejecutar.vuelve', { proceso, cuanto, resto: instantes(proceso.trozos.length) }, { activo: [proceso, 'reciente'] });
			}
		}
		this.recienteDesde = null;
		this.paso('ejecutar.fin', this.resumen());
	}

	/** Lo que se mira para saber si un reparto ha sido bueno. */
	resumen() {
		const media = lista => lista.reduce((a, b) => a + b, 0) / lista.length;
		return {
			fin: this.reloj,
			espera: media(this.procesos.map(p => this.espera(p))),
			estreno: media(this.procesos.map(p => this.linea.findIndex(c => c.proceso === p) - p.llegada)),
			cambios: this.linea.filter((c, i) => i > 0 && c.proceso !== this.linea[i - 1].proceso).length
		};
	}

	vaciar() {
		this.crear({ turno: this.turno });
		this.paso('vaciar');
	}

	describir() {
		const reloj = `El reloj marca ${this.reloj}.`;
		if (this.procesos.length === 0) {
			return `${reloj} No hay procesos.`;
		}
		const dentro = this.enProcesador ? ` En el procesador: ${this.enProcesador.v}.` : '';
		const cola = this.cola.length > 0 ? ` En la cola: ${this.cola.map(p => `${p.v} (necesita ${p.trozos.length})`).join(', ')}.` : ' La cola está vacía.';
		const hechos = this.procesos.filter(p => p.fin !== null).map(p => p.v);
		return reloj + dentro + cola + (hechos.length > 0 ? ` Han terminado: ${hechos.join(', ')}.` : '');
	}
}

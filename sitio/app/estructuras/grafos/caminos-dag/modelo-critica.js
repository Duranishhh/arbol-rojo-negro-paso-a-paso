import { GrafoEnOrden, escribirCiclo } from './orden.js';
import { PROYECTOS } from './grafos.js';

export const MAX_DIAS = 20;

/**
 * Ruta crítica: cada vértice es una tarea con sus días y cada flecha dice que una
 * tarea no puede empezar hasta que otra acabe.
 */
export class RutaCritica extends GrafoEnOrden {
	static ejemplos = PROYECTOS;

	crear({ ejemplo = 'obra' } = {}) {
		// Una tarea añadida a mano no aparece aquí y dura un día.
		this.dias = { ...PROYECTOS[ejemplo].dias };
		super.crear({ ejemplo });
	}

	limpiar() {
		this.orden = [];
		// Días de comienzo: lo más pronto posible y lo más tarde sin mover el final.
		this.pronto = {};
		this.tarde = {};
		// Cuándo empieza cada tarea en el diagrama: lo más pronto, salvo con un retraso.
		this.empieza = {};
		this.total = null;
		// Hasta qué día llega el diagrama. Se fija al empezar para que no cambie de escala.
		this.horizonte = null;
		this.conHolgura = false;
		this.criticas = [];
		this.completo = false;
	}

	/** Lo que el grafo cuenta de vértices y flechas, aquí se dice de tareas y requisitos. */
	paso(clave, ...resto) {
		super.paso(clave.replace('grafo.', 'tareas.'), ...resto);
	}

	// ---- Consultas ------------------------------------------------------------

	dura(id) { return this.dias[id] ?? 1; }

	/** Último día de una tarea según el diagrama. */
	fin(id) { return this.empieza[id] + this.dura(id); }

	holgura(id) { return this.tarde[id] - this.pronto[id]; }

	siguientes(id) { return this.salientes(id).map(n => n.vertice); }

	/** Flechas por las que se transmite un retraso: entre críticas y sin días de espera. */
	get flechasCriticas() {
		return this.aristas.filter(e => this.criticas.includes(e.de) && this.criticas.includes(e.a) && this.pronto[e.de] + this.dura(e.de) === this.pronto[e.a]);
	}

	/** Todas las rutas de tareas críticas, de la que empieza el día 0 a la que acaba el último. */
	rutasCriticas() {
		const flechas = this.flechasCriticas;
		const seguir = ruta => {
			const salen = flechas.filter(e => e.de === ruta.at(-1));
			return salen.length === 0 ? [ruta] : salen.flatMap(e => seguir([...ruta, e.a]));
		};
		return this.criticas.filter(id => this.pronto[id] === 0).flatMap(id => seguir([id]));
	}

	// ---- Operaciones ----------------------------------------------------------

	calcular() {
		this.limpiar();
		if (this.vertices.length === 0) {
			this.paso('sinTareas');
			return;
		}
		if (!this.ordenar()) {
			return;
		}
		this.horizonte = redondear(this.diasHasta(this.orden));
		this.paso('orden.tareas', { orden: this.orden.map(id => this.vertice(id)) });
		this.orden.forEach(id => this.empezarPronto(this.vertice(id)));
		this.medirProyecto();
		this.contarPaso('tarde.empieza');
		[...this.orden].reverse().forEach(id => this.empezarTarde(this.vertice(id)));
		this.buscarCriticas();
	}

	cambiarDuracion({ tarea, dias }) {
		const v = this.vertice(tarea);
		if (!v) {
			this.paso('tareas.noEsta', { vertice: tarea });
			return;
		}
		const antes = this.dura(tarea);
		if (antes === dias) {
			this.contarPaso('duracion.igual', { tarea: v, dias }, { activo: [v] });
			return;
		}
		const clave = this.completo ? 'duracion.cambia' : 'duracion.cambiaSinPlan';
		this.limpiar();
		this.dias[tarea] = dias;
		this.paso(clave, { tarea: v, antes, dias }, { activo: [v] });
	}

	/** Con el plan hecho, ¿qué pasa si una tarea empieza unos días más tarde? */
	retrasar({ tarea, dias }) {
		const v = this.vertice(tarea);
		if (!v) {
			this.paso('tareas.noEsta', { vertice: tarea });
			return;
		}
		if (!this.completo) {
			this.paso('retraso.sinPlan', { tarea: v });
			return;
		}
		this.quitarRetraso();
		this.empieza[tarea] += dias;
		this.horizonte = redondear(this.total + dias);
		const datos = { tarea: v, antes: this.pronto[tarea], dia: this.empieza[tarea], dias, holgura: this.holgura(tarea) };
		this.contarPaso('retraso.empieza', datos, { activo: [v, barra(tarea)] });
		const movidas = this.arrastrarLasSiguientes(tarea);
		const nuevo = Math.max(...this.orden.map(id => this.fin(id)));
		this.contarPaso(nuevo > this.total ? 'retraso.alarga' : 'retraso.cabe', { ...datos, total: this.total, nuevo },
			nuevo > this.total ? { error: this.orden.filter(id => this.fin(id) > this.total).map(barra) } : {}, movidas === 0 ? { respuesta: 1 } : {});
	}

	/** Cada retraso se prueba sobre el plan original, no encima del anterior. */
	quitarRetraso() {
		if (this.orden.some(id => this.empieza[id] !== this.pronto[id])) {
			this.empieza = { ...this.pronto };
			this.horizonte = redondear(this.total);
			this.contarPaso('retraso.deshace');
		}
	}

	quitarVertice({ vertice }) {
		super.quitarVertice({ vertice });
		delete this.dias[vertice];
	}

	// ---- Las partes del cálculo -----------------------------------------------

	/** El orden topológico, de una vez: cómo se saca se ve en las otras variantes. */
	ordenar() {
		for (let v = this.siguienteLibre(); v; v = this.siguienteLibre()) {
			this.orden.push(v.id);
		}
		if (this.orden.length < this.vertices.length) {
			const ciclo = this.buscarCiclo();
			this.orden = [];
			this.paso('orden.imposible', { ciclo: escribirCiclo(ciclo) }, { error: [...ciclo, ...this.flechasDe(ciclo)] });
			return false;
		}
		return true;
	}

	/** Cuándo acaba la última de estas tareas, sin contar nada. */
	diasHasta(orden) {
		const fines = {};
		orden.forEach(id => { fines[id] = Math.max(0, ...this.previos(id).map(p => fines[p.id])) + this.dura(id); });
		return Math.max(...Object.values(fines));
	}

	/** Hacia delante: una tarea empieza cuando acaba la última de las que necesita. */
	empezarPronto(v) {
		const previas = this.previos(v.id);
		const fines = previas.map(p => this.fin(p.id));
		const dia = Math.max(0, ...fines);
		this.pronto[v.id] = this.empieza[v.id] = dia;
		this.contar('calculos');
		const datos = {
			tarea: v, dura: this.dura(v.id), dia, fin: dia + this.dura(v.id), previas,
			ultimas: previas.filter(p => this.fin(p.id) === dia), listado: previas.map(p => `${p.v} (acaba el ${this.fin(p.id)})`)
		};
		datos.n = datos.ultimas.length;
		const clave = previas.length === 0 ? 'pronto.libre' : previas.length === 1 ? 'pronto.una' : 'pronto.varias';
		const suma = fines.reduce((s, f) => s + f, 0);
		this.contarPaso(clave, { ...datos, ...opcionesDeDia([Math.min(...fines), dia, suma]) },
			{ activo: [v], comparando: previas.map(p => barra(p.id)), nuevo: [barra(v.id), `pronto.${v.id}`] }, previas.length > 1 ? preguntarDia([Math.min(...fines), dia, suma], dia) : {});
	}

	medirProyecto() {
		this.total = Math.max(...this.orden.map(id => this.fin(id)));
		const ultimas = this.orden.filter(id => this.fin(id) === this.total);
		this.contarPaso('total', { total: this.total, n: ultimas.length, ultimas: ultimas.map(id => this.vertice(id)) }, { encontrado: ultimas.map(barra) });
	}

	/** Hacia atrás: hay que acabar antes de que empiece la primera de las que esperan. */
	empezarTarde(v) {
		const siguientes = this.siguientes(v.id);
		const comienzos = siguientes.map(s => this.tarde[s.id]);
		const limite = Math.min(this.total, ...comienzos);
		this.tarde[v.id] = limite - this.dura(v.id);
		this.contar('calculos');
		const datos = {
			tarea: v, dura: this.dura(v.id), total: this.total, limite, dia: this.tarde[v.id], siguientes,
			primeras: siguientes.filter(s => this.tarde[s.id] === limite), listado: siguientes.map(s => `${s.v} (como tarde, el ${this.tarde[s.id]})`)
		};
		const clave = siguientes.length === 0 ? 'tarde.final' : siguientes.length === 1 ? 'tarde.una' : 'tarde.varias';
		const dias = [limite, Math.max(...comienzos), this.total];
		const hayDuda = siguientes.length > 1 && new Set(dias).size > 1;
		this.contarPaso(clave, { ...datos, ...opcionesDeDia(dias) },
			{ activo: [v], comparando: siguientes.map(s => `tarde.${s.id}`), nuevo: [`tarde.${v.id}`] }, hayDuda ? preguntarDia(dias, limite) : {});
	}

	buscarCriticas() {
		this.conHolgura = true;
		this.contarPaso('holgura', {}, { nuevo: this.orden.map(id => `holgura.${id}`) });
		this.criticas = this.orden.filter(id => this.holgura(id) === 0);
		this.completo = true;
		const rutas = this.rutasCriticas().map(r => r.join(' → '));
		this.contarPaso(rutas.length === 1 ? 'critica.una' : 'critica.varias', { ruta: rutas[0], rutas: rutas.length > 3 ? `${rutas.slice(0, 3).join(', ')}, entre otras` : rutas });
	}

	/** Las que esperan a la retrasada se mueven solo si se quedan sin hueco. */
	arrastrarLasSiguientes(tarea) {
		let movidas = 0;
		for (const id of this.orden.slice(this.orden.indexOf(tarea) + 1)) {
			const culpable = this.previos(id).sort((p, q) => this.fin(q.id) - this.fin(p.id))[0];
			if (culpable && this.fin(culpable.id) > this.empieza[id]) {
				const antes = this.empieza[id];
				this.empieza[id] = this.fin(culpable.id);
				movidas++;
				this.contarPaso('retraso.empuja', { tarea: this.vertice(id), culpable, antes, dia: this.empieza[id] },
					{ comparando: [barra(culpable.id)], activo: [this.vertice(id), barra(id)] }, movidas === 1 ? { respuesta: 0 } : {});
			}
		}
		return movidas;
	}

	contarPaso(clave, datos = {}, marcas = {}, extra = {}) {
		this.paso(clave, datos, { solucion: [...this.criticas, ...this.criticas.map(barra), ...this.flechasCriticas], ...marcas }, extra);
	}

	describir() {
		if (this.vertices.length === 0) {
			return 'Proyecto sin tareas.';
		}
		const plan = this.vertices.map(({ id }) => {
			const necesita = this.previos(id).map(p => p.v).join(', ');
			return `${id} dura ${this.dura(id)}${necesita ? ` y necesita ${necesita}` : ''}${id in this.empieza ? `, empieza el día ${this.empieza[id]}` : ''}`;
		});
		return `Tareas: ${plan.join('; ')}.${this.completo ? ` El proyecto acaba el día ${this.total}. Críticas: ${this.criticas.join(', ')}.` : ''}`;
	}
}

/** Hasta el siguiente múltiplo de cinco, para que el final no se adivine de antemano. */
const redondear = dias => Math.ceil((dias + 1) / 5) * 5;

/** Nombre de la barra de una tarea en el diagrama. */
export const barra = id => `barra.${id}`;

// Las preguntas sobre un día ofrecen los errores habituales: el otro extremo y la suma.
const ordenados = dias => [...new Set(dias)].filter(Number.isFinite).sort((a, b) => a - b);
const opcionesDeDia = dias => Object.fromEntries(ordenados(dias).map((d, i) => [`opcion${i}`, d]));
const preguntarDia = (dias, bueno) => ({
	respuesta: { correcta: ordenados(dias).indexOf(bueno), opciones: ordenados(dias).map((_, i) => `El día {opcion${i}}`) }
});

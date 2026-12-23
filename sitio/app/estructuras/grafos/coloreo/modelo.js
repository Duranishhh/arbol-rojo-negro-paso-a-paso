import { GrafoEditable, EJEMPLOS } from '../../_comun/grafo.js';

/** «A-B A-C» → [['A', 'B'], ['A', 'C']] */
const pares = texto => texto.split(' ').map(par => par.split('-'));

export const GRAFOS = {
	examenes: {
		titulo: 'Horario de exámenes',
		vertices: { A: [-170, 0], B: [-85, -100], C: [-85, 100], D: [170, 0], E: [85, 100], F: [85, -100], G: [0, 0] },
		aristas: pares('A-B A-C A-G B-F B-G C-E D-E D-F E-F E-G F-G')
	},
	corona: {
		titulo: 'Corona de ocho',
		vertices: { A: [-165, -85], B: [-165, 85], C: [-55, -85], D: [-55, 85], E: [55, -85], F: [55, 85], G: [165, -85], H: [165, 85] },
		aristas: pares('A-D A-F A-H B-C B-E B-G C-F C-H D-E D-G E-H F-G')
	},
	mapa: {
		titulo: 'Mapa: una región rodeada',
		vertices: { A: [0, -120], B: [125, -36], C: [78, 98], D: [-78, 98], E: [-125, -36], F: [0, 0] },
		aristas: pares('A-B B-C C-D D-E A-E A-F B-F C-F D-F E-F')
	},
	pentagono: {
		titulo: 'Pentágono',
		vertices: EJEMPLOS.completo.vertices,
		aristas: pares('A-B B-C C-D D-E A-E')
	},
	cuatro: {
		titulo: 'Cuatro, todos vecinos',
		vertices: { A: [0, -110], B: [130, 90], C: [-130, 90], D: [0, 20] },
		aristas: pares('A-B A-C A-D B-C B-D C-D')
	},
	tropiezo: {
		titulo: 'Siete con trampa',
		vertices: { A: [-170, 0], B: [85, 100], C: [170, 0], D: [-85, -100], E: [85, -100], F: [0, 0], G: [-85, 100] },
		aristas: pares('A-D A-F A-G B-C B-F B-G C-D C-E D-E F-G')
	}
};

/** Lo que comparten los tres métodos: colores 1, 2, 3… y ningún vecino con el mismo. */
class Coloreo extends GrafoEditable {
	static ejemplos = GRAFOS;

	crear(parametros) {
		// Letras en el orden en que se atienden; las que falten van detrás.
		this.prioridad = [];
		super.crear(parametros);
	}

	limpiar() {
		this.color = {};
		this.abiertos = 0;
		this.actual = null;
	}

	quitarVertice({ vertice }) {
		super.quitarVertice({ vertice });
		this.prioridad = this.prioridad.filter(id => id !== vertice);
	}

	/** Los vértices en el orden de la fila. */
	enFila() {
		const delante = this.prioridad.map(id => this.vertice(id)).filter(Boolean);
		return [...delante, ...this.vertices.filter(v => !delante.includes(v))];
	}

	sinPintar() {
		return this.vertices.filter(v => !this.color[v.id]);
	}

	grado(v) {
		return this.vecinos(v.id).length;
	}

	/** Vecinos ya pintados, con la arista que los une: [{ vertice, arista }] */
	pintadosJuntoA(v) {
		return this.vecinos(v.id).filter(n => this.color[n.vertice.id]);
	}

	/** Colores que v no puede llevar, de menor a mayor. */
	prohibidos(v) {
		return [...new Set(this.pintadosJuntoA(v).map(n => this.color[n.vertice.id]))].sort((a, b) => a - b);
	}

	/** Deja sin efecto la llamada si no hay nada que pintar. */
	hayTrabajo() {
		this.limpiar();
		if (this.vertices.length === 0) {
			this.paso('vacio');
		}
		return this.vertices.length > 0;
	}

	poner(v, color) {
		if (color > this.abiertos) {
			this.abiertos = color;
			this.contar('abiertos');
		}
		this.color[v.id] = color;
	}

	/** Pinta el vértice actual con el menor color libre. */
	pintar(v, preguntar) {
		const prohibidos = this.prohibidos(v);
		let color = 1;
		while (prohibidos.includes(color)) {
			color++;
		}
		const antes = this.abiertos;
		// Solo se pregunta si hay dónde elegir: con todos prohibidos, la paleta ya lo dice.
		const extra = preguntar && prohibidos.length && color <= antes ? { respuesta: opcionesDeColor(color, antes) } : {};
		this.poner(v, color);
		const clave = color === 1 && antes === 0 ? 'pinta.primero' : color > antes ? 'pinta.nuevo' : 'pinta.libre';
		this.paso(clave, { actual: v, color, n: antes }, { nuevo: [v, `c${color}`] }, extra);
	}

	terminar() {
		this.actual = null;
		const minimo = minimoDeColores(this);
		this.paso(this.abiertos === minimo ? 'fin.justo' : 'fin.sobran', { n: this.abiertos, minimo }, { encontrado: this.vertices });
	}

	describir() {
		const pintados = this.vertices.filter(v => this.color[v.id]).map(v => `${v.id} con el ${this.color[v.id]}`);
		return super.describir() + (pintados.length ? ` Pintados: ${pintados.join(', ')}. Colores abiertos: ${this.abiertos}.` : '');
	}
}

/** Una pregunta con la respuesta correcta y hasta tres colores más. */
function opcionesDeColor(correcto, abiertos) {
	const otros = Array.from({ length: abiertos + 1 }, (_, i) => i + 1).filter(c => c !== correcto).slice(-3);
	const colores = [...otros, correcto].sort((a, b) => a - b);
	return { correcta: colores.indexOf(correcto), opciones: colores.map(c => (c > abiertos ? `Con uno nuevo, el ${c}` : `Con el ${c}`)) };
}

/** ¿Cuántos colores prohibidos? De «Ninguno» a todos los abiertos, con cuatro opciones como mucho. */
function opcionesDeCuantos(correcta, abiertos) {
	const primera = Math.max(0, Math.min(correcta - 1, abiertos - 3));
	const cuentas = Array.from({ length: Math.min(4, abiertos + 1) }, (_, i) => primera + i);
	return { correcta: correcta - primera, opciones: cuentas.map(c => (c ? `${c}` : 'Ninguno')) };
}

/** El menor número de colores posible, probando todos los repartos. */
function minimoDeColores(m) {
	const ids = m.vertices.map(v => v.id);
	const vecinos = Object.fromEntries(ids.map(id => [id, m.vecinos(id).map(n => n.vertice.id)]));
	const color = {};
	const cabe = (i, usados, maximo) => {
		if (i === ids.length) {
			return true;
		}
		// Abrir más de un color nuevo a la vez solo repetiría repartos.
		for (let c = 1; c <= Math.min(usados + 1, maximo); c++) {
			if (vecinos[ids[i]].every(w => color[w] !== c)) {
				color[ids[i]] = c;
				if (cabe(i + 1, Math.max(usados, c), maximo)) {
					return true;
				}
				delete color[ids[i]];
			}
		}
		return false;
	};
	let maximo = 1;
	while (!cabe(0, 0, maximo)) {
		maximo++;
	}
	return maximo;
}

/** Voraz: se atiende a los vértices en el orden que diga la fila. */
export class Voraz extends Coloreo {
	colorear() {
		if (!this.hayTrabajo()) {
			return;
		}
		this.paso('voraz.inicio');
		for (const v of this.enFila()) {
			this.actual = v.id;
			this.mirar(v);
			this.pintar(v, true);
		}
		this.terminar();
	}

	/** Señala los vecinos pintados de v y los colores que le prohíben. */
	mirar(v) {
		const pintados = this.pintadosJuntoA(v);
		const prohibidos = this.prohibidos(v);
		this.contar('aristas', this.grado(v));
		this.paso(pintados.length ? 'mira.prohibidos' : 'mira.nadie',
			{ actual: v, n: pintados.length, vecinos: pintados.map(p => p.vertice), prohibidos, k: prohibidos.length },
			{ activo: [v], comparando: pintados.map(p => p.arista), descartado: prohibidos.map(c => `c${c}`) },
			this.abiertos ? { respuesta: opcionesDeCuantos(prohibidos.length, this.abiertos) } : {});
	}

	/** Las letras escritas pasan delante, en ese orden. */
	ordenar({ orden }) {
		this.limpiar();
		const letras = [...new Set(orden.toUpperCase())];
		const falta = letras.find(id => !this.vertice(id));
		if (falta) {
			this.paso('grafo.noEsta', { vertice: falta });
			return;
		}
		this.prioridad = letras;
		const fila = this.enFila();
		this.paso(letras.length === fila.length ? 'orden.todo' : 'orden.parte', { delante: letras, n: letras.length, k: fila.length - letras.length, fila: fila.map(v => v.id) });
	}
}

/** Welsh-Powell: por número de vecinos y agotando cada color antes de abrir otro. */
export class PorGrado extends Coloreo {
	limpiar() {
		super.limpiar();
		this.prioridad = [];
		// El color que se está repartiendo.
		this.enCurso = null;
	}

	colorear() {
		if (!this.hayTrabajo()) {
			return;
		}
		this.paso('grado.inicio');
		this.prioridad = [...this.vertices].sort((p, q) => this.grado(q) - this.grado(p)).map(v => v.id);
		this.paso('grado.orden');
		while (this.sinPintar().length > 0) {
			this.repartirColor(this.abiertos + 1);
		}
		this.enCurso = null;
		this.terminar();
	}

	repartirColor(color) {
		const [primero, ...resto] = this.enFila().filter(v => !this.color[v.id]);
		this.enCurso = color;
		this.actual = primero.id;
		this.poner(primero, color);
		this.paso(resto.length ? 'color.abre' : color > 1 ? 'color.ultimo' : 'color.unico', { v: primero, color }, { nuevo: [primero, `c${color}`] });
		for (const v of resto) {
			this.probar(v, color);
		}
	}

	probar(v, color) {
		this.actual = v.id;
		const vecinos = this.vecinos(v.id);
		const choque = vecinos.find(n => this.color[n.vertice.id] === color);
		// Al primer vecino con ese color ya no hace falta mirar más.
		this.contar('aristas', choque ? vecinos.indexOf(choque) + 1 : vecinos.length);
		if (choque) {
			this.paso('color.choca', { v, color, vecino: choque.vertice }, { activo: [v], descartado: [`t.${v.id}`], comparando: [choque.vertice, choque.arista] }, { respuesta: 1 });
			return;
		}
		this.poner(v, color);
		this.paso('color.entra', { v, color }, { nuevo: [v] }, { respuesta: 0 });
	}
}

/** DSatur: primero quien ve más colores distintos a su alrededor. */
export class PorSaturacion extends Coloreo {
	limpiar() {
		super.limpiar();
		// Por cada vértice sin pintar: { sat, libres }.
		this.tabla = {};
	}

	apuntar(v) {
		this.tabla[v.id] = { sat: this.prohibidos(v).length, libres: this.grado(v) - this.pintadosJuntoA(v).length };
	}

	colorear() {
		if (!this.hayTrabajo()) {
			return;
		}
		this.vertices.forEach(v => this.apuntar(v));
		this.paso('sat.inicio');
		while (this.sinPintar().length > 0) {
			const v = this.elegir();
			this.pintar(v, false);
			this.actualizar(v);
		}
		this.terminar();
	}

	elegir() {
		const pendientes = this.sinPintar();
		const { lista: empatados, sat } = this.mejores(pendientes, 'sat');
		const { lista: finalistas, libres } = this.mejores(empatados, 'libres');
		const elegido = finalistas[0];
		this.actual = elegido.id;
		this.contar('comparaciones', pendientes.length - 1);
		const clave = pendientes.length === 1 ? 'elige.ultimo'
			: this.abiertos === 0 ? (finalistas.length === 1 ? 'elige.primero' : 'elige.primeroIgual')
				: empatados.length === 1 ? 'elige.saturacion'
					: finalistas.length === 1 ? 'elige.desempate' : 'elige.igual';
		// Con empate total decide el abecedario: ahí no hay nada que predecir.
		const extra = ['elige.saturacion', 'elige.desempate'].includes(clave) ? { respuesta: opcionesDeVertice(elegido, pendientes) } : {};
		this.paso(clave, { v: elegido, sat, libres, empatados, finalistas },
			{ activo: [elegido, `s.${elegido.id}`, `l.${elegido.id}`], descartado: this.prohibidos(elegido).map(c => `c${c}`) }, extra);
		return elegido;
	}

	/** Los que tienen el valor más alto de una fila de la tabla. */
	mejores(candidatos, fila) {
		const maximo = Math.max(...candidatos.map(v => this.tabla[v.id][fila]));
		return { [fila]: maximo, lista: candidatos.filter(v => this.tabla[v.id][fila] === maximo) };
	}

	/** Al pintar v cambian las cuentas de sus vecinos sin pintar. */
	actualizar(v) {
		delete this.tabla[v.id];
		this.actual = null;
		const vecinos = this.vecinos(v.id).map(n => n.vertice).filter(w => !this.color[w.id]);
		this.contar('aristas', this.grado(v));
		if (vecinos.length === 0) {
			return;
		}
		const antes = Object.fromEntries(vecinos.map(w => [w.id, this.tabla[w.id].sat]));
		vecinos.forEach(w => this.apuntar(w));
		const suben = vecinos.filter(w => this.tabla[w.id].sat > antes[w.id]);
		this.paso(suben.length ? 'satura.sube' : 'satura.igual', { v, color: this.color[v.id], suben, n: suben.length, vecinos, k: vecinos.length },
			{ activo: [v], nuevo: [...suben.map(w => `s.${w.id}`), ...vecinos.map(w => `l.${w.id}`)] });
	}
}

function opcionesDeVertice(elegido, pendientes) {
	const otros = pendientes.filter(v => v !== elegido).slice(0, 3);
	const lista = [...otros, elegido].map(v => v.id).sort();
	return { correcta: lista.indexOf(elegido.id), opciones: lista.map(id => `A ${id}`) };
}

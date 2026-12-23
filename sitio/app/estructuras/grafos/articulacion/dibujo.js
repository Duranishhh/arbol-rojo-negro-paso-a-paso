import { dibujarGrafo } from '../../_comun/grafo.js';

const TITULO = 54;
/** En una arista más corta, el nombre la taparía entera. */
const CABE_EL_NOMBRE = 112;
const TONOS = ['a', 'b', 'c', 'd'];
const TONO_DE_CLASE = { arbol: 'fuerte', vuelta: 'b' };

export function dibujar(l, m, ajustes) {
	if (m.prueba) {
		dibujarRotura(l, m, ajustes);
		return;
	}
	dibujarGrafo(l, m, ajustes, { insignia: v => dosNumeros(m, v.id), ...estiloDeAristas(m, ajustes) });
	if (Object.keys(m.numero).length > 0) {
		const { x1, x2, y1, y2 } = zonaDe(m, ajustes);
		l.rotulo('clave', x1, y2 + 26, 'Junto a cada vértice: llegada / alcance', { ancla: 'inicio' });
		// En el móvil, el recorrido va debajo: al lado quedaría todo diminuto.
		dibujarRecorrido(l, m, l.estrecho ? x1 + 24 : x2 + 90, l.estrecho ? y2 + 132 : y1 + 24);
	}
}

const dosNumeros = (m, v) => (v in m.numero ? `${m.numero[v]}/${m.alcance[v]}` : undefined);

/** Las del recorrido, gruesas. Las que solo sirven para volver, a trazos. Los puentes llevan su nombre, si cabe. */
const estiloDeAristas = (m, ajustes) => ({
	peso: e => (m.debiles.includes(e.id) && largoDe(m, e, ajustes) > CABE_EL_NOMBRE ? 'puente' : undefined),
	tonoArista: e => TONO_DE_CLASE[m.clase[e.id]],
	trazoArista: e => (m.clase[e.id] === 'vuelta' ? 'discontinuo' : undefined)
});

const sitioDe = (v, ajustes) => ajustes.posiciones?.[v.id] || [v.x, v.y];

function largoDe(m, e, ajustes) {
	const [[x1, y1], [x2, y2]] = [e.de, e.a].map(id => sitioDe(m.vertice(id), ajustes));
	return Math.hypot(x2 - x1, y2 - y1);
}

/** Lo que ocupan los vértices. */
function zonaDe(m, ajustes) {
	const sitios = m.vertices.map(v => sitioDe(v, ajustes));
	const [xs, ys] = [0, 1].map(i => sitios.map(s => s[i]));
	return { x1: Math.min(...xs) - 24, x2: Math.max(...xs) + 24, y1: Math.min(...ys) - 24, y2: Math.max(...ys) + 24 };
}

// ---- El recorrido ---------------------------------------------------------------

/**
 * Los mismos vértices, cada uno debajo de aquel desde el que se llegó. Así se ve
 * qué cuelga de quién y hasta qué altura vuelve cada arista a trazos.
 */
function dibujarRecorrido(l, m, x, y) {
	const nivel = Math.max(46, Math.min(66, 400 / Math.max(1, m.vertices.length - 1)));
	const sitios = colocar(m);
	// En el móvil sobra alto y falta ancho para dos cosas: el recorrido se tumba.
	const tumbado = l.estrecho;
	const ancho = tumbado ? 52 : 66;
	l.grupo('recorrido', '', g => {
		g.rotulo('titulo', x - 24, y - TITULO, 'Desde quién se llegó a cada uno', { clase: 'titulo', ancla: 'inicio' });
		for (const [v, { columna, piso }] of Object.entries(sitios)) {
			const [cx, cy] = tumbado ? [piso * nivel, columna * ancho] : [columna * ancho, piso * nivel];
			g.nodo(v, x + cx, y + cy, { texto: v, insignia: dosNumeros(m, v), desde: `/${v}` });
		}
		for (const e of m.aristas.filter(arista => m.clase[arista.id])) {
			const [arriba, abajo] = [e.de, e.a].sort((u, v) => m.numero[u] - m.numero[v]);
			if (m.clase[e.id] === 'arbol') {
				g.arista(e.id, arriba, abajo, { flecha: false, tono: 'fuerte' });
				continue;
			}
			g.arista(e.id, abajo, arriba, { flecha: false, tono: 'b', trazo: 'discontinuo', ruta: 'arco', curva: curvaDe((sitios[abajo].columna - sitios[arriba].columna) * ancho, (sitios[abajo].piso - sitios[arriba].piso) * nivel) * (tumbado ? -1 : 1) });
		}
	}, { donde: 'aqui' });
}

/** El primer hijo va justo debajo; los demás abren columna. Así nadie se mueve al llegar otro. */
function colocar(m) {
	const sitios = {};
	let ultima = -1;
	for (const v of Object.keys(m.numero)) {
		const padre = m.llegada[v]?.padre;
		const esPrimero = padre !== undefined && m.hijosDe(padre)[0] === v;
		sitios[v] = { columna: esPrimero ? sitios[padre].columna : ++ultima, piso: padre === undefined ? 0 : sitios[padre].piso + 1 };
	}
	return sitios;
}

/** Se aparta lo justo para rodear a los vértices que tiene en medio, también si cambia de columna. */
function curvaDe(ancho, alto) {
	const largo = Math.hypot(ancho, alto);
	const separacion = Math.min(46, 22 + alto / 12) + ancho * alto / (2 * largo);
	return (ancho === 0 ? -1 : 1) * separacion / largo;
}

// ---- Lo que queda si algo falla -------------------------------------------------

/** Cada trozo, con su color y su número. Lo que falla, apagado. */
function dibujarRotura(l, m, ajustes) {
	const { rotos, trozos } = m.prueba;
	const trozoDe = v => trozos.findIndex(t => t.includes(v));
	const tono = i => (i < 0 ? undefined : TONOS[i % TONOS.length]);
	dibujarGrafo(l, m, ajustes, {
		tono: v => (rotos.includes(v.id) ? 'tenue' : tono(trozoDe(v.id))),
		insignia: v => (trozos.length < 2 || trozoDe(v.id) < 0 ? undefined : trozoDe(v.id) + 1),
		tonoArista: e => (rotos.includes(e.id) ? 'tenue' : tono(trozoDe(e.de))),
		trazoArista: e => (rotos.includes(e.id) ? 'punteado' : undefined)
	});
	if (trozos.length > 1) {
		const { x1, y2 } = zonaDe(m, ajustes);
		l.rotulo('clave', x1, y2 + 26, 'Junto a cada vértice: en qué trozo queda', { ancla: 'inicio' });
	}
}

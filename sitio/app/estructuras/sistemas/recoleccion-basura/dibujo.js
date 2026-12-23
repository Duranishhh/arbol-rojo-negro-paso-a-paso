// A la izquierda, las variables; en medio, los objetos y sus flechas; y aparte, la
// memoria, para ver quién sigue ocupando sitio aunque ya no lo use nadie.

import { SITIOS } from './modelo.js';

// Las filas van al tresbolillo para que casi ninguna flecha tope con otro objeto.
const ANCHA = {
	variables: [[-300, -95], [-300, 0], [-300, 95]],
	objetos: [[-165, -85], [-25, -85], [115, -85], [255, -85], [-95, 75], [45, 75], [185, 75], [325, 75]],
	memoria: i => [445, (i - (SITIOS - 1) / 2) * 34 + 8],
	casilla: { w: 56, h: 34, ladoIndice: 'izq' },
	lados: ['arriba', 'abajo'],
	titulos: { variables: [-300, -146], memoria: [445, -146] }
};
const ESTRECHA = {
	variables: [[-135, -205], [0, -205], [135, -205]],
	objetos: [[-175, -95], [-75, -95], [25, -95], [125, -95], [-125, 40], [-25, 40], [75, 40], [175, 40]],
	memoria: i => [(i - (SITIOS - 1) / 2) * 48, 164],
	casilla: { w: 48, h: 40, ladoIndice: 'abajo' },
	lados: ['izq', 'der'],
	titulos: { variables: [0, -243], memoria: [0, 126] }
};

export function dibujarContadores(l, m, ajustes) {
	const perdido = o => m.perdidos.includes(o.id);
	dibujar(l, m, ajustes, {
		detalle: o => ({ insignia: o.contador, insigniaGrande: true, pie: perdido(o) ? 'perdido' : undefined }),
		// Rayado, como todo lo que está reservado y no sirve a nadie.
		tonoSitio: o => (perdido(o) ? 'borrada' : 'normal'),
		seVeEnMemoria: estado => estado === 'nuevo' || estado === 'borrar'
	});
}

export function dibujarMarcas(l, m, ajustes) {
	const plano = dibujar(l, m, ajustes, {
		detalle: o => ({ insignia: o.marca ? '✓' : undefined, insigniaGrande: true }),
		tonoSitio: () => 'normal',
		// Al marcar se siguen las flechas; la memoria solo se mira al barrer.
		seVeEnMemoria: () => m.barrido !== null
	});
	if (m.barrido !== null) {
		l.puntero('barrido', `m[${m.barrido}]`, { texto: 'barrido', lado: plano === ANCHA ? 'der' : 'abajo' });
	}
}

function dibujar(l, m, ajustes, { detalle, ...enMemoria }) {
	const plano = l.estrecho ? ESTRECHA : ANCHA;
	const sitios = new Map();
	l.rotulo('variables.titulo', ...plano.titulos.variables, 'Variables', { clase: 'titulo' });
	m.variables.forEach((v, i) => {
		const [x, y] = plano.variables[i];
		l.ficha(v.id, x, y, { campos: [{ nombre: 'dato', texto: v.v, w: 34 }, { nombre: 'sig', enlace: true, nulo: v.a === null }], h: 36 });
		sitios.set(v.id, [x + 17, y]);
	});
	m.objetos.forEach(o => {
		const [x, y] = ajustes.posiciones?.[o.id] || plano.objetos[o.sitio];
		l.nodo(o.id, x, y, { texto: o.v, ...detalle(o) });
		sitios.set(o.id, [x, y]);
	});
	m.flechas.forEach(f => dibujarFlecha(l, m, f, sitios));
	dibujarMemoria(l, m, plano, enMemoria);
	// El dibujo ocupa lo mismo con un objeto que con ocho.
	plano.objetos.forEach(([x, y], i) => l.reserva(`sitio${i}`, x, y, 60, 60));
	return plano;
}

function dibujarMemoria(l, m, { memoria, casilla, lados, titulos }, { tonoSitio, seVeEnMemoria }) {
	l.rotulo('memoria.titulo', ...titulos.memoria, 'La memoria', { clase: 'titulo' });
	for (let i = 0; i < SITIOS; i++) {
		const objeto = m.objetos.find(o => o.sitio === i);
		const [x, y] = memoria(i);
		l.casilla(`m[${i}]`, x, y, { ...casilla, indice: i, lados: i === 0 ? lados[0] : i === SITIOS - 1 ? lados[1] : 'ninguno', tono: objeto ? tonoSitio(objeto) : 'vacio' });
		if (objeto) {
			const estado = l.estados.get(objeto.id);
			l.valor(objeto, x, y, { clave: `m:${objeto.id}`, w: casilla.w - 8, h: casilla.h - 8, estado: seVeEnMemoria(estado) ? estado : '' });
		}
	}
	// Sitio para el puntero del barrido.
	const [x, y] = memoria(SITIOS - 1);
	l.reserva('sitio-barrido', lados[0] === 'arriba' ? x + 90 : x, lados[0] === 'arriba' ? y : y + 60, 40, 24);
}

// ---- Flechas ----------------------------------------------------------------------

function dibujarFlecha(l, m, { id, de, a }, sitios) {
	const puerto = m.variable(de) ? 'sig' : undefined;
	if (de === a) {
		l.arista(id, de, a, { ruta: 'lazo' });
		return;
	}
	const vuelta = m.flechas.some(f => f.de === a && f.a === de);
	// Al que se señala a sí mismo ya le entra una punta por arriba a la izquierda: las de las variables, por el otro lado.
	const conLazo = m.flechas.some(f => f.de === a && f.a === a);
	const curva = elegirCurva(sitios, de, a, vuelta ? DE_VUELTA : conLazo && puerto ? CON_LAZO.map(c => (l.estrecho ? -c : c)) : SUELTA);
	l.arista(id, de, a, { puerto, ...(curva ? { ruta: 'arco', curva } : {}) });
}

// Curvas que se prueban, por orden. La ida y la vuelta se curvan siempre, para no pisarse.
const SUELTA = [0, 0.14, -0.14, 0.24, -0.24, 0.34, -0.34];
const DE_VUELTA = [0.16, 0.28, 0.4];
const CON_LAZO = [0.34, 0.24, 0.44, 0.14, 0];

/** La primera curva que no pasa por encima de nadie; si no hay ninguna, la que pasa más lejos. */
function elegirCurva(sitios, de, a, opciones) {
	const otros = [...sitios].filter(([id]) => id !== de && id !== a).map(([, sitio]) => sitio);
	const holgura = curva => Math.min(Infinity, ...recorrido(sitios.get(de), sitios.get(a), curva).flatMap(([x, y]) => otros.map(([ox, oy]) => Math.hypot(ox - x, oy - y))));
	return opciones.find(curva => holgura(curva) > 34) ?? opciones.reduce((mejor, c) => (holgura(c) > holgura(mejor) ? c : mejor));
}

/** Puntos por los que pasa la flecha, con la misma curva que usa el lápiz. */
function recorrido([x1, y1], [x2, y2], curva) {
	const [cx, cy] = [(x1 + x2) / 2 - (y2 - y1) * curva * 2, (y1 + y2) / 2 + (x2 - x1) * curva * 2];
	return Array.from({ length: 19 }, (_, i) => {
		const t = (i + 1) / 20;
		return [(1 - t) ** 2 * x1 + 2 * (1 - t) * t * cx + t ** 2 * x2, (1 - t) ** 2 * y1 + 2 * (1 - t) * t * cy + t ** 2 * y2];
	});
}

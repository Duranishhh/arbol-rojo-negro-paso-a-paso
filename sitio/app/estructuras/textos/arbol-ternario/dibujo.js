// El árbol crece en el sentido en que se lee. Cada letra de la palabra tiene su
// columna y solo la salida igual pasa a la siguiente: las otras dos se quedan
// dentro, porque buscan otra letra para el mismo sitio. De pie, las columnas son
// filas y queda como en los libros: menor a la izquierda, mayor a la derecha.

import { medir } from '../../../vista/medidas.js';
import { SALIDAS } from './modelo.js';

const NODO = 30;
/** Entre dos palabras vecinas, entre una letra y la siguiente, y lo que entra un nodo que cuelga de un lado. */
const FILA = 44;
const FILA_CON_VACIAS = 52;
const LETRA = 64;
const LADO = 34;

const TUMBADO = { girar: (avance, cruce) => [avance, cruce], raiz: 'izq', leyenda: [-168, -76] };
const DE_PIE = { girar: (avance, cruce) => [cruce, avance], raiz: 'arriba', leyenda: [-84, -126] };

const TONOS = { menor: 'a', igual: 'normal', mayor: 'b' };

export const dibujar = (l, m, ajustes) => dibujarEn(l, m, ajustes, TUMBADO);
export const dibujarDePie = (l, m, ajustes) => dibujarEn(l, m, ajustes, DE_PIE);

function dibujarEn(l, m, ajustes, postura) {
	const vacias = ajustes?.vacias || m.vacias;
	const plano = colocar(m, vacias ? FILA_CON_VACIAS : FILA);
	if (m.palabra) {
		dibujarCinta(l, m, plano, postura);
	}
	if (m.zona) {
		enmarcar(l, plano, m.zona, postura);
	}
	dibujarNodos(l, m, plano, postura);
	if (vacias) {
		dibujarVacias(l, m, plano, postura);
	}
	dibujarLeyenda(l, postura);
	if (m.apuntadas) {
		l.grupo('salida', 'Palabras', g => dibujarApuntadas(g, m.apuntadas), { donde: 'derecha', alinear: 'inicio', separacion: 40 });
	}
	if (m.balance) {
		l.grupo('balance', 'Salidas vacías', g => dibujarBalance(g, m.balance), { donde: 'derecha', separacion: 60 });
	}
}

// ---- Dónde va cada cosa -------------------------------------------------------------

/** El hueco al que se ha llegado ocupa el sitio que tendría el nodo. */
const HUECO = { id: 'hueco', menor: null, igual: null, mayor: null };

function hijoDe(m, nodo, salida) {
	return m.hueco && m.hueco.nodo === nodo && m.hueco.salida === salida ? HUECO : nodo[salida];
}

/** Sitio de cada nodo. Una palabra que no continúa ocupa una fila; las demás letras, la fila de la siguiente. */
function colocar(m, separacion) {
	const sitios = new Map();
	const entrantes = m.palabra ? m.palabra.map(() => 0) : [];
	let filas = 0;
	const poner = (nodo, columna, lado) => {
		entrantes[columna] = Math.max(entrantes[columna] ?? 0, lado);
		const sitio = { columna, lado, fila: 0 };
		sitios.set(nodo, sitio);
		const [menor, igual, mayor] = SALIDAS.map(s => hijoDe(m, nodo, s));
		if (menor) {
			poner(menor, columna, lado + 1);
		}
		sitio.fila = igual ? poner(igual, columna + 1, 0) : filas++;
		if (mayor) {
			poner(mayor, columna, lado + 1);
		}
		return sitio.fila;
	};
	if (m.raiz) {
		poner(m.raiz, 0, 0);
	}
	const columnas = [];
	let avance = 0;
	entrantes.forEach(lado => {
		const largo = LETRA + lado * LADO;
		columnas.push({ desde: avance - LETRA / 2, largo });
		avance += largo;
	});
	for (const s of sitios.values()) {
		s.avance = columnas[s.columna].desde + LETRA / 2 + s.lado * LADO;
		s.cruce = s.fila * separacion;
	}
	return { sitios, columnas, alto: Math.max(0, filas - 1) * separacion };
}

// ---- Piezas ---------------------------------------------------------------------------

function dibujarNodos(l, m, { sitios }, { girar, raiz }) {
	if (!m.raiz) {
		l.nulo('vacio', 0, 0, { texto: 'nulo' });
		l.puntero('raíz', 'vacio', { fijo: true, lado: raiz });
		return;
	}
	for (const [nodo, { avance, cruce }] of sitios) {
		const [x, y] = girar(avance, cruce);
		if (nodo === HUECO) {
			l.nulo(nodo.id, x, y);
		}
		else {
			l.nodo(nodo.id, x, y, { texto: nodo.v, w: NODO, h: NODO, doble: nodo.fin, desde: nodo.desde });
		}
	}
	for (const nodo of sitios.keys()) {
		for (const salida of SALIDAS) {
			const hijo = hijoDe(m, nodo, salida);
			if (hijo) {
				// El tono taparía el color del estado: el enlace señalado va sin él.
				const id = `${nodo.id}.${salida}`;
				l.arista(id, nodo.id, hijo.id, { tono: l.estados.has(id) ? 'normal' : TONOS[salida] });
			}
		}
	}
	l.puntero('raíz', m.raiz.id, { fijo: true, lado: raiz });
}

/** Cada letra, sobre los nodos con los que se puede comparar. Las rayas separan un sitio del siguiente. */
function dibujarCinta(l, m, { columnas, alto }, { girar }) {
	const cruce = -76;
	const { desde: principio } = columnas[0];
	if (girar === TUMBADO.girar) {
		l.rotulo('cinta.titulo', principio, cruce - 30, m.titulo, { clase: 'titulo', ancla: 'inicio' });
	}
	else {
		l.rotulo('cinta.titulo', cruce, principio - 14, m.titulo, { clase: 'titulo' });
	}
	m.palabra.forEach((letra, i) => {
		const { desde, largo } = columnas[i];
		const [x, y] = girar(desde + largo / 2, cruce);
		const [w, h] = girar(largo, 36);
		const leida = i < m.leidas;
		l.casilla(`cinta[${i}]`, x, y, { w, h, lados: 'ninguno', tono: leida ? 'tenue' : 'normal', texto: leida ? letra.v : undefined });
		if (!leida) {
			l.valor(letra, x, y, { w: 26, h: 26 });
		}
		if (i > 0 && m.raiz) {
			l.linea(`raya${i}`, ...girar(desde, cruce + 24), ...girar(desde, alto + 26), { tono: 'tenue' });
		}
	});
}

/** Rodea todo lo que hay a partir de un nodo. */
function enmarcar(l, { sitios }, zona, { girar }) {
	const dentro = [];
	const reunir = nodo => {
		dentro.push(sitios.get(nodo));
		SALIDAS.filter(s => nodo[s]).forEach(s => reunir(nodo[s]));
	};
	reunir(zona);
	const [a1, a2] = [Math.min(...dentro.map(s => s.avance)) - 24, Math.max(...dentro.map(s => s.avance)) + 24];
	const [c1, c2] = [Math.min(...dentro.map(s => s.cruce)) - 21, Math.max(...dentro.map(s => s.cruce)) + 21];
	l.region('zona', ...girar((a1 + a2) / 2, (c1 + c2) / 2), ...girar(a2 - a1, c2 - c1), { trazo: 'discontinuo' });
}

/** Un enlace corto que acaba en un punto por cada salida que no lleva a ninguna parte. */
function dibujarVacias(l, m, { sitios }, { girar }) {
	const rumbos = { menor: [0.6, -0.8], igual: [1, 0], mayor: [0.6, 0.8] };
	for (const [nodo, { avance, cruce }] of sitios) {
		for (const salida of SALIDAS.filter(s => nodo !== HUECO && !hijoDe(m, nodo, s))) {
			const [da, dc] = rumbos[salida];
			const punto = r => girar(avance + da * r, cruce + dc * r);
			l.linea(`${nodo.id}.${salida}.vacia`, ...punto(NODO / 2 + 1), ...punto(NODO / 2 + 6));
			l.nodo(`${nodo.id}.${salida}.fin`, ...punto(NODO / 2 + 8), { forma: 'punto', w: 5, h: 5, tono: 'negro' });
		}
	}
}

/** Qué significa cada salida: un nodo de muestra con las tres rotuladas. */
function dibujarLeyenda(l, { girar, leyenda: [x, y] }) {
	const tumbado = girar === TUMBADO.girar;
	const avance = tumbado ? 40 : 34;
	const separacion = tumbado ? 25 : 46;
	l.nodo('leyenda', x, y, { w: 18, h: 18 });
	SALIDAS.forEach((salida, i) => {
		const [dx, dy] = girar(avance, (i - 1) * separacion);
		l.ancla(`leyenda.${salida}`, x + dx, y + dy);
		l.arista(`leyenda.${salida}.enlace`, 'leyenda', `leyenda.${salida}`, { tono: TONOS[salida] });
		l.rotulo(`leyenda.${salida}.nombre`, x + dx + (tumbado ? 6 : 0), y + dy + (tumbado ? 0 : 12), salida, { ancla: tumbado ? 'inicio' : 'medio' });
	});
}

/** Las salidas vacías de aquí, junto a las que tendría un trie. */
function dibujarBalance(l, balance) {
	const mayor = Math.max(...balance.map(b => b.v));
	balance.forEach((b, i) => {
		l.barra(b, i * 84, 0, { w: 44, alto: Math.max(4, 150 * b.v / mayor) });
		l.rotulo(`${b.id}.nombre`, i * 84, 36, b.nombre);
	});
}

function dibujarApuntadas(l, apuntadas) {
	const w = Math.max(76, ...apuntadas.map(p => medir(p.v) + 24));
	apuntadas.forEach((palabra, i) => {
		l.casilla(`apuntada[${i}]`, 0, i * 30, { w, h: 30, lados: 'ninguno' });
		l.valor(palabra, 0, i * 30, { w: w - 8, h: 22 });
	});
}

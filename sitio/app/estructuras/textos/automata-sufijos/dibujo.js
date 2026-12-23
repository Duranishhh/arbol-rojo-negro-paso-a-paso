// Las flechas siempre llevan a trozos más largos y los enlaces de sufijo, a más
// cortos. Por eso cada estado va en la columna que dice su largo: las flechas
// avanzan, los enlaces retroceden y el texto entero se lee en la fila principal.
// De pie es el mismo dibujo con las columnas puestas de arriba abajo.

import { anchoNodo, medir } from '../../../vista/medidas.js';

const HUECO = 50;
const NIVEL = 76;
const LETRA = 38;
const LETRA_ESTRECHA = 30;
// En cuántos trocitos se mira cada línea para saber por dónde pasa.
const TRAMOS = 40;

export const dibujarTumbado = (l, m, ajustes) => dibujar(l, m, ajustes, false);
export const dibujarDePie = (l, m, ajustes) => dibujar(l, m, ajustes, true);

function dibujar(l, m, ajustes, dePie) {
	const sitios = colocar(m, dePie);
	const finales = new Set(m.finales());
	for (const e of m.estados) {
		const { x, y } = sitios.get(e);
		l.nodo(e.id, x, y, {
			texto: e.texto, tono: e.separado ? 'a' : 'normal', doble: finales.has(e), desde: e.desde,
			insignia: m.cuantos && e !== m.inicio ? m.trozosDe(e).length : undefined, insigniaEn: 'arriba-der'
		});
	}
	const lineas = lineasDe(l, m, ajustes, sitios);
	lineas.forEach(({ id, de, a, curva, opciones }) => l.arista(id, de.id, a.id, { ruta: curva ? 'arco' : 'recta', curva, ...opciones }));
	l.puntero('inicio', m.inicio.id, { fijo: true, lado: dePie ? 'arriba' : 'izq' });
	if (ajustes.trozos) {
		rotularTrozos(l, m, { sitios, lineas, dePie });
	}
	// De pie, el dibujo es alto y estrecho: lo demás cabe mejor al lado.
	const donde = dePie ? 'derecha' : 'arriba';
	if (m.apariciones) {
		l.grupo('texto', dePie ? 'Texto' : null, g => dibujarApariciones(g, m, dePie), { donde, separacion: 26 });
	}
	else if (m.buscado) {
		l.grupo('trozo', 'Trozo', g => g.fila('t', m.buscado, { indices: false, w: LETRA, h: LETRA, tono: i => (i < m.leidas ? 'tenue' : 'normal') }), { donde, separacion: 30 });
	}
}

/** Las líneas del dibujo, primero los enlaces de sufijo y encima las flechas. */
function lineasDe(l, m, ajustes, sitios) {
	const linea = (id, de, a, opciones) => ({ id, de, a, opciones, curva: curvaEntre(de, a, sitios) });
	// Aunque estén ocultos, se enseña aquel del que habla el paso.
	const enlaces = m.estados.filter(e => e.enlace && (ajustes.enlaces || l.estados.has(`${e.id}.sufijo`)));
	return [
		...enlaces.map(e => linea(`${e.id}.sufijo`, e, e.enlace, { trazo: 'discontinuo', tono: 'tenue' })),
		...m.estados.flatMap(e => Object.entries(e.salidas).map(([letra, destino]) => linea(`${e.id}.${letra}`, e, destino, { peso: letra })))
	];
}

/** El más corto de los trozos que guarda un estado, si guarda más de uno. */
function hastaDonde(m, e) {
	const trozos = e.enlace ? m.trozosDe(e) : [];
	return trozos.length > 1 ? `hasta ${trozos.at(-1)}` : undefined;
}

/** El texto con un corchete encima de cada aparición, cada uno algo más arriba. */
function dibujarApariciones(l, m, dePie) {
	const w = dePie ? LETRA_ESTRECHA : LETRA;
	[...m.texto].forEach((letra, i) => l.casilla(`letra[${i}]`, i * w, 0, { w, h: 36, texto: letra, indice: i + 1, lados: 'ninguno' }));
	m.apariciones.forEach(({ id, desde, hasta }, i) => {
		const izquierda = desde * w - w / 2;
		l.tramo(id, izquierda + 3, izquierda + (hasta - desde) * w - 3, -28 - i * 12);
	});
	if (!dePie) {
		l.rotulo('nombre', -w / 2 - 12, 0, 'Texto', { clase: 'titulo', ancla: 'fin' });
	}
}

// ---- «Hasta»: el trozo más corto de cada estado ----------------------------------

const ALTO_ROTULO = 16;

/** Cada rótulo va junto a su estado, en el primer hueco por donde no pase ninguna línea. */
function rotularTrozos(l, m, { sitios, lineas, dePie }) {
	const trazos = lineas.map(({ de, a, curva }) => puntosDeArco(sitios.get(de), sitios.get(a), curva));
	const letras = lineas.flatMap(({ opciones }, i) => (opciones.peso ? [trazos[i][Math.floor(trazos[i].length / 2)]] : []));
	const cajas = [...sitios.values(), ...letras.map(([x, y]) => ({ x, y, w: 24, h: 24 }))];
	for (const e of m.estados) {
		const hasta = hastaDonde(m, e);
		if (hasta) {
			const huecos = huecosJunto(sitios.get(e), medir(hasta, 13), dePie && !e.separado, dePie);
			const molestias = huecos.map(hueco => tapado(hueco, trazos.flat(), cajas));
			const hueco = huecos[molestias.indexOf(Math.min(...molestias))];
			cajas.push(hueco);
			l.rotulo(`${e.id}.hasta`, hueco.x, hueco.y, hasta);
		}
	}
}

/** Los sitios donde puede ir un rótulo, del preferido al último recurso. */
function huecosJunto(sitio, w, porLaIzquierda, dePie) {
	const hueco = (dx, dy) => ({ x: sitio.x + dx, y: sitio.y + dy, w, h: ALTO_ROTULO });
	const lado = (porLaIzquierda ? -1 : 1) * (sitio.w / 2 + 14 + w / 2);
	const alto = sitio.h / 2 + 16;
	const esquina = w / 2 + 6;
	const encimaYDebajo = [alto, -alto].flatMap(dy => [hueco(0, dy), hueco(esquina, dy), hueco(-esquina, dy)]);
	encimaYDebajo.push(hueco(0, alto + 14), hueco(0, -alto - 14));
	return dePie ? [hueco(lado, 0), hueco(lado, 16), hueco(lado, -16), hueco(-lado, 0), ...encimaYDebajo] : encimaYDebajo;
}

/** Cuánto estorban en un hueco las líneas, los estados y las letras. */
function tapado(hueco, puntos, cajas) {
	const cerca = (x, y, w = 0, h = 0) => Math.abs(x - hueco.x) < (hueco.w + w) / 2 + 3 && Math.abs(y - hueco.y) < (hueco.h + h) / 2 + 3;
	return puntos.filter(([x, y]) => cerca(x, y)).length + 20 * cajas.filter(c => cerca(c.x, c.y, c.w, c.h)).length;
}

// ---- Dónde va cada estado -------------------------------------------------------

/**
 * Los que nacen al añadir una letra forman la fila principal. Los que se separan
 * de otro van a un lado, algo más lejos cuanto más largos, para dejar paso a los enlaces.
 */
function colocar(m, dePie) {
	const centros = dePie ? null : centrosDeColumna(m);
	const ocupadas = new Set();
	const sitios = new Map();
	for (const e of m.estados) {
		const columna = e.texto.length;
		let fila = e.separado ? 1 : 0;
		while (ocupadas.has(`${columna},${fila}`)) {
			fila++;
		}
		ocupadas.add(`${columna},${fila}`);
		const w = anchoNodo(e.texto);
		if (dePie) {
			sitios.set(e, { columna, fila, w, h: 44, x: fila === 0 ? 0 : 20 + fila * 100 + columna * 10, y: columna * NIVEL, giro: -1 });
		}
		else {
			sitios.set(e, { columna, fila, w, h: 44, x: centros[columna], y: fila === 0 ? 0 : fila * 98 + columna * 12, giro: 1 });
		}
	}
	return sitios;
}

/** Las columnas se ensanchan con los nombres, que son cada vez más largos. */
function centrosDeColumna(m) {
	const anchos = [];
	m.estados.forEach(e => { anchos[e.texto.length] = Math.max(anchos[e.texto.length] ?? 0, anchoNodo(e.texto)); });
	let borde = 0;
	return anchos.map(ancho => {
		borde += ancho + HUECO;
		return borde - HUECO - ancho / 2;
	});
}

// ---- Flechas y enlaces ----------------------------------------------------------

const CURVAS = [0.1, 0.05, 0, -0.06, -0.12, 0.17, -0.18, 0.25, -0.26];

function curvaEntre(de, a, sitios) {
	const [o, d] = [sitios.get(de), sitios.get(a)];
	return o.giro * elegirCurva(o, d, [...sitios.values()].filter(s => s !== o && s !== d));
}

/** En la fila principal las flechas saltan por un lado y los enlaces por el otro; entre filas, por donde no pisen a nadie. */
function elegirCurva(o, d, otros) {
	const largo = Math.hypot(d.x - o.x, d.y - o.y);
	const saltos = Math.abs(d.columna - o.columna);
	if (o.fila === 0 && d.fila === 0) {
		return d.columna === o.columna + 1 ? 0 : -(14 + 20 * saltos) / largo;
	}
	const libres = CURVAS.map(curva => [curva, estorbo(o, d, curva * o.giro, otros)]);
	const libre = libres.find(([, pisa]) => pisa === 0) ?? libres.reduce((mejor, c) => (c[1] < mejor[1] ? c : mejor));
	return libre[0];
}

/** Cuánto se mete el arco por encima de otros estados. */
function estorbo(o, d, curva, otros) {
	const pisa = ([x, y]) => otros.filter(s => Math.abs(x - s.x) < s.w / 2 + 6 && Math.abs(y - s.y) < s.h / 2 + 6).length;
	return puntosDeArco(o, d, curva).reduce((suma, punto) => suma + pisa(punto), 0);
}

/** Puntos repartidos por el arco que une dos estados. */
function puntosDeArco(o, d, curva) {
	const control = [(o.x + d.x) / 2 - (d.y - o.y) * curva * 2, (o.y + d.y) / 2 + (d.x - o.x) * curva * 2];
	return Array.from({ length: TRAMOS - 1 }, (_, i) => {
		const t = (i + 1) / TRAMOS;
		const [a, b, c] = [(1 - t) ** 2, 2 * t * (1 - t), t ** 2];
		return [a * o.x + b * control[0] + c * d.x, a * o.y + b * control[1] + c * d.y];
	});
}

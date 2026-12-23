// Arriba, la cuenta de la clave; debajo, la tabla. La primera clave que cae en una
// casilla la ocupa y las que chocan con ella se apilan debajo: así se ve de un
// vistazo si el reparto es bueno.

import { medir } from '../../../vista/medidas.js';
import { mostrar } from '../../../nucleo/textos.js';
import { MILESIMAS, BASE, PorMultiplicacion } from './modelo.js';

const ALTO = 44;
const APILADA = { alto: 29, salto: 32 };
/** Altura de los dos renglones de cuentas, contando desde la tabla. */
const CERCA = -110;
const LEJOS = -190;
const REGLA = -84;
/** Lo que puede medir de ancho la tabla antes de partirse en renglones. */
const ANCHO_MAXIMO = 1000;
const ANCHO_MAXIMO_MOVIL = 560;
const TONOS = ['a', 'b', 'c', 'd'];

export const dibujarDivision = figura((l, c, m, tabla) => {
	renglon(l, CERCA, [clave(c, m), '=', ...cociente(m.m, c.veces, c.casilla, c.fase !== 'clave', c.fase === 'casilla')]);
	flecha(l, 'resto', c, tabla);
});

export const dibujarMultiplicacion = figura((l, c, m, tabla) => {
	renglon(l, REGLA - 70, [
		clave(c, m), '×', caja('constante', `0,${MILESIMAS}`, 'constante'), '=', caja('producto', c.producto, 'producto'), ' ',
		caja('parte', c.parte, 'decimales', c.fase !== 'producto'), '×', caja('tamano', m.m, 'casillas'), '=', caja('punto', c.punto, 'dónde cae', c.fase === 'casilla')
	]);
	dibujarRegla(l, c, m, tabla);
});

export const dibujarPlegado = figura((l, c, m, tabla) => {
	const trozos = c.cifras.flatMap((trozo, k) => [...(k > 0 ? ['+'] : []), { cifras: trozo, tono: TONOS[k % TONOS.length], w: trozo.length * 30 }]);
	renglon(l, LEJOS, trozos);
	l.rotulo('tira.nombre', 0, LEJOS - 34, 'clave');
	l.ancla('tira', 0, LEJOS);
	dibujarTotal(l, c, m, tabla);
});

export const dibujarTexto = figura((l, c, m, tabla) => {
	const w = 38;
	c.letras.forEach(({ letra, valor }, k) => {
		l.casilla(`letra${k}`, (k - (c.letras.length - 1) / 2) * w, LEJOS - 14, { w, h: 38, texto: letra, indice: valor });
	});
	l.ancla('tira', 0, LEJOS - 14);
	if (m.metodo === 'suma') {
		dibujarTotal(l, c, m, tabla);
		return;
	}
	const v = c.vueltas[c.k];
	renglon(l, CERCA, [
		caja('lleva', v.lleva, 'llevamos'), '×', caja('base', BASE, 'fijo'), '+', caja('valor', v.valor, 'letra'), '=', caja('total', v.total, 'total'), ' ',
		caja('resto', v.resto, `resto entre ${m.m}`)
	]);
	flecha(l, 'resto', c, tabla);
});

export const dibujarDirecta = figura((l, c, m, tabla) => {
	const existe = m.cabe(c.dato.v);
	const conResta = m.primera > 0;
	renglon(l, CERCA, [clave(c, m), ...(conResta ? ['−', caja('primera', m.primera, 'la primera'), '=', caja('resto', mostrar(c.casilla), existe ? 'casilla' : 'no existe')] : [])]);
	if (existe) {
		flecha(l, conResta ? 'resto' : 'clave', c, tabla);
	}
}, m => `Casillas ocupadas: ${m.claves.length} de ${m.m}`);

/** Lo que comparten todas: la tabla, las que esperan y, si hay una clave en curso, su cuenta. */
function figura(dibujarCuenta, pie) {
	return (l, m) => {
		const tabla = dibujarTabla(l, m);
		if (m.calculo) {
			dibujarCuenta(l, m.calculo, m, tabla);
		}
		if (pie) {
			l.rotulo('pie', 0, tabla.abajo + 24, pie(m));
		}
		dibujarPendientes(l, m);
	};
}

// ---- La tabla ------------------------------------------------------------------

const anchoDe = dato => Math.ceil(medir(dato.v) + 16);

function dibujarTabla(l, m) {
	const todas = [...m.claves, ...m.pendientes.filter(Boolean), ...(m.calculo ? [m.calculo.dato] : [])];
	const w = Math.max(m.m > 12 ? 42 : 48, ...todas.map(anchoDe));
	const porRenglon = casillasPorRenglon(l, m, w);
	const alturas = alturasDeRenglones(m, porRenglon);
	const x = i => (i % porRenglon - (porRenglon - 1) / 2) * w;
	m.casillas.forEach((claves, i) => {
		const arriba = alturas[Math.floor(i / porRenglon)];
		const lados = i % porRenglon === 0 ? 'izq' : i === m.m - 1 || (i + 1) % porRenglon === 0 ? 'der' : 'ninguno';
		l.casilla(`t[${i}]`, x(i), arriba, { w, h: ALTO, indice: i, ladoIndice: 'arriba', lados, tono: claves.length ? 'normal' : 'vacio' });
		claves.forEach((dato, k) => {
			const y = arriba + (k === 0 ? 0 : ALTO / 2 + 8 + APILADA.alto / 2 + (k - 1) * APILADA.salto);
			l.valor(dato, x(i), y, { w: w - 10, h: k === 0 ? ALTO - 10 : APILADA.alto, tono: k === 0 ? 'normal' : 'b' });
		});
	});
	return { w, x, x1: x(0) - w / 2, x2: x(m.m - 1) + w / 2, renglones: alturas.length, abajo: alturas.at(-1) + ALTO / 2 };
}

/** Una tabla demasiado ancha se vería diminuta: se parte en renglones iguales. */
function casillasPorRenglon(l, m, w) {
	if (m instanceof PorMultiplicacion) {
		return m.m; // La regla de 0 a 1 va de punta a punta: aquí no se puede partir.
	}
	const caben = Math.max(4, Math.floor((l.estrecho ? ANCHO_MAXIMO_MOVIL : ANCHO_MAXIMO) / w));
	return Math.ceil(m.m / Math.ceil(m.m / caben));
}

/** A qué altura va cada renglón, dejando sitio a las claves apiladas del anterior. */
function alturasDeRenglones(m, porRenglon) {
	const alturas = [0];
	for (let desde = 0; desde + porRenglon < m.m; desde += porRenglon) {
		const apiladas = Math.max(1, ...m.casillas.slice(desde, desde + porRenglon).map(c => c.length)) - 1;
		alturas.push(alturas.at(-1) + ALTO + 36 + apiladas * APILADA.salto);
	}
	return alturas;
}

/** Las que esperan, en filas por encima de todo. Cada una conserva su hueco hasta el final. */
function dibujarPendientes(l, m) {
	if (!m.pendientes.some(Boolean)) {
		return;
	}
	const w = Math.max(44, ...m.claves.concat(m.pendientes.filter(Boolean)).map(anchoDe)) + 6;
	const porFila = Math.max(4, Math.floor((l.estrecho ? 440 : 620) / w));
	const filas = Math.ceil(m.pendientes.length / porFila);
	const base = sobreLaCuenta(m) - 74;
	const centros = [];
	m.pendientes.forEach((dato, k) => {
		const f = Math.floor(k / porFila);
		const enFila = Math.min(porFila, m.pendientes.length - f * porFila);
		const cx = (k % porFila - (enFila - 1) / 2) * w;
		const cy = base - (filas - 1 - f) * 38;
		if (dato) {
			l.valor(dato, cx, cy, { w: w - 6, h: 32, tono: 'a' });
			centros.push({ cx, cy });
		}
	});
	const primera = centros.filter(c => c.cy === centros[0].cy);
	l.rotulo('espera', (primera[0].cx + primera.at(-1).cx) / 2, primera[0].cy - 28, 'esperan turno');
}

/** El renglón más alto de la cuenta de cada variante. */
function sobreLaCuenta(m) {
	if (m.trozo || m.metodo) {
		return LEJOS - 14;
	}
	return m instanceof PorMultiplicacion ? REGLA - 70 : CERCA;
}

// ---- Las cuentas ---------------------------------------------------------------

/** Una caja con su nombre encima. Mientras no se sabe el número, muestra una interrogación. */
const caja = (id, valor, nombre, sabido = true) => ({ id, texto: String(valor), nombre, sabido });

/** La caja de la clave. Cuando la clave ya se ha ido a la tabla, queda su copia escrita. */
function clave(c, m) {
	const guardada = m.casillas[c.casilla]?.includes(c.dato);
	return { ...caja('clave', c.dato.v, 'clave'), dato: guardada ? null : c.dato };
}

const cociente = (m, veces, resto, sabeVeces, sabeResto) => [
	caja('veces', veces, 'veces', sabeVeces), '×', caja('tamano', m, 'casillas'), '+', caja('resto', resto, 'resto', sabeResto)
];

/** El renglón que comparten el plegado y la suma de letras: total = veces × casillas + resto. */
function dibujarTotal(l, c, m, tabla) {
	const listo = c.fase === 'casilla';
	renglon(l, CERCA, [caja('total', c.total, 'suma', listo || c.fase === 'total'), '=', ...cociente(m.m, c.veces, c.casilla, listo, listo)]);
	flecha(l, 'resto', c, tabla);
}

/** Cajas y signos, uno detrás de otro y centrados. */
function renglon(l, y, partes) {
	const ancho = p => (typeof p === 'string' ? 26 : p.w ?? Math.max(52, Math.ceil(medir(p.texto)) + 22));
	let x = -partes.reduce((s, p) => s + ancho(p), 0) / 2;
	partes.forEach((p, k) => {
		const w = ancho(p);
		const cx = x + w / 2;
		x += w;
		if (typeof p === 'string') {
			l.rotulo(`signo${y}.${k}`, cx, y, p, { clase: 'dato' });
		}
		else if (p.cifras) {
			p.cifras.forEach((d, j) => l.valor(d, cx + (j - (p.cifras.length - 1) / 2) * 30, y, { w: 27, h: 34, tono: p.tono }));
		}
		else {
			l.nodo(p.id, cx, y, { texto: p.dato ? '' : p.sabido ? p.texto : '?', forma: 'caja', w, h: 38, tono: p.sabido ? 'normal' : 'tenue' });
			l.rotulo(`${p.id}.nombre`, cx, y - 36, p.nombre);
			if (p.dato) {
				l.valor(p.dato, cx, y, { w, h: 38 });
			}
		}
	});
}

/** Del resultado a la casilla que le toca. Con varios renglones cruzaría la tabla, y no se dibuja. */
function flecha(l, desde, c, tabla) {
	if (c.fase === 'casilla' && tabla.renglones === 1) {
		l.arista('destino', desde, `t[${c.casilla}]`, { puerto: 'abajo', puertoFin: { lado: 'arriba', dy: -24 } });
	}
}

/** La tabla vista como una regla de 0 a 1: los decimales son un punto en ella. */
function dibujarRegla(l, c, m, { x1, x2, w, x }) {
	const y = REGLA;
	l.linea('regla', x1, y, x2, y);
	for (let i = 0; i <= m.m; i++) {
		l.linea(`marca${i}`, x1 + i * w, y - 5, x1 + i * w, y + 5);
	}
	l.rotulo('cero', x1 - 12, y, 0, { clase: 'mono' });
	l.rotulo('uno', x2 + 12, y, 1, { clase: 'mono' });
	if (c.fase !== 'casilla') {
		return;
	}
	const px = x1 + c.fraccion * (x2 - x1);
	l.linea('recorrido', x1, y, px, y, { estado: 'activo' });
	l.nodo('marca', px, y, { forma: 'punto', w: 11, h: 11, tono: 'tinta' });
	l.arista('destino', 'marca', `t[${c.casilla}]`, { puerto: 'abajo', puertoFin: { lado: 'arriba', dx: px - x(c.casilla), dy: -24 } });
}

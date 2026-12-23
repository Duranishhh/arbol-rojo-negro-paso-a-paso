// El directorio, las cubetas y las flechas que los unen. Cada cubeta se dibuja
// frente a la primera entrada que la señala, así que al duplicar el directorio las
// entradas nuevas miran hacia atrás hasta que les toca una cubeta propia.
//
// Hay dos colocaciones, con el directorio arriba o a la izquierda. Cada una dice
// solo dónde va cada cosa; dibujarla es igual en las dos.

import { CIFRAS, enBinario, finalDe } from './modelo.js';

const BIT = { w: 24, h: 30 };
/** Ancho de la cuenta de arriba: la clave, el igual y sus cifras. */
const CLAVE = 48;
const IGUAL = 26;
const CUENTA = CLAVE + IGUAL + CIFRAS * BIT.w;
/** Lo que se aparta de la anterior, como mucho, la punta de cada flecha que llega de lejos. */
const ABANICO = 9;

/** El directorio en una fila y las cubetas debajo, de pie. */
function apaisada(m) {
	const paso = m.global < 4 ? 64 : 58;
	const alto = 30;
	// Con 16 entradas hay flechas muy tumbadas: se baja todo lo que las cubetas dejan libre.
	const arriba = m.global < 4 ? 98 : 240 - m.capacidad * alto;
	const marco = { w: paso - 8, h: m.capacidad * alto + 8 };
	const abajo = arriba + marco.h;
	const x = i => i * paso;
	const margen = -paso / 2 - 16;
	const ancho = x(m.directorio.length - 1);
	return {
		entrada: { w: paso, h: 32, lados: ['izq', 'der'], en: i => [x(i), 0], rotulo: i => [x(i), -30] },
		marco: { ...marco, en: c => [x(c.final), arriba + marco.h / 2] },
		plaza: { w: marco.w - 8, h: alto, lados: ['arriba', 'abajo'], en: (c, k) => [x(c.final), arriba + 4 + alto * (k + 0.5)] },
		llegada: (k, cuantas) => ({ lado: 'arriba', dx: abanico(k, cuantas, marco.w / 2 - 5) }),
		final: c => [x(c.final), abajo + 18],
		local: c => [x(c.final), abajo + 42],
		titulos: [
			['global', margen, 0, `Profundidad global: ${m.global}`, 'fin'],
			['finales', margen, abajo + 18, 'Claves que acaban en', 'fin'],
			['locales', margen, abajo + 42, 'Profundidad local', 'fin']
		],
		cuenta: i => [dentro(x(i) - CUENTA + m.global * BIT.w / 2, ancho), -104],
		conFlecha: true
	};
}

/** El directorio en una columna y las cubetas a su derecha, tumbadas: para pantallas estrechas. */
function vertical(m) {
	// Con 16 entradas se aprietan las filas, para que en el móvil la letra no quede diminuta.
	const paso = m.global < 4 ? 40 : 30;
	const plaza = 42;
	const izquierda = 118;
	const marco = { w: m.capacidad * plaza + 8, h: m.global < 4 ? 36 : 28 };
	const derecha = izquierda + marco.w;
	const y = i => i * paso;
	return {
		entrada: { w: 40, h: paso, lados: ['arriba', 'abajo'], en: i => [0, y(i)], rotulo: i => [m.global < 4 ? -42 : -47, y(i)] },
		marco: { ...marco, en: c => [izquierda + marco.w / 2, y(c.final)] },
		plaza: { w: plaza, h: marco.h - (m.global < 4 ? 8 : 4), lados: ['izq', 'der'], en: (c, k) => [izquierda + 4 + plaza * (k + 0.5), y(c.final)] },
		llegada: (k, cuantas) => ({ lado: 'izq', dy: abanico(k, cuantas, marco.h / 2 - 4) }),
		final: c => [derecha + (m.global < 4 ? 30 : 36), y(c.final)],
		local: c => [derecha + 76, y(c.final)],
		titulos: [
			['global', -62, -paso / 2 - 18, `Profundidad global: ${m.global}`, 'inicio'],
			['locales', derecha + 90, -paso / 2 - 18, 'Final y profundidad local', 'fin']
		],
		cuenta: () => [(derecha - CUENTA) / 2, -86],
		conFlecha: false
	};
}

/** Las flechas que llegan a una misma cubeta se abren en abanico, para que se puedan contar. */
function abanico(k, cuantas, tope) {
	return k * Math.min(ABANICO, tope / Math.max(1, cuantas - 1));
}

/** Dónde empieza la cuenta: sobre su entrada, sin salirse del directorio. Si es más ancha que él, centrada. */
function dentro(x, ancho) {
	return ancho < CUENTA ? (ancho - CUENTA) / 2 : Math.max(-20, Math.min(ancho + 20 - CUENTA, x));
}

export const dibujar = (l, m) => dibujarTabla(l, m, apaisada(m));
export const dibujarVertical = (l, m) => dibujarTabla(l, m, vertical(m));

function dibujarTabla(l, m, sitio) {
	sitio.titulos.forEach(([id, x, y, texto, ancla]) => l.rotulo(id, x, y, texto, { clase: 'titulo', ancla }));
	const cubetas = [...new Set([...m.cubetas(), ...(m.suelta ? [m.suelta] : [])])];
	cubetas.forEach(c => dibujarCubeta(l, m, c, sitio));
	m.directorio.forEach((_, i) => dibujarEntrada(l, m, i, sitio));
	if (m.actual) {
		dibujarClave(l, m, sitio);
	}
}

function dibujarEntrada(l, m, i, { entrada, llegada }) {
	const cubeta = m.directorio[i];
	const ultimo = m.directorio.length - 1;
	l.casilla(`dir[${i}]`, ...entrada.en(i), { w: entrada.w, h: entrada.h, lados: i === 0 ? entrada.lados[0] : i === ultimo ? entrada.lados[1] : 'ninguno' });
	l.rotulo(`bits${i}`, ...entrada.rotulo(i), enBinario(i, m.global), { clase: 'dato' });
	l.nodo(`salida${i}`, ...entrada.en(i), { forma: 'punto', w: 5, h: 5, tono: 'tinta' });
	const hermanas = m.entradasDe(cubeta);
	l.arista(`dir[${i}].sig`, `dir[${i}]`, cubeta.id, { puerto: 'centro', puertoFin: llegada(hermanas.indexOf(i), hermanas.length) });
}

function dibujarCubeta(l, m, c, { marco, plaza, final, local }) {
	l.region(c.id, ...marco.en(c), marco.w, marco.h);
	for (let k = 0; k < m.capacidad; k++) {
		const lados = k === 0 ? plaza.lados[0] : k === m.capacidad - 1 ? plaza.lados[1] : 'ninguno';
		l.casilla(`${c.id}[${k}]`, ...plaza.en(c, k), { w: plaza.w, h: plaza.h, lados, tono: c.claves[k] ? 'normal' : 'vacio' });
	}
	const enReparto = m.reparto && (c === m.reparto.vieja || c === m.reparto.nueva);
	c.claves.forEach((d, k) => {
		const [x, y] = plaza.en(c, k);
		if (enReparto) {
			// El bit que decide, del mismo color que los que mira el directorio.
			l.valor(d, x - 8, y, { w: 25, h: plaza.h - 6, exacto: true });
			l.nodo(`${d.id}.bit`, x + 13, y, { texto: enBinario(finalDe(d.v, c.local), c.local)[0], forma: 'caja', w: 15, h: Math.min(20, plaza.h - 6), tono: 'b' });
		}
		else {
			l.valor(d, x, y, { w: plaza.w - 8, h: plaza.h - 6 });
		}
	});
	l.rotulo(`${c.id}.final`, ...final(c), m.nombre(c).texto, { clase: 'dato' });
	l.rotulo(`${c.id}.local`, ...local(c), c.local, { clase: 'dato' });
}

/** La clave en binario. Los bits que mira el directorio, en color. */
function dibujarClave(l, m, { cuenta, conFlecha }) {
	const { actual, global } = m;
	const i = finalDe(actual.v, global);
	const [x, y] = cuenta(i);
	const bits = x + CLAVE + IGUAL;
	l.nodo(actual.id, x + CLAVE / 2, y, { texto: actual.v, forma: 'caja', w: CLAVE, h: 34 });
	l.rotulo('igual', x + CLAVE + IGUAL / 2, y, '=', { clase: 'dato' });
	[...enBinario(actual.v)].forEach((bit, k) => {
		const lados = k === 0 ? 'izq' : k === CIFRAS - 1 ? 'der' : 'ninguno';
		l.casilla(`bit${k}`, bits + BIT.w * (k + 0.5), y, { ...BIT, texto: bit, lados, tono: k >= CIFRAS - global ? 'b' : 'vacio' });
	});
	if (conFlecha) {
		l.ancla('final', bits + BIT.w * (CIFRAS - global / 2), y, global * BIT.w, BIT.h);
		l.arista('mirada', 'final', `bits${i}`, { puerto: 'abajo', puertoFin: 'arriba' });
	}
}

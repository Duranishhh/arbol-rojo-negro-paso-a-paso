// Las cubetas seguidas, cada una con su número y con la división que le toca. El
// color del número dice cómo está: ya dividida, esperando su turno o recién nacida.
//
// Hay dos colocaciones, con las cubetas de pie o tumbadas. Cada una dice solo dónde
// va cada cosa; dibujarla es igual en las dos.

import { anchoNodo } from '../../../vista/medidas.js';

const ALTO = 26;
/** Entre el borde de una página y sus plazas. */
const BORDE = 4;
const LEYENDA = [['a', 'ya dividida'], ['normal', 'espera su turno'], ['c', 'nueva en esta ronda']];

/** Lo ancho de una plaza: tienen que caber la clave y, al repartir, su resto al lado. */
const anchoPlaza = m => (m.valores().some(v => v > 99) ? 58 : 48);

/** Cada cubeta es una columna, y el desbordamiento cuelga hacia abajo. */
function dePie(m) {
	const largo = anchoPlaza(m);
	const paso = largo + 16;
	const marco = { w: largo + 2 * BORDE, h: m.capacidad * ALTO + 2 * BORDE };
	const salto = marco.h + 26;
	const x = i => i * paso;
	const margen = -paso / 2 - 14;
	return {
		numero: i => [x(i), -46],
		entre: i => [x(i), -17, 'medio'],
		marco: { ...marco, en: (i, k) => [x(i), marco.h / 2 + k * salto] },
		plaza: { w: largo, h: ALTO, lados: ['arriba', 'abajo'], en: (i, k, j) => [x(i), k * salto + BORDE + ALTO * (j + 0.5)] },
		turno: 'arriba',
		titulos: [['ronda', margen, -104], ['ocupacion', margen, -83]],
		ancla: 'fin',
		guia: [['numeros', margen, -46, 'Cubeta'], ['restos', margen, -17, 'Resto de dividir']],
		desbordes: m.colgadas() > 0 ? [['desborde', margen, marco.h + salto / 2]] : [],
		leyenda: k => [margen - 8, 16 + 24 * k],
		// La cuenta que vale, sobre su cubeta. Si antes hubo otra que no bastaba, a su izquierda.
		cuentas: (anchos, i) => {
			const valida = [Math.max(x(i), anchos.at(-1) / 2 - paso / 2 + 4), -146];
			return anchos.length === 1 ? [valida] : [[margen - anchos[0] / 2, -146], valida];
		},
		flechaEn: x
	};
}

/** Cada cubeta es una fila y el desbordamiento va debajo, en otra fila: para pantallas estrechas. */
function tumbadas(m) {
	const paso = 40;
	const salto = 52;
	const largo = anchoPlaza(m);
	const inicio = 96;
	const marco = { w: m.capacidad * largo + 2 * BORDE, h: ALTO + 2 * BORDE };
	const izquierda = -88;
	// Cada cubeta baja a las siguientes tanto como ocupa lo que le cuelga.
	const filas = [];
	const desbordes = [];
	let abajo = 0;
	m.cubetas.forEach((_, i) => {
		filas.push(abajo);
		m.paginas(i).slice(1).forEach((p, k) => desbordes.push([`desborde.${p.id}`, inicio - 10, filas[i] + (k + 1) * salto]));
		abajo += paso + (m.paginas(i).length - 1) * salto;
	});
	const y = i => filas[i];
	return {
		numero: i => [0, y(i)],
		entre: i => [34, y(i), 'inicio'],
		marco: { ...marco, en: (i, k) => [inicio + marco.w / 2, y(i) + k * salto] },
		plaza: { w: largo, h: ALTO, lados: ['izq', 'der'], en: (i, k, j) => [inicio + BORDE + largo * (j + 0.5), y(i) + k * salto] },
		turno: 'izq',
		titulos: [['ronda', izquierda, -102], ['ocupacion', izquierda, -80]],
		ancla: 'inicio',
		guia: [],
		desbordes,
		leyenda: k => [izquierda + 8 + [0, 94, 222][k], abajo + 4],
		// Las dos cuentas, una al lado de la otra.
		cuentas: anchos => anchos.map((w, k) => [izquierda + w / 2 + (k > 0 ? anchos[0] + 10 : 0), -46]),
		flechaEn: null
	};
}

export const dibujar = (l, m) => dibujarTabla(l, m, dePie(m));
export const dibujarTumbada = (l, m) => dibujarTabla(l, m, tumbadas(m));

function dibujarTabla(l, m, sitio) {
	dibujarRotulos(l, m, sitio);
	m.cubetas.forEach((_, i) => {
		dibujarNumero(l, m, i, sitio);
		m.paginas(i).forEach((pagina, k) => dibujarPagina(l, m, pagina, i, k, sitio));
	});
	l.puntero('turno', `num[${m.turno}]`, { fijo: true, lado: sitio.turno });
	if (m.calculo) {
		dibujarCuentas(l, m, sitio);
	}
}

function dibujarRotulos(l, m, { titulos, ancla, guia, desbordes, leyenda }) {
	const textos = [
		`Ronda ${m.ronda}: de ${m.inicio} a ${2 * m.inicio} cubetas`,
		`Ocupación: ${m.claves().length} de ${m.cubetas.length * m.capacidad} (${m.ocupacion()} %)`
	];
	titulos.forEach(([id, x, y], k) => l.rotulo(id, x, y, textos[k], { clase: 'titulo', ancla }));
	guia.forEach(([id, x, y, texto]) => l.rotulo(id, x, y, texto, { clase: 'nota', ancla: 'fin' }));
	desbordes.forEach(([id, x, y]) => l.rotulo(id, x, y, 'Desbordamiento', { clase: 'nota', ancla: 'fin' }));
	LEYENDA.forEach(([tono, texto], k) => {
		const [x, y] = leyenda(k);
		const lado = ancla === 'fin' ? -1 : 1;
		l.casilla(`muestra-${tono}`, x, y, { w: 16, h: 16, tono });
		l.rotulo(`nombre-${tono}`, x + lado * 14, y, texto, { ancla });
	});
}

function dibujarNumero(l, m, i, { numero, entre }) {
	const nueva = i >= m.inicio;
	const dividida = i < m.turno;
	l.casilla(`num[${i}]`, ...numero(i), { w: 44, h: 26, texto: i, tono: nueva ? 'c' : dividida ? 'a' : 'normal' });
	const [x, y, ancla] = entre(i);
	l.rotulo(`entre${i}`, x, y, `entre ${nueva || dividida ? 2 * m.inicio : m.inicio}`, { ancla });
}

function dibujarPagina(l, m, pagina, i, k, { marco, plaza }) {
	l.region(pagina.id, ...marco.en(i, k), marco.w, marco.h);
	if (pagina.sig) {
		l.arista(`${pagina.id}.sig`, pagina.id, pagina.sig.id, { puerto: 'abajo', puertoFin: 'arriba' });
	}
	for (let j = 0; j < m.capacidad; j++) {
		const lados = j === 0 ? plaza.lados[0] : j === m.capacidad - 1 ? plaza.lados[1] : 'ninguno';
		l.casilla(`${pagina.id}[${j}]`, ...plaza.en(i, k, j), { w: plaza.w, h: plaza.h, lados, tono: pagina.claves[j] ? 'normal' : 'vacio' });
	}
	const { reparto } = m;
	pagina.claves.forEach((d, j) => {
		const [x, y] = plaza.en(i, k, j);
		if (reparto && (i === reparto.vieja || i === reparto.nueva)) {
			// El resto entre el doble, con el color de la cubeta a la que lleva.
			const resto = d.v % reparto.doble;
			const w = resto > 9 ? 20 : 14;
			l.valor(d, x - w / 2, y, { w: plaza.w - w - 5, h: plaza.h - 4, exacto: true });
			l.nodo(`${d.id}.resto`, x + plaza.w / 2 - w / 2 - 1, y, { texto: resto, forma: 'caja', w, h: 18, tono: resto === reparto.nueva ? 'c' : 'a' });
		}
		else {
			l.valor(d, x, y, { w: plaza.w - 6, h: plaza.h - 4 });
		}
	});
}

/** Una cuenta, o las dos cuando la primera no basta. La flecha sale de la última. */
function dibujarCuentas(l, m, sitio) {
	const { dato, cuentas } = m.calculo;
	const textos = cuentas.map(c => `${dato.v} ÷ ${c.entre} = ${Math.floor(dato.v / c.entre)}, resto ${c.resto}`);
	const donde = cuentas.at(-1).resto;
	const ids = [dato.id, 'cuenta2'];
	const lugares = sitio.cuentas(textos.map(t => anchoNodo(t)), donde);
	lugares.forEach(([x, y], k) => l.nodo(ids[k], x, y, { texto: textos[k], forma: 'caja', h: 34 }));
	if (sitio.flechaEn) {
		// Si la cubeta tiene el turno, la flecha llega a su letrero en vez de taparlo.
		const destino = donde === m.turno ? 'puntero:turno' : `num[${donde}]`;
		l.arista('cuenta', ids[cuentas.length - 1], destino, { puerto: { lado: 'abajo', dx: sitio.flechaEn(donde) - lugares.at(-1)[0] }, puertoFin: 'arriba' });
	}
}

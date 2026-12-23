// Arriba, la palabra y la huella que todavía no tiene sitio, con flechas a sus
// cubetas, y al lado la cuenta en binario que da la otra. En el centro, la tabla.
// Y aparte, lo que el filtro no guarda: la lista de palabras añadidas.

import { cubeta } from './modelo.js';
import { medir } from '../../../vista/medidas.js';

const ALTO = 36;
const AIRE = -92;
const PANEL = -124;
const LETRA = { alto: 30, salto: 38 };

const enBinario = (n, cifras) => [...n.toString(2).padStart(cifras, '0')];

/** Arriba van la huella y la cuenta, una a cada lado: así las flechas pasan por debajo de la cuenta. */
function medidas(m, estrecho) {
	const salto = estrecho ? 46 : 64;
	return {
		casilla: salto - 12,
		x: i => (i - (m.cubetas.length - 1) / 2) * salto,
		abajo: (m.cubetas[0].length - 0.5) * ALTO,
		cifras: Math.log2(m.cubetas.length),
		huella: estrecho ? -50 : -110,
		cuenta: estrecho ? { x: 118, cifra: 25, rotulos: ['cubeta', 'cambian', 'otra'] } : { x: 188, cifra: 27, rotulos: ['cubeta', 'cifras que cambian', 'otra cubeta:'] }
	};
}

export function dibujar(l, m) {
	const medida = medidas(m, l.estrecho);
	// El sitio de arriba se guarda siempre, para que la tabla no salte al empezar y al acabar.
	l.reserva('arriba', 0, (PANEL - 42 + AIRE) / 2, 360, AIRE - PANEL + 42);
	dibujarTabla(l, m, medida);
	if (m.palabra) {
		dibujarPalabra(l, m, medida);
	}
	if (m.enAire) {
		dibujarEnAire(l, m, medida);
	}
	if (m.cuentaCubeta) {
		dibujarCuenta(l, m, medida);
	}
	const medidor = medida.abajo + 62;
	l.rotulo('medidor.0', 0, medidor, `Huellas guardadas: ${m.guardadas.length} de ${m.sitios} sitios.`);
	l.rotulo('medidor.1', 0, medidor + 20, `Falsos positivos que cabe esperar: ${m.falsos} de cada 100.`);
	dibujarLista(l, m, l.estrecho
		? { x: 0, y: medidor + 62, ancho: 364, minimo: 1, nota: ['El filtro no las guarda: son para ver si acierta.'] }
		: { x: 420, y: -96, ancho: 240, minimo: 4, nota: ['El filtro no las guarda: están', 'aquí para que veas si acierta.'] });
}

/** Las cubetas a las que puede ir la huella que se está tratando. */
const candidatas = m => m.enAire?.destinos ?? [];

function dibujarTabla(l, m, { casilla, x, abajo, cifras }) {
	const alto = m.cubetas[0].length * ALTO;
	const marcadas = candidatas(m);
	m.cubetas.forEach((ranuras, i) => {
		l.region(cubeta(i), x(i), (alto - ALTO) / 2, casilla + 8, alto + 8, { tono: marcadas.includes(i) ? 'a' : 'normal' });
		l.ancla(`boca[${i}]`, x(i), -ALTO / 2 - 6);
		ranuras.forEach((dato, j) => {
			l.casilla(`c[${i},${j}]`, x(i), j * ALTO, { w: casilla, h: ALTO, tono: dato ? 'normal' : 'vacio' });
			if (dato) {
				l.valor(dato, x(i), j * ALTO, { w: casilla - 6, h: ALTO - 8, tono: 'a', exacto: true });
			}
		});
		l.rotulo(`numero[${i}]`, x(i), abajo + 18, i, { clase: 'fuerte' });
		l.rotulo(`binario[${i}]`, x(i), abajo + 37, enBinario(i, cifras).join(''), { clase: 'mono' });
	});
}

function dibujarPalabra(l, m, medida) {
	const w = Math.ceil(medir(m.palabra.v) + 20);
	l.valor(m.palabra, medida.huella - 46 - w / 2, AIRE, { w, h: LETRA.alto, tono: 'b' });
	if (m.enAire?.propia) {
		l.arista('saca', m.palabra.id, m.enAire.dato.id, { tono: 'tenue' });
	}
}

function dibujarEnAire(l, { enAire }, { huella }) {
	const { dato, propia, destinos } = enAire;
	l.valor(dato, huella, AIRE, { w: 40, h: LETRA.alto, tono: 'a', exacto: true });
	l.rotulo('aire', huella, AIRE - 29, propia ? 'su huella' : 'sin sitio');
	destinos.forEach((c, i) => l.arista(`va${i}`, dato.id, `boca[${c}]`));
}

/** El XOR, columna a columna: en color, las cifras que cambian. */
function dibujarCuenta(l, { cuentaCubeta }, { cifras, cuenta }) {
	const { x, cifra, rotulos } = cuenta;
	const { de, cambio, a } = cuentaCubeta;
	const deCambio = enBinario(cambio, cifras);
	const filas = [`${rotulos[0]} ${de}`, rotulos[1], `${rotulos[2]} ${a}`];
	[de, cambio, a].forEach((numero, f) => {
		const y = PANEL + (f - 1) * cifra;
		l.rotulo(`cuenta[${f}]`, x - cifra / 2 - 8, y, filas[f], { ancla: 'fin' });
		enBinario(numero, cifras).forEach((digito, k) => l.casilla(`cifra[${f},${k}]`, x + k * cifra, y, {
			w: cifra, h: cifra, texto: digito, tono: deCambio[k] === '1' ? 'b' : 'normal'
		}));
	});
}

function dibujarLista(l, { palabras }, { x, y, ancho, minimo, nota }) {
	const anchoDe = dato => Math.ceil(medir(dato.v) + 20);
	const columnas = Math.max(2, Math.min(Math.floor((ancho - 8) / (Math.max(70, ...palabras.map(anchoDe)) + 8)), 4));
	const filas = Math.max(minimo, Math.ceil(palabras.length / columnas));
	const alto = filas * LETRA.salto + 8;
	const paso = (ancho - 8) / columnas;
	l.rotulo('lista.titulo', x, y - 14, 'Palabras añadidas', { clase: 'titulo' });
	l.region('lista', x, y + alto / 2, ancho, alto, { trazo: 'discontinuo' });
	palabras.forEach((dato, k) => {
		const cx = x + (k % columnas - (columnas - 1) / 2) * paso;
		l.valor(dato, cx, y + 4 + (Math.floor(k / columnas) + 0.5) * LETRA.salto, { w: anchoDe(dato), h: LETRA.alto, tono: 'b' });
	});
	if (palabras.length === 0) {
		l.rotulo('ninguna', x, y + alto / 2, 'ninguna todavía');
	}
	nota.forEach((linea, i) => l.rotulo(`lista.nota.${i}`, x, y + alto + 16 + i * 19, linea));
}

import { mostrar } from '../../../nucleo/textos.js';
import { ultimoUno, enBinario, tramoDe } from './modelo.js';

// De arriba abajo: los valores, una barra por casilla que tapa justo lo que esa
// casilla suma, y el arreglo donde se guardan las sumas. Cada barra cae sobre su
// casilla por el extremo derecho, porque el tramo de la casilla i acaba en i.

const ALTO = 40;
const BARRA = { alto: 23, salto: 28 };
const Y_BARRAS = 46;
const CIFRA = 7.3;

export const dibujarAlLado = (l, m, ajustes) => dibujar(l, m, ajustes, false);
export const dibujarDebajo = (l, m, ajustes) => dibujar(l, m, ajustes, true);

function dibujar(l, m, { binario = true } = {}, debajo) {
	const n = m.tamano;
	const w = n > 10 ? 47 : 54;
	const x = i => (i - (n + 1) / 2) * w;
	const niveles = Math.floor(Math.log2(n)) + 1;
	const yArbol = Y_BARRAS + niveles * BARRA.salto + 22;
	const pie = yArbol + ALTO / 2 + (binario ? 45 : 24);

	dibujarValores(l, m, x, w);
	dibujarBarras(l, m, x, w, niveles, yArbol);
	dibujarArbol(l, m, x, w, yArbol);
	if (binario) {
		dibujarBinarios(l, m, x, yArbol + ALTO / 2 + 33);
	}
	dibujarSaltos(l, m, x, yArbol, pie);
	const borde = x(0) - w / 2 - 10;
	l.rotulo('rotulo-valores', borde, 0, 'valores', { ancla: 'fin' });
	l.rotulo('rotulo-barras', borde, Y_BARRAS + (niveles - 1) / 2 * BARRA.salto, debajo ? 'qué cubre' : 'qué cubre cada una', { ancla: 'fin' });
	l.rotulo('rotulo-arbol', borde, yArbol, 'árbol', { ancla: 'fin' });

	if (m.cuentas.length > 0) {
		const ancho = anchoDeCuenta(m);
		const [cx, cy] = debajo ? [-ancho / 2, pie + 106] : [x(n) + w / 2 + 44, 6];
		dibujarCuentas(l, m, cx, cy, ancho);
	}
}

const ladosDe = (i, n) => (n === 1 ? 'todos' : i === 1 ? 'izq' : i === n ? 'der' : 'ninguno');

function dibujarValores(l, m, x, w) {
	const n = m.tamano;
	for (let i = 1; i <= n; i++) {
		l.casilla(`a[${i}]`, x(i), 0, { w, h: ALTO, indice: i, ladoIndice: 'arriba', lados: ladosDe(i, n) });
		l.valor(m.valores[i], x(i), 0, { w: w - 12, h: ALTO - 12 });
	}
	for (const { id, desde, hasta, texto, piso } of m.corchetes) {
		l.tramo(`corchete.${id}`, x(desde) - w / 2 + 3, x(hasta) + w / 2 - 3, -ALTO / 2 - 26 - piso * 31, texto);
	}
}

/** Las barras más largas, arriba. Así ninguna estorba a la línea que baja a su casilla. */
function dibujarBarras(l, m, x, w, niveles, yArbol) {
	for (let i = 1; i <= m.tamano; i++) {
		const [desde, hasta] = tramoDe(i);
		const y = Y_BARRAS + (niveles - 1 - Math.log2(ultimoUno(i))) * BARRA.salto;
		const aMedias = m.aMedias.includes(i);
		l.region(`tramo${i}`, (x(desde) + x(hasta)) / 2, y, (hasta - desde + 1) * w - 6, BARRA.alto, {
			texto: desde === hasta ? hasta : `${desde} a ${hasta}`, trazo: aMedias ? 'discontinuo' : 'solido'
		});
		l.linea(`baja${i}`, x(i), y + BARRA.alto / 2, x(i), yArbol - ALTO / 2, { tono: 'tenue' });
	}
}

/** Los dos sitios sin casilla a los que se puede saltar: el 0 y más allá del final. */
const xFuera = (m, x, i) => (i === 0 ? x(0) - 6 : x(m.tamano + 1) + 14);

function dibujarArbol(l, m, x, w, y) {
	const n = m.tamano;
	// El hueco 0 no guarda nada, pero es donde acaban los saltos al sumar.
	l.casilla('s[0]', xFuera(m, x, 0), y, { w: w - 12, h: ALTO - 8, indice: 0, tono: 'tenue', lados: 'todos' });
	for (let i = 1; i <= n; i++) {
		l.casilla(`s[${i}]`, x(i), y, { w, h: ALTO, indice: i, lados: ladosDe(i, n) });
		l.valor(m.arbol[i], x(i), y, { w: w - 12, h: ALTO - 12, tono: m.aMedias.includes(i) ? 'tenue' : 'normal' });
	}
	const fuera = m.saltos.find(s => s.a > n)?.a;
	if (fuera) {
		l.casilla(`s[${fuera}]`, xFuera(m, x, fuera), y, { w: w - 12, h: ALTO - 8, indice: fuera, tono: 'tenue', lados: 'todos' });
	}
}

/** El número en binario, con su último 1 y los ceros de detrás en una etiqueta aparte. */
function dibujarBinarios(l, m, x, y) {
	for (let i = 1; i <= m.tamano; i++) {
		const cola = enBinario(ultimoUno(i));
		const cabeza = enBinario(i).slice(0, -cola.length);
		const corte = x(i) + (cabeza.length - cola.length) * CIFRA / 2;
		if (cabeza) {
			l.rotulo(`cabeza${i}`, corte - 5, y, cabeza, { clase: 'mono', ancla: 'fin' });
		}
		const [cx, w] = [corte + cola.length * CIFRA / 2 + 2, cola.length * CIFRA + 6];
		if (m.mirada === i) {
			l.region('mirada', x(i), y, enBinario(i).length * CIFRA + 26, 26, { estado: 'activo' });
		}
		l.casilla(`cola${i}`, cx, y, { w, h: 18, texto: cola, mono: true, lados: 'todos' });
	}
}

/** Las flechas van por debajo; las más largas, más hondas. */
function dibujarSaltos(l, m, x, yArbol, pie) {
	const seSale = i => i < 1 || i > m.tamano;
	for (const i of new Set(m.saltos.flatMap(s => [s.de, s.a]))) {
		l.ancla(`pie${i}`, seSale(i) ? xFuera(m, x, i) : x(i), seSale(i) ? yArbol + ALTO / 2 + 20 : pie);
	}
	m.saltos.forEach(({ de, a }, k) => {
		const largo = Math.abs(a - de);
		const haciaDelante = a > de ? 1 : -1;
		const desvio = -10 + Math.min(largo, 4) * 5;
		l.reserva(`fondo${k}`, 0, pie + 30 + desvio, 1, 24);
		l.arista(`salto${k}`, `pie${de}`, `pie${a}`, {
			ruta: 'bajo', puerto: { dx: 6 * haciaDelante }, puertoFin: { dx: -6 * haciaDelante }, desvio,
			peso: `${haciaDelante > 0 ? '+' : '−'}${largo}`, estado: k === m.saltos.length - 1 ? 'activo' : undefined
		});
	});
}

// ---- La cuenta ------------------------------------------------------------------

const CAJA = { w: 46, h: 34 };
const PASO = CAJA.w + 20;

/** Lo que ocupará la cuenta más larga posible, para que nada salte al crecer. */
function anchoDeCuenta(m) {
	const partes = Math.max(2, Math.floor(Math.log2(m.tamano + 1)));
	return partes * PASO + CAJA.w + 10;
}

function dibujarCuentas(l, m, x, y, ancho) {
	l.reserva('sitio-cuenta', x + ancho / 2, y, ancho, 1);
	m.cuentas.forEach((cuenta, f) => {
		const cy = y + f * 80;
		l.rotulo(`${cuenta.id}.titulo`, x, cy - 32, cuenta.titulo, { ancla: 'inicio' });
		cuenta.partes.forEach((dato, k) => {
			const cx = x + CAJA.w / 2 + k * PASO;
			if (k > 0) {
				l.rotulo(`${cuenta.id}.signo${k}`, cx - PASO / 2, cy, cuenta.signo, { clase: 'fuerte' });
			}
			caja(l, `${cuenta.id}[${k}]`, dato, cx, cy);
		});
		if (cuenta.partes.length > 1) {
			const cx = x + CAJA.w / 2 + cuenta.partes.length * PASO;
			l.rotulo(`${cuenta.id}.igual`, cx - PASO / 2, cy, '=', { clase: 'fuerte' });
			caja(l, `${cuenta.id}.total`, cuenta.total, cx, cy);
		}
	});
}

function caja(l, id, dato, x, y) {
	l.casilla(id, x, y, { ...CAJA, lados: 'todos' });
	l.valor(dato, x, y, { w: CAJA.w - 8, h: CAJA.h - 8, texto: mostrar(dato.v) });
}

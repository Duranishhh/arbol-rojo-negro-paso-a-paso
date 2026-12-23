import { NODO } from '../../../vista/medidas.js';
import { colocarArbol } from '../../../vista/disposicion.js';
import { casilla, tamano, enlace, caja } from './modelo.js';

const ALTO = 40;
/** Lo que cabe a lo ancho en un móvil sin que el dibujo se quede pequeño. */
const TOPE_ESTRECHO = 440;
// Enlace de la raíz consigo misma: sale por arriba y vuelve a entrar.
const ARCO = { ruta: 'sobre', puerto: { dx: -7, dy: -NODO / 2 }, puertoFin: { dx: 7, dy: -NODO / 2 }, desvio: -14 };

/** El arreglo, que es lo único que se guarda, y debajo lo que significa. */
export function dibujarCajasYArreglo(l, m) {
	const { abajo } = dibujarArreglo(l, m, 'su grupo');
	dibujarCajas(l, m, abajo + 34);
}

export function dibujarArbolesYArreglo(l, m) {
	const { abajo, derecha } = dibujarArreglo(l, m, 'su padre');
	const bosque = medirArboles(m);
	// Una cadena alta y estrecha se pone al lado: debajo saldría diminuta.
	if (!l.estrecho && bosque.niveles > 3 && bosque.alto > bosque.ancho) {
		dibujarArboles(l, m, bosque, derecha + 70 + bosque.ancho / 2, 0);
		return;
	}
	dibujarArboles(l, m, bosque, 0, abajo + (m.tamanos ? 88 : 72));
}

export function dibujarSoloArboles(l, m) {
	dibujarArboles(l, m, medirArboles(m), 0, 0);
}

// ---- El arreglo -----------------------------------------------------------------

/** Una columna por elemento. Devuelve hasta dónde llega. */
function dibujarArreglo(l, m, papel) {
	const n = m.elementos.length;
	const w = l.estrecho && n > 8 ? 36 : 44;
	const x = i => (i - (n - 1) / 2) * w;
	const [izquierda, derecha] = [x(0) - w / 2, x(n - 1) + w / 2];
	const lados = i => (i === 0 ? 'izq' : i === n - 1 ? 'der' : 'ninguno');
	const renglon = (nombre, datos, y, titulo, conNumeros) => {
		m.elementos.forEach(e => l.casilla(nombre(e), x(e.v), y, {
			w, h: ALTO, lados: lados(e.v), indice: conNumeros ? e.v : undefined, ladoIndice: 'arriba', tono: datos[e.v] ? 'normal' : 'vacio'
		}));
		datos.forEach((dato, i) => dato && l.valor(dato, x(i), y, { w: w - 12, h: ALTO - 10 }));
		l.rotulo(`titulo.${titulo}`, izquierda - 12, y, titulo, { ancla: 'fin' });
	};
	l.rotulo('titulo.elemento', izquierda - 12, -ALTO / 2 - 11, 'elemento', { ancla: 'fin' });
	renglon(casilla, m.casillas, 0, papel, true);
	if (m.cambio) {
		dibujarCambio(l, m.cambio, derecha);
	}
	if (!m.tamanos) {
		return { derecha, abajo: ALTO / 2 };
	}
	renglon(tamano, m.tamanos, ALTO + 8, 'tamaño', false);
	return { derecha, abajo: ALTO * 1.5 + 8 };
}

/** El número viejo, apuntado aparte, y el que hay que escribir en su lugar. */
function dibujarCambio(l, { viejo, nuevo }, derecha) {
	// Al lado del arreglo; en una pantalla estrecha, encima.
	const [x, y] = l.estrecho ? [derecha - 82, -78] : [derecha + 52, 0];
	if (l.estrecho) {
		l.rotulo('cambio', x - 30, y, 'cambiar', { ancla: 'fin' });
	}
	else {
		l.rotulo('cambio', x + 32, y - ALTO / 2 - 11, 'cambiar');
	}
	l.casilla('viejo', x, y, { w: 36, h: 36, texto: viejo });
	l.casilla('nuevo', x + 64, y, { w: 36, h: 36, texto: nuevo });
	l.arista('viejo.nuevo', 'viejo', 'nuevo');
}

// ---- Los grupos como cajas ------------------------------------------------------

/** Cada elemento, dentro de la caja del número que tiene escrito. */
function dibujarCajas(l, m, arriba) {
	const LADO = 54;
	const cajas = m.conjuntos().map(({ jefe, miembros }) => ({
		jefe, miembros: porLlegada(m, miembros), ancho: Math.ceil(miembros.length / 2) * LADO + 18, alto: Math.min(2, miembros.length) * LADO + 30
	}));
	enRenglones(l, cajas, { centro: 0, arriba, hueco: 12, separacion: 14 }, ({ jefe, miembros, ancho, alto }, x, y) => {
		l.region(caja(jefe), x + ancho / 2, y + alto / 2, ancho, alto, { texto: `grupo ${jefe.v}` });
		// De arriba abajo y luego a la derecha: al entrar uno, los demás no se mueven.
		miembros.forEach((e, i) => {
			l.nodo(e.id, x + 9 + LADO * (Math.floor(i / 2) + 0.5), y + 24 + LADO * (i % 2 + 0.5), { texto: e.v });
		});
	});
}

/** Primero los que ya estaban; los recién llegados, al final. */
function porLlegada(m, miembros) {
	const turno = e => Number(m.casillas[e.v].id.slice(1));
	return [...miembros].sort((p, q) => turno(p) - turno(q));
}

// ---- Los grupos como árboles ----------------------------------------------------

const HUECO = 30;

function medirArboles(m) {
	const hijos = e => m.elementos.filter(h => h !== e && m.escrito(h) === e);
	const colocados = m.elementos.filter(e => m.esRaiz(e)).map(raiz => colocarArbol(raiz, hijos, () => NODO, 16));
	const niveles = Math.max(...colocados.flat().map(p => p.nivel));
	const salto = niveles > 6 ? 60 : 70;
	const arboles = colocados.map(puestos => {
		const xs = puestos.map(p => p.x);
		const izquierda = Math.min(...xs) - NODO / 2;
		return { puestos, izquierda, ancho: Math.max(...xs) + NODO / 2 - izquierda, alto: Math.max(...puestos.map(p => p.nivel)) * salto };
	});
	return { arboles, niveles, salto, alto: niveles * salto, ancho: anchoDe(arboles, HUECO) };
}

/** Las flechas van del hijo al padre, que es lo que se guarda. La raíz se señala a sí misma. */
function dibujarArboles(l, m, { arboles, salto }, centro, arriba) {
	enRenglones(l, arboles, { centro, arriba, hueco: l.estrecho && !m.tamanos ? 12 : HUECO, separacion: NODO + (m.tamanos ? 62 : 44) }, ({ puestos, izquierda }, borde, y) => {
		for (const { nodo, x, nivel, padre } of puestos) {
			const [cx, cy] = [borde - izquierda + x, y + nivel * salto];
			l.nodo(nodo.id, cx, cy, { texto: nodo.v });
			l.arista(enlace(nodo), nodo.id, (padre || nodo).id, padre ? {} : ARCO);
			if (m.tamanos && !padre) {
				l.rotulo(`cuantos${nodo.v}`, cx, cy - NODO / 2 - 28, `tamaño ${m.tamanos[nodo.v].v}`);
			}
		}
	});
}

// ---- Repartir a lo ancho --------------------------------------------------------

const anchoDe = (piezas, hueco) => piezas.reduce((suma, p) => suma + p.ancho + hueco, -hueco);

/** Una pieza tras otra, centradas. En una pantalla estrecha, las que no caben bajan de renglón. */
function enRenglones(l, piezas, { centro, arriba, hueco, separacion }, poner) {
	const renglones = [[]];
	for (const pieza of piezas) {
		const actual = renglones.at(-1);
		if (l.estrecho && actual.length > 0 && anchoDe([...actual, pieza], hueco) > TOPE_ESTRECHO) {
			renglones.push([pieza]);
		}
		else {
			actual.push(pieza);
		}
	}
	let y = arriba;
	for (const renglon of renglones) {
		let x = centro - anchoDe(renglon, hueco) / 2;
		for (const pieza of renglon) {
			poner(pieza, x, y);
			x += pieza.ancho + hueco;
		}
		y += Math.max(...renglon.map(p => p.alto)) + separacion;
	}
}

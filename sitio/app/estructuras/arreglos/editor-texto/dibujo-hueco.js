import { dibujarHoja, anchoDeHoja, visible, LETRA } from './dibujo.js';

const ALTO = 42;
/** De una fila a la siguiente, cuando el arreglo no cabe en una: ahí van el corchete del hueco y, debajo, el cursor. */
const ENTRE_FILAS = 138;

export function dibujarHueco(l, m, { restos }) {
	dibujar(l, m, { porFila: 24, w: 36, restos });
}

/** Para pantallas estrechas: todo en filas de 12. */
export function dibujarHuecoEstrecho(l, m, { restos }) {
	dibujar(l, m, { porFila: 12, w: 30, restos });
}

function dibujar(l, m, { porFila, w, restos }) {
	const ancho = anchoDeHoja(porFila);
	const finHoja = dibujarHoja(l, m.letras, m.cursor, { porFila });
	dibujarPendientes(l, m.pendientes, porFila);

	const y = finHoja + 98;
	const plano = trazarPlano(m.capacidad, { porFila, w, ancho, y });
	dibujarCasillas(l, m.arreglo, plano, { restos: restos || Boolean(m.nuevo), esHueco: i => i >= m.inicio && i < m.fin });
	dibujarHuecoYCursor(l, m, plano);
	l.rotulo('arreglo.titulo', plano.x1, y - 78, `Arreglo de ${m.capacidad} casillas`, { clase: 'titulo', ancla: 'inicio' });

	let abajo = plano.y2 + 88;
	if (m.nuevo) {
		const capacidad = m.nuevo.casillas.length;
		const otro = trazarPlano(capacidad, { porFila, w, ancho, y: abajo + 32 });
		l.rotulo('nuevo.titulo', otro.x1, abajo - 6, `Arreglo nuevo, de ${capacidad} casillas`, { clase: 'titulo', ancla: 'inicio' });
		dibujarCasillas(l, m.nuevo, otro, { esHueco: i => !m.nuevo.casillas[i] });
		abajo = otro.y2 + 58;
	}
	l.rotulo('cuentas', ancho / 2, abajo, `Cambios de casilla en total: ${m.copias}. En un arreglo normal: ${m.copiasSinHueco}.`, { clase: 'titulo' });
}

/** Dónde va cada casilla, con el arreglo centrado bajo la hoja. */
function trazarPlano(capacidad, { porFila, w, ancho, y }) {
	const x1 = (ancho - Math.min(capacidad, porFila) * w) / 2;
	const fila = i => y + Math.floor(i / porFila) * ENTRE_FILAS;
	return { x1, y2: fila(capacidad - 1), w, porFila, centro: i => [x1 + ((i % porFila) + 0.5) * w, fila(i)] };
}

function dibujarCasillas(l, { id, casillas }, { centro, porFila, w }, { esHueco, restos = false }) {
	const ultima = casillas.length - 1;
	casillas.forEach((letra, i) => {
		const lados = casillas.length > porFila ? 'ninguno' : i === 0 ? 'izq' : i === ultima ? 'der' : 'ninguno';
		l.casilla(`${id}[${i}]`, ...centro(i), { w, h: ALTO, indice: i, lados, tono: esHueco(i) ? 'borrada' : 'normal' });
	});
	casillas.forEach((letra, i) => {
		// Un resto es lo que quedó escrito en una casilla que ya no cuenta.
		const esResto = letra && (esHueco(i) || letra.letra);
		if (letra && (restos || !esResto)) {
			l.valor(letra, ...centro(i), { w: w - 8, h: ALTO - 10, texto: visible(letra), tono: esResto ? 'tenue' : 'normal' });
		}
	});
}

/** Un corchete bajo las casillas libres y el cursor sobre la frontera que le toca. */
function dibujarHuecoYCursor(l, m, { centro, porFila, w }) {
	const borde = i => {
		const [x, y] = centro(Math.min(i, m.capacidad - 1));
		return [x + (i < m.capacidad ? -1 : 1) * w / 2, y];
	};
	const debajo = ALTO / 2 + 28;
	for (let i = m.inicio; i < m.fin;) {
		const fin = Math.min(m.fin, (Math.floor(i / porFila) + 1) * porFila);
		const [x, y] = borde(i);
		const texto = i === m.inicio ? `hueco: ${m.libres} ${m.libres === 1 ? 'libre' : 'libres'}` : '';
		l.tramo(`hueco.${i === m.inicio ? 'inicio' : i}`, x + 2, x + (fin - i) * w - 2, y + debajo, texto, { lado: 'abajo' });
		i = fin;
	}
	if (m.libres === 0) {
		const [x, y] = borde(m.inicio);
		l.rotulo('hueco.agotado', x, y + debajo + 10, 'hueco agotado', { clase: 'fuerte' });
	}
	const [x, y] = borde(m.cursor <= m.inicio ? m.cursor : m.cursor + m.libres);
	l.ancla('cursor.arreglo', x, y, 0, ALTO);
	l.puntero('cursor', 'cursor.arreglo', { fijo: true });
}

/** Las letras que aún no tienen casilla esperan encima de la hoja. */
function dibujarPendientes(l, pendientes, porFila) {
	const arriba = -72 - (Math.ceil(pendientes.length / porFila) - 1) * 30;
	pendientes.forEach((letra, i) => {
		l.valor(letra, ((i % porFila) + 0.5) * LETRA, arriba + Math.floor(i / porFila) * 30, { w: LETRA - 2, h: 26, texto: visible(letra) });
	});
	if (pendientes.length > 0) {
		l.rotulo('pendientes', 0, arriba - 30, 'Por escribir', { clase: 'titulo', ancla: 'inicio' });
	}
}

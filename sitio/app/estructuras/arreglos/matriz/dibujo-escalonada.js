// A la izquierda, el arreglo principal: una casilla por fila, con un enlace. A la
// derecha, las filas, cada una en su propio trozo de memoria.

const CELDA = 44;
const PISO = 58;
const X_FILAS = 150;
const TONOS = ['a', 'b', 'c', 'd'];
// Los trozos no están alineados porque nada obliga a que estén juntos.
const DESVIOS = [0, 34, 14, 48];

export function dibujarEscalonada(l, m) {
	m.principal.forEach((_, f) => {
		l.casilla(`p[${f}]`, 0, f * PISO, { w: 48, h: PISO, indice: f, ladoIndice: 'izq', lados: f === 0 ? 'arriba' : f === m.principal.length - 1 ? 'abajo' : 'ninguno' });
	});
	m.trozos.forEach((trozo, k) => dibujarTrozo(l, m, trozo, k));
	m.principal.forEach((id, f) => {
		l.arista(`p[${f}].fila`, `p[${f}]`, `${id}[0]`, { puerto: 'centro', puertoFin: 'izq' });
	});
	l.rotulo('principal', 0, -PISO / 2 - 16, 'Principal', { clase: 'titulo' });
	l.rotulo('trozos', X_FILAS - CELDA / 2, -PISO / 2 - 16, 'Cada fila, en su trozo de memoria', { clase: 'titulo', ancla: 'inicio' });
	if (m.aparte) {
		l.puntero('guardada', `${m.aparte}.fin`, { lado: 'der' });
	}
}

function dibujarTrozo(l, m, trozo, k) {
	const y = k * PISO;
	const n = trozo.casillas.length;
	const x = c => X_FILAS + DESVIOS[k] + c * CELDA;
	trozo.casillas.forEach((dato, c) => {
		const lados = n === 1 ? 'todos' : c === 0 ? 'izq' : c === n - 1 ? 'der' : 'ninguno';
		l.casilla(`${trozo.id}[${c}]`, x(c), y, { w: CELDA, h: 36, indice: c, tono: TONOS[k], lados });
		l.valor(dato, x(c), y, { w: CELDA - 12, h: 26 });
	});
	if (m.pedida?.trozo === trozo.id) {
		l.casilla('fuera', x(m.pedida.columna) + 8, y, { w: CELDA, h: 36, tono: 'tenue', texto: '?', indice: m.pedida.columna });
	}
	l.ancla(`${trozo.id}.fin`, x(n - 1), y, CELDA, 36);
}

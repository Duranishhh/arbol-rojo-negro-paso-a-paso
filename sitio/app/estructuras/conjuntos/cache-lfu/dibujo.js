// El índice con las claves guardadas y, al lado (o debajo, en pantallas estrechas), un
// grupo por cada número de usos, de menos a más, con sus fichas colgando: la de arriba
// es la que lleva más tiempo sin usarse.

const HUECO = { w: 46, h: 40 };
const CAMPO = { clave: 36, valor: 44 };
const ANCHO_FICHA = CAMPO.clave + CAMPO.valor;
const ALTO_FICHA = 34;
const SALTO = 54;
/** Lo que baja del nodo del grupo a su primera ficha. */
const BAJADA = 58;
/** Lo que se separa del grupo una ficha que aún no ha entrado en él. */
const APARTE = 22;
const REGLA = 'En cada grupo, arriba la que lleva más tiempo sin usarse';

/**
 * Dónde va cada zona, tomando como cero el centro del índice. El carril es la altura
 * por la que viaja el enlace que sale del índice, para no pisar los grupos.
 */
function repartir(l, m) {
	const huecos = m.indice.length * HUECO.w;
	if (l.estrecho) {
		return { columna: 106, resumen: -72, aciertos: { x: 130, y: -72 }, titulo: -36, carril: 36, grupos: { x: 0, y: 62 }, cabeza: 152, consulta: { x: Math.max(2 * HUECO.w, huecos) + 56, y: -36 } };
	}
	return { columna: 126, resumen: 136, aciertos: { x: 0, y: 160 }, titulo: -56, carril: -34, grupos: { x: Math.max(190, huecos) + 56, y: -56 }, cabeza: 40, consulta: { x: 76, y: 50 } };
}

export function dibujar(l, m) {
	const sitio = repartir(l, m);
	dibujarResumen(l, m, sitio);
	dibujarIndice(l, m, sitio);
	l.rotulo('grupos', sitio.grupos.x, sitio.grupos.y, 'Grupos', { clase: 'titulo', ancla: 'inicio' });
	const grupos = m.listaDeGrupos();
	if (grupos.length === 0) {
		l.nulo('nadie', sitio.grupos.x + ANCHO_FICHA / 2, sitio.cabeza, { texto: 'nulo' });
		l.puntero('menos usos', 'nadie', { lado: 'arriba', fijo: true });
		return;
	}
	const centro = g => sitio.grupos.x + ANCHO_FICHA / 2 + grupos.indexOf(g) * sitio.columna;
	const altura = k => sitio.cabeza + BAJADA + k * SALTO;
	grupos.forEach(g => dibujarGrupo(l, m, g, centro(g), sitio.cabeza, altura));
	grupos.forEach(g => enlazarGrupos(l, g));
	l.puntero('menos usos', grupos[0].id, { lado: 'arriba', fijo: true });
	if (m.suelta) {
		const { ficha, destino } = m.suelta;
		dibujarFicha(l, ficha, centro(destino), altura(m.fichasDe(destino).length) + APARTE);
	}
	dibujarRegla(l, m, sitio, altura);
	const buscada = m.consulta?.ficha;
	if (buscada) {
		const y = altura(m.fichasDe(buscada.grupo).indexOf(buscada));
		dibujarRuta(l, m, buscada, sitio.carril, centro(buscada.grupo) - sitio.columna / 2, y);
	}
}

/** Junto al título si hay sitio a lo ancho; si no, debajo de la columna más larga. */
function dibujarRegla(l, m, sitio, altura) {
	if (!l.estrecho) {
		l.rotulo('orden', sitio.grupos.x + 62, sitio.grupos.y, REGLA, { ancla: 'inicio' });
		return;
	}
	const cuantas = m.listaDeGrupos().map(g => Math.max(1, m.fichasDe(g).length + (m.suelta?.destino === g ? 1 : 0)));
	l.rotulo('orden', 0, altura(Math.max(...cuantas) - 1) + (m.suelta ? APARTE + 62 : 52), REGLA, { ancla: 'inicio' });
}

// ---- El índice -----------------------------------------------------------------

function dibujarResumen(l, m, { resumen, aciertos }) {
	l.rotulo('cuantas', 0, resumen, `Claves: ${m.tamano} de ${m.indice.length}`, { clase: 'fuerte', ancla: 'inicio' });
	l.rotulo('aciertos', aciertos.x, aciertos.y, `Aciertos: ${m.aciertos}`, { ancla: 'inicio' });
	l.rotulo('fallos', aciertos.x + 90, aciertos.y, `Fallos: ${m.fallos}`, { ancla: 'inicio' });
}

const centroHueco = i => HUECO.w / 2 + i * HUECO.w;

function dibujarIndice(l, m, { titulo, consulta }) {
	l.rotulo('indice', 0, titulo, 'Índice', { clase: 'titulo', ancla: 'inicio' });
	m.indice.forEach((hueco, i) => {
		l.casilla(`indice[${i}]`, centroHueco(i), 0, { ...HUECO, tono: hueco ? 'normal' : 'vacio' });
		if (hueco) {
			l.valor(hueco.dato, centroHueco(i), 0);
		}
	});
	if (m.indice.length === 0) {
		l.rotulo('sinHuecos', 0, 0, 'Sin huecos', { ancla: 'inicio' });
	}
	const { x, y } = consulta;
	l.reserva('sitioConsulta', x, y + 28, 150, 70);
	if (m.consulta) {
		const { dato, valor } = m.consulta;
		l.rotulo('consulta', x, y, valor === null ? 'Obtener' : `Poner con valor ${valor}`, { clase: 'titulo' });
		l.valor(dato, x, y + 38);
	}
}

/** Del índice a la ficha, por los pasillos que dejan libres los grupos. */
function dibujarRuta(l, m, ficha, carril, pasillo, y) {
	const x = centroHueco(m.indice.findIndex(h => h?.ficha === ficha));
	l.linea('ruta1', x, Math.sign(carril) * HUECO.h / 2, x, carril);
	l.linea('ruta2', x, carril, pasillo, carril);
	l.linea('ruta3', pasillo, carril, pasillo, y);
	l.linea('ruta4', pasillo, y, pasillo + 20, y, { flecha: true });
}

// ---- Los grupos ----------------------------------------------------------------

function dibujarGrupo(l, m, g, x, cabeza, altura) {
	l.nodo(g.id, x, cabeza, { texto: `${g.usos} ${g.usos === 1 ? 'uso' : 'usos'}`, forma: 'caja', w: 72, h: 34, tono: 'tinta' });
	const fichas = m.fichasDe(g);
	fichas.forEach((f, k) => dibujarFicha(l, f, x, altura(k)));
	if (g.primera) {
		l.arista(`${g.id}.primera`, g.id, g.primera.id, { puerto: 'abajo', puertoFin: 'arriba' });
	}
	fichas.forEach(f => enlazar(l, f, ['abajo', 'arriba'], 'dx'));
}

/** Mientras no está en ningún grupo, la ficha lleva escritos sus usos. */
function dibujarFicha(l, f, x, y) {
	l.ficha(f.id, x, y, {
		campos: [{ nombre: 'clave', texto: f.v, w: CAMPO.clave, grande: true }, { nombre: 'valor', texto: f.valor, w: CAMPO.valor }],
		h: ALTO_FICHA,
		desde: f.desde,
		pie: f.grupo ? undefined : `${f.usos} usos`
	});
}

const enlazarGrupos = (l, g) => enlazar(l, g, ['der', 'izq'], 'dy');

/** Los dos enlaces entre un nodo y el siguiente, uno al lado del otro. */
function enlazar(l, n, [salida, llegada], eje) {
	if (n.sig) {
		l.arista(`${n.id}.sig`, n.id, n.sig.id, { puerto: { lado: salida, [eje]: -7 }, puertoFin: { lado: llegada, [eje]: -7 } });
	}
	if (n.ant) {
		l.arista(`${n.id}.ant`, n.id, n.ant.id, { puerto: { lado: llegada, [eje]: 7 }, puertoFin: { lado: salida, [eje]: 7 } });
	}
}

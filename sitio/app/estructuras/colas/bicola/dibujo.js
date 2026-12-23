// Todo lo que toca al frente se dibuja a la izquierda y lo del final, a la derecha.
const SIGNO = { frente: -1, final: 1 };

// ---- Arreglo ------------------------------------------------------------------

const CELDA = 56;
// Un poco más allá del borde de los sectores, para que el puntero no tape el número.
const FUERA_DEL_ANILLO = 138;

export function dibujarArreglo(l, m) {
	l.grupo('anillo', null, g => {
		dibujarAnillo(g, m);
		g.rotulo('titulo', -214, -176, 'Así se piensa', { clase: 'titulo', ancla: 'inicio' });
	});
	l.grupo('arreglo', 'Así se guarda', g => dibujarFila(g, m), { donde: 'derecha', separacion: 28 });
}

export function dibujarSoloAnillo(l, m) {
	l.grupo('anillo', null, g => dibujarAnillo(g, m));
}

export function dibujarSoloFila(l, m) {
	l.grupo('arreglo', null, g => {
		dibujarFila(g, m);
		dibujarContador(g, m, 0, 116, true);
	});
}

function dibujarAnillo(l, m) {
	const { pos } = l.anillo('a', m.casillas);
	dibujarContador(l, m, 0, 2);
	for (const extremo of ['frente', 'final']) {
		const [x, y] = pos(m[extremo], FUERA_DEL_ANILLO);
		const lado = haciaFuera(x, y);
		// Si los dos señalan la misma casilla, se ponen uno junto al otro.
		const aparte = m.frente === m.final ? SIGNO[extremo] : 0;
		const deLado = lado === 'izq' || lado === 'der';
		l.ancla(`borde.${extremo}`, x + (deLado ? 0 : aparte * 29), y + (deLado ? aparte * 13 : 0));
		l.puntero(extremo, `borde.${extremo}`, { fijo: true, lado });
	}
	if (m.fuera) {
		// En las esquinas de abajo, donde nunca llegan los punteros.
		datoFuera(l, m.fuera, SIGNO[m.fuera.extremo] * 194, 134, 33);
	}
	reservar(l, -218, -176, 218, 176);
}

/** El lado que mira hacia fuera del anillo en ese punto. */
function haciaFuera(x, y) {
	if (Math.abs(x) + 1 >= Math.abs(y)) {
		return x > 0 ? 'der' : 'izq';
	}
	return y < 0 ? 'arriba' : 'abajo';
}

function dibujarFila(l, m) {
	const n = m.casillas.length;
	const { x1, x2 } = l.fila('a', m.casillas, { w: CELDA });
	// Sin punta: en una bicola se da la vuelta en los dos sentidos.
	l.arista('vuelta', `a[${n - 1}]`, 'a[0]', {
		ruta: 'bajo', puerto: { lado: 'abajo', dx: 14 }, puertoFin: { lado: 'abajo', dx: -14 }, tono: 'tenue', flecha: false
	});
	l.puntero('frente', `a[${m.frente}]`, { fijo: true });
	l.puntero('final', `a[${m.final}]`, { fijo: true });
	if (m.fuera) {
		datoFuera(l, m.fuera, m.fuera.extremo === 'frente' ? x1 - 44 : x2 + 44, 0, -33);
	}
	reservar(l, x1 - 66, -96, x2 + 66, 58);
}

/** El contador es una variable más: una casilla con su nombre. */
function dibujarContador(l, m, x, y, enLinea = false) {
	l.casilla('contador', x, y, { w: 48, h: 38, texto: m.contador });
	const de = `de ${m.casillas.length}`;
	if (enLinea) {
		l.rotulo('contador.nombre', x - 34, y, 'contador', { ancla: 'fin' });
		l.rotulo('contador.total', x + 34, y, de, { ancla: 'inicio' });
	}
	else {
		l.rotulo('contador.nombre', x, y - 31, 'contador');
		l.rotulo('contador.total', x, y + 31, de);
	}
}

function datoFuera(l, { dato, sentido }, x, y, separacion) {
	l.valor(dato, x, y);
	l.rotulo('fuera', x, y + separacion, sentido);
}

// ---- Lista --------------------------------------------------------------------

export function dibujarLista(l, m) {
	const nodos = m.enOrden;
	if (m.fuera && !nodos.includes(m.fuera.nodo)) {
		if (m.fuera.extremo === 'frente') {
			nodos.unshift(m.fuera.nodo);
		}
		else {
			nodos.push(m.fuera.nodo);
		}
	}
	const { x1, x2 } = l.lista(nodos, { doble: true });
	senalar(l, 'frente', m.frente, x1 - 48);
	senalar(l, 'final', m.final, x2 + 48);
}

/** Un puntero de la bicola: hacia su nodo o hacia la barra de nulo. */
function senalar(l, nombre, nodo, xNulo) {
	if (!nodo) {
		l.nulo(`${nombre}.nulo`, xNulo, 0, { texto: 'nulo' });
	}
	// En el móvil la lista ocupa varios renglones: por debajo del último no pasa ningún enlace.
	const lado = l.estrecho && nodo && nombre === 'final' ? 'abajo' : 'arriba';
	l.puntero(nombre, nodo ? nodo.id : `${nombre}.nulo`, { fijo: true, lado });
}

// ---- Restringidas -------------------------------------------------------------

const ALTO_PASILLO = 104;
const PUERTA = { alto: 48, y: 28 };
const alturaDe = sentido => (sentido === 'entra' ? -PUERTA.y : PUERTA.y);
// Algo por encima del centro: debajo de cada dato va su turno.
const Y_DENTRO = -8;

/** Quien cruza una puerta espera a su lado; en el móvil no hay ancho y se pone encima o debajo. */
const NORMAL = { lado: 44, paso: 52, pasillo: 380, puerta: 66, borde: 314, techo: -80, salidas: 132, fuera: sentido => [290, alturaDe(sentido)] };
const ESTRECHO = { lado: 38, paso: 44, pasillo: 320, puerta: 58, borde: 222, techo: -128, salidas: 184, fuera: sentido => [193, sentido === 'entra' ? -108 : 82] };

/** Un pasillo con dos puertas a cada lado: una para entrar y otra para salir. */
export function dibujarPasillo(l, m) {
	const medidas = l.estrecho ? ESTRECHO : NORMAL;
	l.region('pasillo', 0, 0, medidas.pasillo, ALTO_PASILLO);
	for (const extremo of ['frente', 'final']) {
		const x = SIGNO[extremo] * ((medidas.pasillo + medidas.puerta) / 2 + 4);
		l.rotulo(`nombre.${extremo}`, x, -72, extremo, { clase: 'titulo' });
		for (const sentido of ['entra', 'sale']) {
			dibujarPuerta(l, medidas, x, extremo, sentido, m.puertas[sentido].includes(extremo));
		}
	}
	m.enOrden.forEach((dato, i) => dibujarDato(l, medidas, dato, (i - (m.enOrden.length - 1) / 2) * medidas.paso, Y_DENTRO));
	for (const { dato, extremo, sentido } of m.enPuerta) {
		const [x, y] = medidas.fuera(sentido);
		dibujarDato(l, medidas, dato, SIGNO[extremo] * x, y);
	}
	l.rotulo('leyenda', 0, -72, 'Debajo de cada uno, su turno de llegada');
	dibujarSalidas(l, medidas, m);
	reservar(l, -medidas.borde, medidas.techo, medidas.borde, medidas.salidas + 44);
}

/** Una puerta cerrada se ve tachada; una abierta lleva la flecha de su sentido. */
function dibujarPuerta(l, medidas, x, extremo, sentido, abierta) {
	const y = alturaDe(sentido);
	const id = `${sentido}.${extremo}`;
	l.region(id, x, y, medidas.puerta, PUERTA.alto, { tono: abierta ? 'normal' : 'tenue' });
	l.rotulo(`${id}.nombre`, x, y - 11, abierta ? sentido : 'cerrada');
	if (abierta) {
		const haciaDentro = sentido === 'entra' ? 1 : -1;
		const largo = -SIGNO[extremo] * haciaDentro * 20;
		l.linea(`${id}.flecha`, x - largo, y + 10, x + largo, y + 10, { flecha: true });
	}
	else {
		l.linea(`${id}.aspa1`, x - 7, y + 4, x + 7, y + 18);
		l.linea(`${id}.aspa2`, x - 7, y + 18, x + 7, y + 4);
	}
}

function dibujarDato(l, { lado }, dato, x, y) {
	l.nodo(dato.id, x, y, { forma: 'caja', w: lado, h: lado, texto: dato.v, pie: dato.turno && `${dato.turno}.º`, desde: dato.desde });
}

function dibujarSalidas(l, medidas, m) {
	l.rotulo('salidas', -medidas.borde, medidas.salidas - 40, m.salieron.length > 0 ? m.tituloDeSalidas : 'Aquí se verá quién ha salido, en orden', { clase: 'titulo', ancla: 'inicio' });
	m.salieron.forEach((dato, i) => dibujarDato(l, medidas, dato, -medidas.borde + medidas.lado / 2 + i * medidas.paso, medidas.salidas));
}

// ---- Común --------------------------------------------------------------------

/** Dos esquinas invisibles que fijan el encuadre, para que el dibujo no salte de una operación a otra. */
function reservar(l, x1, y1, x2, y2) {
	l.rotulo('esquina1', x1, y1, '');
	l.rotulo('esquina2', x2, y2, '');
}

import { esDato, nivelesDe, cierreDe } from './escritura.js';

// Arriba, la lista escrita. Debajo, la principal en una fila y cada sublista un
// nivel más abajo, justo debajo del nodo que la contiene.

/** En el móvil los nodos van más juntos y los punteros, por encima. */
const ANCHA = { paso: 164, marca: 52, contenido: 52, enlace: 28, nivel: 100, hastaNodos: 104, lado: 'izq' };
const ESTRECHA = { paso: 134, marca: 46, contenido: 40, enlace: 26, nivel: 84, hastaNodos: 128, lado: 'arriba' };
const ALTO_PIEZA = 34;

export function dibujar(l, m) {
	const medidas = l.estrecho ? ESTRECHA : ANCHA;
	const sitios = colocar(esquema(m.texto));
	const ancho = Math.max(0, ...[...sitios.values()].map(s => s.columna)) * medidas.paso;
	const ultimaFila = dibujarTexto(l, m, ancho / 2);
	dibujarNodos(l, m, sitios, ultimaFila + medidas.hastaNodos, medidas);
	// Al aplanar en el móvil no cabe todo: basta con el corchete y las marcas de en espera.
	if (m.pila && !(l.estrecho && m.plana)) {
		l.grupo('pendientes', 'Listas a medias', g => dibujarPila(g, m), { donde: l.estrecho ? 'abajo' : 'derecha', separacion: 56 });
	}
	if (m.plana) {
		l.grupo('plana', '', g => dibujarPlana(g, m.plana, medidas.lado), { separacion: 48 });
	}
	if (m.medida) {
		const { x1, x2, y2 } = l.limites();
		l.rotulo('medida', (x1 + x2) / 2, y2 + 40, `${m.medida.nombre}: ${m.medida.cuanto}`, { clase: 'fuerte' });
	}
}

// ---- La lista escrita ---------------------------------------------------------

const anchoPieza = pieza => (pieza === ',' ? 16 : esDato(pieza) ? 24 + 9 * (pieza.length - 1) : 24);

/** Devuelve la altura del último renglón. */
function dibujarTexto(l, m, centro) {
	const renglones = partirRenglones(m.texto, l.estrecho ? 420 : 900);
	const sitios = [];
	renglones.forEach((renglon, f) => {
		let x = centro - renglon.reduce((suma, p) => suma + anchoPieza(p), 0) / 2;
		renglon.forEach((pieza, k) => {
			const w = anchoPieza(pieza);
			const i = sitios.length;
			const pendiente = m.leyendo !== null && i > m.leyendo;
			sitios.push({ x: x + w / 2, w, f });
			l.casilla(`texto[${i}]`, x + w / 2, f * (ALTO_PIEZA + 10), { w, h: ALTO_PIEZA, texto: pieza, tono: pendiente ? 'tenue' : 'normal', lados: lados(k, renglon.length) });
			x += w;
		});
	});
	if (m.leyendo >= 0 && m.leyendo !== null) {
		l.puntero('leyendo', `texto[${m.leyendo}]`, { lado: 'arriba' });
	}
	const ultimaFila = (renglones.length - 1) * (ALTO_PIEZA + 10);
	senalarAbierta(l, m, sitios, ultimaFila);
	return ultimaFila;
}

const lados = (i, n) => (n === 1 ? 'todos' : i === 0 ? 'izq' : i === n - 1 ? 'der' : 'ninguno');

function partirRenglones(piezas, maximo) {
	const renglones = [[]];
	let ancho = 0;
	for (const pieza of piezas) {
		if (ancho + anchoPieza(pieza) > maximo) {
			renglones.push([]);
			ancho = 0;
		}
		renglones.at(-1).push(pieza);
		ancho += anchoPieza(pieza);
	}
	return renglones;
}

/** Un corchete bajo el trozo escrito que corresponde a la lista en la que estamos. */
function senalarAbierta(l, m, sitios, y) {
	const abierta = m.pila?.at(-1);
	if (!abierta || y > 0) {
		return;
	}
	const [a, b] = abierta.lugar.map(i => sitios[i]);
	l.tramo('abierta', a.x - a.w / 2, b.x + b.w / 2, ALTO_PIEZA / 2 + 8, 'estamos en esta lista', { lado: 'abajo' });
}

// ---- Los nodos ------------------------------------------------------------------

/**
 * Los nodos que habrá, enlazados como lo estarán al terminar. Con ellos se
 * reparte el sitio desde el principio, y así nada se corre mientras se construye.
 */
function esquema(piezas, desde = 1, hasta = piezas.length - 1) {
	let primero = null;
	let ultimo = null;
	for (let i = desde; i < hasta; i++) {
		if (piezas[i] === ',') {
			continue;
		}
		const fin = piezas[i] === '(' ? cierreDe(piezas, i) : i;
		const n = { lugar: i, sub: fin > i ? esquema(piezas, i + 1, fin) : null, sig: null };
		if (ultimo) {
			ultimo.sig = n;
		}
		else {
			primero = n;
		}
		ultimo = n;
		i = fin;
	}
	return primero;
}

/**
 * Columna y nivel de cada nodo, según su lugar en la lista escrita. El primero de una sublista va justo debajo de
 * quien la contiene, y para eso a veces el de arriba tiene que correrse.
 */
function colocar(cabeza) {
	const sitios = new Map();
	const libre = [];
	const colocarNodo = (n, desde, nivel) => {
		let columna = Math.max(desde, libre[nivel] || 0);
		if (n.sub) {
			columna = colocarLista(n.sub, columna, nivel + 1);
		}
		sitios.set(n.lugar, { columna, nivel });
		libre[nivel] = columna + 1;
		return columna;
	};
	const colocarLista = (primero, desde, nivel) => {
		const columna = colocarNodo(primero, desde, nivel);
		for (let n = primero.sig; n; n = n.sig) {
			colocarNodo(n, 0, nivel);
		}
		return columna;
	};
	if (cabeza) {
		colocarLista(cabeza, 0, 0);
	}
	return sitios;
}

function dibujarNodos(l, m, sitios, y, medidas) {
	const fichas = new Map();
	for (const { columna, nivel } of sitios.values()) {
		l.reserva(`sitio[${nivel},${columna}]`, columna * medidas.paso, y + nivel * medidas.nivel, medidas.marca + medidas.contenido + medidas.enlace, 44);
	}
	for (const n of m.todos()) {
		const { columna, nivel } = sitios.get(n.lugar[0]);
		fichas.set(n, l.ficha(n.id, columna * medidas.paso, y + nivel * medidas.nivel, { campos: camposDe(n, medidas), tono: n.marca === 'lista' ? 'a' : 'normal' }));
	}
	for (const [n, ficha] of fichas) {
		if (n.sig) {
			l.arista(`${n.id}.sig`, n.id, n.sig.id, { puerto: 'sig' });
		}
		if (n.sub) {
			// Baja recta desde el campo del que sale.
			l.arista(`${n.id}.sub`, n.id, n.sub.id, { puerto: 'contenido', puertoFin: { lado: 'arriba', dx: ficha.campos[1].dx }, tono: 'a' });
		}
	}
	if (!m.cabeza) {
		l.nulo('vacia', 0, y, { texto: 'nulo' });
	}
	l.puntero('cabeza', m.cabeza?.id ?? 'vacia', { fijo: true, lado: medidas.lado });
}

function camposDe(n, { marca, contenido, enlace }) {
	const segundo = n.marca === 'lista' ? { enlace: true, nulo: !n.sub } : { texto: n.v, grande: true };
	// Sobre el fondo de color, la letra pequeña se leería mal.
	return [{ nombre: 'marca', texto: n.marca, w: marca, grande: n.marca === 'lista' }, { nombre: 'contenido', w: contenido, ...segundo }, { nombre: 'sig', enlace: true, nulo: !n.sig, w: enlace }];
}

// ---- Lo que solo se ve durante una operación ---------------------------------------

/** La lista de más adentro, arriba. */
function dibujarPila(l, m) {
	const huecos = nivelesDe(m.texto);
	const [w, h] = [180, 38];
	for (let i = 0; i < huecos; i++) {
		const y = (huecos - 1 - i) * h;
		const lista = m.pila[i];
		l.casilla(`pila[${i}]`, 0, y, { w, h, tono: lista ? 'normal' : 'vacio' });
		if (lista) {
			l.valor(lista, 0, y, { w: w - 10, h: h - 10, exacto: true });
		}
		if (m.apunte) {
			l.casilla(`apunte[${i}]`, w / 2 + 36, y, { w: 64, h, texto: lista?.lleva, tono: lista ? 'normal' : 'vacio' });
		}
	}
	if (m.apunte) {
		l.rotulo('apunte', w / 2 + 36, huecos * h - 6, m.apunte);
	}
}

function dibujarPlana(l, plana, lado) {
	const nodos = [];
	for (let n = plana.cabeza; n; n = n.sig) {
		nodos.push(n);
	}
	if (nodos.length) {
		l.lista(nodos);
	}
	else {
		l.nulo('nada', 0, 0, { texto: 'nulo' });
	}
	l.puntero('resultado', nodos[0]?.id ?? 'nada', { fijo: true, lado });
}

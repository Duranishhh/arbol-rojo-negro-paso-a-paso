import { colocarArbol } from '../../../vista/disposicion.js';
import { anchoNodo, medir } from '../../../vista/medidas.js';
import { esOperador, esOperando, postorden, preorden, prever, conTexto, trozosInfija, trozosConParentesis } from './lectura.js';

const CELDA = 40;
/** En una pantalla estrecha la cinta sigue en otro renglón. */
const POR_RENGLON = 10;
const SALTO_CINTA = 84;
/** Casillas que se ven en la pila de operadores, aunque no hagan falta tantas. */
const HUECOS = 4;
const TROZO = 28;

export function dibujarPostfija(l, m) {
	if (dibujarTerminado(l, m)) {
		return;
	}
	const debajo = dibujarCinta(l, m, 'Expresión postfija');
	dibujarPila(l, m, debajo + 114);
}

export function dibujarInfija(l, m) {
	if (dibujarTerminado(l, m)) {
		return;
	}
	const debajo = dibujarCinta(l, m, 'Expresión infija, la de siempre');
	const ancho = Math.max(5, m.simbolos.length) * CELDA;
	const [x, y] = l.estrecho ? [0, debajo + 118] : [Math.max(ancho, 280) + 60, 0];
	dibujarSignos(l, m, x, y);
	dibujarPila(l, m, (l.estrecho ? y : debajo) + 114);
}

// ---- Cinta y operadores en espera -----------------------------------------------------

/** Lo que falta por leer está encima de su casilla; de lo leído solo queda el recuerdo. */
function dibujarCinta(l, m, titulo) {
	l.rotulo('cinta.titulo', 0, -38, titulo, { clase: 'titulo', ancla: 'inicio' });
	const simbolos = m.simbolos.length > 0 ? m.simbolos : Array(5).fill(null);
	const largo = l.estrecho ? POR_RENGLON : simbolos.length;
	const sitio = i => [(i % largo + 0.5) * CELDA, Math.floor(i / largo) * SALTO_CINTA];
	const escrito = s => s.escrito ?? s.v;
	simbolos.forEach((s, i) => {
		const leido = i < m.leidos;
		const cierra = i === simbolos.length - 1 || i % largo === largo - 1;
		const lados = i % largo === 0 ? (cierra ? 'todos' : 'izq') : cierra ? 'der' : 'ninguno';
		l.casilla(`cinta[${i}]`, ...sitio(i), { w: CELDA, h: CELDA, lados, tono: leido ? 'tenue' : s ? 'normal' : 'vacio', texto: leido ? escrito(s) : undefined });
	});
	simbolos.forEach((s, i) => {
		if (s && i >= m.leidos) {
			l.valor(s, ...sitio(i), { w: 30, h: 30, texto: escrito(s), tono: esOperador(s) ? 'a' : 'normal' });
		}
	});
	if (m.leyendo !== null) {
		l.puntero('leyendo', `cinta[${m.leyendo}]`);
	}
	return sitio(simbolos.length - 1)[1];
}

function dibujarSignos(l, m, x, y) {
	const cuantos = Math.max(HUECOS, m.signos.length);
	l.rotulo('signos.titulo', x, y - 38, 'Pila de operadores', { clase: 'titulo', ancla: 'inicio' });
	const casillas = Array.from({ length: cuantos }, (_, i) => m.signos[i] ?? null);
	l.fila('signos', casillas, { x: x + cuantos * CELDA / 2, y, w: CELDA, h: CELDA, indices: false, tonoValor: (i, s) => (esOperador(s) ? 'a' : 'neutro') });
	if (m.signos.length > 0) {
		l.puntero('cima.signos', `signos[${m.signos.length - 1}]`, { fijo: true, lado: 'abajo', texto: 'cima' });
	}
	const derecha = x + cuantos * CELDA + 28;
	l.rotulo('prioridad.titulo', derecha, y - 38, 'Prioridad, de más a menos', { clase: 'titulo', ancla: 'inicio' });
	['^', '~', '× ÷', '+ −'].forEach((signos, i) => {
		l.rotulo(`prioridad.${i}`, derecha + 16 + i * 50, y, signos, { clase: 'fuerte' });
		if (i > 0) {
			l.linea(`prioridad.${i}.corte`, derecha - 9 + i * 50, y - 12, derecha - 9 + i * 50, y + 12, { tono: 'tenue' });
		}
	});
}

// ---- Pila de árboles --------------------------------------------------------------------

/** Cada casilla guarda un enlace a la raíz de su árbol. La base está a la izquierda. */
function dibujarPila(l, m, y) {
	l.rotulo('pila.titulo', 0, y - 34, 'Pila de árboles', { clase: 'titulo', ancla: 'inicio' });
	if (m.pila.length === 0) {
		l.casilla('pila[0]', 26, y, { w: 52, h: 32, tono: 'vacio' });
	}
	let x = 0;
	m.pila.forEach((raiz, i) => {
		const { puestos, izq, der } = medirArbol(raiz);
		const ancho = Math.max(52, der - izq + 24);
		const lados = m.pila.length === 1 ? 'todos' : i === 0 ? 'izq' : i === m.pila.length - 1 ? 'der' : 'ninguno';
		const centro = x + ancho / 2;
		const enRaiz = der - izq + 24 > 52 ? x + 12 - izq : centro;
		l.casilla(`pila[${i}]`, centro, y, { w: ancho, h: 32, lados });
		l.ancla(`pila[${i}].enlace`, enRaiz, y, 8, 8);
		l.nodo(`pila[${i}].punto`, enRaiz, y, { forma: 'punto', tono: 'tinta', w: 9, h: 9 });
		pintarArbol(l, puestos, enRaiz, y + 68);
		l.arista(`pila[${i}].arbol`, `pila[${i}].punto`, raiz.id);
		x += ancho;
	});
	if (m.pila.length > 0) {
		l.puntero('cima.pila', `pila[${m.pila.length - 1}]`, { fijo: true, lado: 'der', texto: 'cima' });
	}
	if (m.montaje) {
		const { puestos, izq } = medirArbol(m.montaje);
		const enRaiz = Math.max(x, 52) + 100 - izq;
		l.rotulo('montaje.titulo', enRaiz, y + 30, 'Fuera de la pila', { clase: 'titulo' });
		pintarArbol(l, puestos, enRaiz, y + 68);
	}
}

// ---- El árbol ---------------------------------------------------------------------------

/** El hijo único de un cambio de signo va debajo; el de un operador a medio montar, a su lado. */
const ramas = n => (n.v === '~' ? [n.der] : [n.izq, n.der]);

/** aLosLados: sitio que se deja junto a cada operador para lo que va a valer. */
function medirArbol(raiz, aLosLados = () => 0, separacion = 18) {
	const ancho = n => anchoNodo(n.v) + 2 * aLosLados(n);
	const puestos = colocarArbol(raiz, ramas, ancho, separacion);
	return { puestos, izq: Math.min(...puestos.map(p => p.x - ancho(p.nodo) / 2)), der: Math.max(...puestos.map(p => p.x + ancho(p.nodo) / 2)) };
}

/** Los operadores son círculos; los operandos, cajas. */
function pintarArbol(l, puestos, x, y) {
	const nivel = puestos.some(p => p.nivel > 4) ? 56 : 64;
	const sitios = puestos.map(p => ({ ...p, cx: x + p.x, cy: y + p.nivel * nivel }));
	for (const { nodo, cx, cy, padre } of sitios) {
		l.nodo(nodo.id, cx, cy, esOperador(nodo) ? { texto: nodo.v, tono: 'a', w: 42, h: 42, desde: nodo.desde } : { texto: nodo.v, forma: 'caja', h: 36, desde: nodo.desde });
		if (padre) {
			l.arista(`${padre.id}.${nodo === padre.izq ? 'izq' : 'der'}`, padre.id, nodo.id, { flecha: false });
		}
	}
	return sitios;
}

/** El árbol solo, con lo que vale cada nodo y sus tres notaciones. Devuelve false si aún se está construyendo. */
function dibujarTerminado(l, m) {
	if (m.construyendo) {
		return false;
	}
	const { puestos } = medirArbol(m.raiz, n => sitioDelValor(n, m), 22);
	l.rotulo('expresion', 0, -58, m.escrita, { clase: 'dato' });
	const sitios = pintarArbol(l, puestos, 0, 0);
	sitios.forEach(sitio => pintarValor(l, m, sitio));
	if (m.notas) {
		dibujarNotas(l, m);
	}
	return true;
}

const anchoValor = texto => Math.max(34, Math.ceil(medir(texto) + 14));

/** El sitio se guarda desde el principio, para que el árbol no se mueva al ir calculando. */
function sitioDelValor(n, m) {
	if (!esOperador(n) || m.notas) {
		return 0;
	}
	const previsto = prever(n, m.variables);
	return previsto ? anchoValor(conTexto(previsto).v) - 6 : 0;
}

function pintarValor(l, m, { nodo, cx, cy, padre }) {
	if (!esOperador(nodo)) {
		const valor = m.variables[nodo.v];
		if (valor) {
			l.valor(valor, cx, cy + 34, { w: anchoValor(valor.v), h: 24, tono: 'neutro', clave: `${nodo.id}.valor`, estado: '' });
		}
		return;
	}
	const valor = m.valores[nodo.id];
	if (valor) {
		// Por fuera, donde no pasa ningún enlace.
		const lado = padre?.izq === nodo ? -1 : 1;
		const w = anchoValor(valor.v);
		l.valor(valor, cx + lado * (w / 2 + 16), cy - 26, { w, h: 26, tono: 'neutro' });
	}
}

// ---- Las tres notaciones ------------------------------------------------------------------

/** A la derecha del árbol o, en una pantalla estrecha, debajo. */
function dibujarNotas(l, m) {
	const filas = {
		prefija: preorden(m.raiz),
		postfija: postorden(m.raiz),
		infija: trozosInfija(m.raiz, m.notas.encerrados)
	};
	const paso = l.estrecho ? 24 : TROZO;
	// El sitio de la infija ya con sus paréntesis, para que nada se mueva al ponerlos.
	const ancho = trozosConParentesis(m.raiz).length * paso;
	l.grupo('notas', null, g => Object.entries(filas).forEach(([notacion, trozos], i) => {
		const y = i * 46;
		g.reserva(`sitio.${notacion}`, ancho / 2 - 40, y, ancho + 80, 32);
		if (!m.notas.hechas.includes(notacion)) {
			return;
		}
		g.rotulo(`nota.${notacion}`, -14, y, notacion[0].toUpperCase() + notacion.slice(1), { clase: 'titulo', ancla: 'fin' });
		trozos.forEach((t, k) => pintarTrozo(g, notacion, t, (k + 0.5) * paso, y, paso));
	}), l.estrecho ? { donde: 'abajo', separacion: 30 } : { donde: 'derecha', separacion: 50 });
}

/** Solo se señala en la infija, que es donde se deciden los paréntesis. */
function pintarTrozo(l, notacion, t, x, y, paso) {
	const clave = `${notacion}-${t.id}`;
	const estado = notacion === 'infija' ? l.estados.get(t.id.split('.')[0]) ?? '' : '';
	if (t.v === '(' || t.v === ')') {
		l.rotulo(clave, x, y, t.v, { clase: 'dato', estado: '' });
		return;
	}
	l.valor({ v: t.v }, x, y, { clave, w: paso - 4, h: 28, exacto: true, estado, tono: esOperando(t) ? 'normal' : 'a' });
}

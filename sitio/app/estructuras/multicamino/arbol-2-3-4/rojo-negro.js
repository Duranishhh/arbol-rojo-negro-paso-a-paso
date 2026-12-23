// El árbol rojo-negro que equivale a un 2-3-4. Cada nodo con varias claves se
// abre en nodos de una sola: una negra y, colgando de ella, las demás en rojo.

const NEGRO = 1;

/**
 * Devuelve la raíz del rojo-negro. Cada nodo es { id, v, rojo, izq, der }, con el
 * id de su clave. doble marca el sitio al que le falta un negro: un nodo sin claves.
 * entrante es la última clave que ha llegado a un nodo: cuelga de las que ya estaban.
 */
export function abrir(nodo, entrante) {
	if (!nodo) {
		return null;
	}
	const { claves } = nodo;
	const hijos = nodo.hijos.map(h => abrir(h, entrante));
	if (claves.length === 0) {
		return hijos.length ? { ...hijos[0], doble: true } : { id: `${nodo.id}.falta`, hoja: true, doble: true, izq: null, der: null };
	}
	/** El árbol que forman las claves desde una posición hasta otra, sin incluirla. */
	const tramo = (desde, hasta) => {
		if (desde === hasta) {
			return hijos[desde] ?? null;
		}
		const orden = c => (c.rojo ? (c.id === entrante ? 2 : 1) : 0);
		const arriba = claves.slice(desde, hasta).reduce((a, b) => (orden(b) < orden(a) ? b : a));
		const k = claves.indexOf(arriba);
		return { id: arriba.id, v: arriba.v, rojo: arriba.rojo, izq: tramo(desde, k), der: tramo(k + 1, hasta) };
	};
	return tramo(0, claves.length);
}

/** { id: { v, rojo, doble, padre, lado } } de cada nodo, para comparar dos momentos. */
export function resumir(raiz) {
	const quien = {};
	(function anotar(n, padre, lado) {
		if (n) {
			quien[n.id] = { v: n.v, rojo: Boolean(n.rojo), doble: Boolean(n.doble), padre, lado };
			anotar(n.izq, n.id, 'izq');
			anotar(n.der, n.id, 'der');
		}
	})(raiz, null, null);
	return quien;
}

/** Qué le ha pasado al rojo-negro entre dos momentos: { texto, mal, giros }. */
export function leerCambio(antes, ahora, entrante) {
	const ids = Object.keys(ahora);
	const seguidos = ids.find(id => ahora[id].rojo && ahora[ahora[id].padre]?.rojo);
	if (seguidos) {
		return { texto: `Dos rojos seguidos: ${ahora[ahora[seguidos].padre].v} y ${ahora[seguidos].v}. No se permite.`, mal: true, giros: 0 };
	}
	const falta = ids.find(id => ahora[id].doble);
	if (falta) {
		return leerFalta(ahora[falta]);
	}
	const comunes = ids.filter(id => antes[id]);
	const cambia = (id, que) => antes[id][que] !== ahora[id][que];
	const recolocado = comunes.some(id => cambia(id, 'padre') || cambia(id, 'lado'));
	if (ids.length > comunes.length) {
		return leerNuevo(comunes, ahora[entrante], recolocado);
	}
	if (Object.keys(antes).some(id => antes[id].v !== undefined && !ahora[id])) {
		return { texto: 'Todos los caminos conservan sus negros.', giros: 0 };
	}
	if (recolocado) {
		const giros = entrante ? girosDe(ahora[entrante]) : null;
		const pintado = comunes.some(id => cambia(id, 'rojo'));
		return { texto: `${pintado ? 'Cambian colores y hay' : 'Hay'} ${entrante ? enPalabras(giros) : 'que girar'}.`, giros };
	}
	if (comunes.some(id => cambia(id, 'rojo'))) {
		return { texto: 'Solo cambian colores. Nadie se mueve.', giros: 0 };
	}
	if (comunes.some(id => cambia(id, 'doble'))) {
		return { texto: 'Todos los caminos han perdido un negro a la vez.', giros: 0 };
	}
	return null;
}

function leerFalta({ v, padre }) {
	if (padre === null) {
		return { texto: 'A todos los caminos les falta el mismo negro: están igualados.', giros: 0 };
	}
	return { texto: v === undefined ? 'A un camino le falta un negro.' : `A los caminos que pasan por ${v} les falta un negro.`, mal: true, giros: 0 };
}

function leerNuevo(comunes, nuevo, recolocado) {
	if (comunes.length === 0) {
		return { texto: 'La raíz siempre es negra.', giros: 0 };
	}
	if (!recolocado) {
		return { texto: `${nuevo.v} cuelga en rojo de un negro. No hay nada que arreglar.`, giros: 0 };
	}
	return { texto: `${nuevo.v} entra en rojo y hay ${enPalabras(girosDe(nuevo))}.`, giros: girosDe(nuevo) };
}

/** Si la que llega acaba en el medio es que estaba por dentro: primero se endereza y luego se gira. */
const girosDe = nuevo => (nuevo.rojo ? 1 : 2);

const enPalabras = giros => (giros === 1 ? 'un giro' : 'dos giros');

/** Cuántos negros hay en un camino hacia abajo, o null si no son los mismos en todos. */
export function negros(n) {
	if (!n) {
		return 0;
	}
	const [izq, der] = [negros(n.izq), negros(n.der)];
	return n.hoja || izq === null || izq !== der ? null : izq + (n.rojo ? 0 : NEGRO);
}

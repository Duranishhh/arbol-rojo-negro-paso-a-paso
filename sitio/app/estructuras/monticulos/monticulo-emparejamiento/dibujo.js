import { colocarArbol } from '../../../vista/disposicion.js';
import { NODO } from '../../../vista/medidas.js';

const PASADAS = {
	1: 'Primera pasada: por parejas, hacia la derecha',
	2: 'Segunda pasada: todo en uno, hacia la izquierda'
};
const ANCHO_LETRA = 8;

/** Cada nodo unido a todos sus hijos, como se piensa. */
export function dibujarArbol(l, m) {
	dibujar(l, m, l.estrecho ? 6 : 14, nodo => {
		for (const hijo of nodo.hijos) {
			l.arista(`${hijo.id}.padre`, nodo.id, hijo.id, { flecha: false });
		}
	});
}

/** Los dos enlaces que bastan para guardarlo: al primer hijo y al hermano siguiente. */
export function dibujarEnlaces(l, m) {
	dibujar(l, m, 30, nodo => {
		if (nodo.hijos.length > 0) {
			l.arista(`${nodo.id}.hijo`, nodo.id, nodo.hijos[0].id);
		}
		nodo.hijos.slice(1).forEach((hermano, i) => {
			l.arista(`${nodo.hijos[i].id}.hermano`, nodo.hijos[i].id, hermano.id, { tono: 'b' });
		});
	});
}

function dibujar(l, m, hueco, enlazar) {
	const zonas = zonasDe(m).map(zona => medirZona(zona, hueco));
	if (zonas.length === 0) {
		l.nulo('vacio', 0, 0, { texto: 'vacío' });
		l.puntero('raíz', 'vacio', { fijo: true });
		return;
	}
	const separacion = l.estrecho ? 18 : 34;
	const ancho = zonas.reduce((suma, z) => suma + z.w, 0) + (zonas.length - 1) * separacion;
	const salto = saltoDeNivel(zonas);
	let x = -ancho / 2;
	for (const zona of zonas) {
		dibujarZona(l, zona, x + zona.w / 2, salto, enlazar);
		x += zona.w + separacion;
	}
	if (m.raiz) {
		l.puntero('raíz', m.raiz.id, { fijo: true, lado: 'izq' });
	}
	if (m.pasada) {
		// La pasada solo recorre los árboles sueltos, no el montículo que espera al lado.
		const inicio = m.raiz ? zonas[0].w + separacion - ancho / 2 : -ancho / 2;
		dibujarPasada(l, m.pasada.cual, inicio, ancho / 2);
	}
}

/** Grupos de árboles vecinos que comparten letrero, de izquierda a derecha. */
function zonasDe({ raiz, sueltos, letrero, pasada }) {
	const zona = (nombre, titulo, arboles) => ({ nombre, titulo, arboles });
	const zonas = [zona('monticulo', sueltos.length ? 'montículo' : null, raiz ? [raiz] : [])];
	if (!pasada) {
		zonas.push(zona('sueltos', letrero, sueltos));
	}
	else if (pasada.cual === 1) {
		const { hechos, pareja } = pasada;
		zonas.push(
			zona('hechos', hechos === 1 ? 'ya unido' : 'ya unidos', sueltos.slice(0, hechos)),
			zona('pareja', pareja === 2 ? 'pareja' : 'sin pareja', sueltos.slice(hechos, hechos + pareja)),
			zona('esperan', sueltos.length - hechos - pareja === 1 ? 'espera' : 'esperan', sueltos.slice(hechos + pareja))
		);
	}
	else {
		zonas.push(
			zona('esperan', sueltos.length === 2 ? 'espera' : 'esperan', sueltos.slice(0, -1)),
			zona('acumulado', 'acumulado', sueltos.slice(-1))
		);
	}
	return zonas.filter(z => z.arboles.length > 0);
}

/** Cuánto ocupa una zona, contando su letrero. */
function medirZona(zona, hueco) {
	const arboles = zona.arboles.map(raiz => {
		const puestos = colocarArbol(raiz, n => n.hijos, () => NODO, hueco);
		const xs = puestos.map(p => p.x);
		const x1 = Math.min(...xs) - NODO / 2;
		return { puestos, x1, w: Math.max(...xs) + NODO / 2 - x1 };
	});
	const separacion = hueco + 8;
	const ocupan = arboles.reduce((suma, a) => suma + a.w, 0) + (arboles.length - 1) * separacion;
	return { ...zona, arboles, separacion, ocupan, w: Math.max(ocupan, (zona.titulo?.length ?? 0) * ANCHO_LETRA) };
}

/** Un árbol muy hondo se aprieta un poco para no encogerse entero. */
function saltoDeNivel(zonas) {
	const hondo = Math.max(...zonas.flatMap(z => z.arboles.flatMap(a => a.puestos.map(p => p.nivel))));
	return hondo > 5 ? 56 : 70;
}

function dibujarZona(l, { nombre, titulo, arboles, separacion, ocupan }, centro, salto, enlazar) {
	let borde = centro - ocupan / 2;
	if (titulo) {
		l.tramo(`zona.${nombre}`, borde, borde + ocupan, -36, titulo);
	}
	for (const { puestos, x1, w } of arboles) {
		for (const { nodo, x, nivel } of puestos) {
			l.nodo(nodo.id, borde - x1 + x, nivel * salto, { texto: nodo.v });
		}
		puestos.forEach(({ nodo }) => enlazar(nodo));
		borde += w + separacion;
	}
}

/** El nombre de la pasada y una flecha en el sentido en que avanza. */
function dibujarPasada(l, cual, x1, x2) {
	const [desde, hasta] = cual === 1 ? [x1, x2] : [x2, x1];
	l.rotulo('pasada', (x1 + x2) / 2, -112, PASADAS[cual], { clase: 'fuerte' });
	l.linea(`sentido${cual}`, desde, -88, hasta, -88, { flecha: true, tono: 'tenue' });
}

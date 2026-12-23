// Los dos arreglos, uno encima del otro. Lo que vale se ve en grande y de color;
// la basura, pequeña y en gris: sigue escrita ahí. Solo crece la que se está leyendo o escribiendo.

import { enDenso, enDisperso, enlaceDe } from './modelo.js';

const ALTO = 44;
const Y_DISPERSO = 152;

export function dibujar(l, m) {
	// En el móvil, las filas largas llevan casillas más estrechas.
	const w = l.estrecho && m.universo > 10 ? 29 : 48;
	const x = i => (i - (m.universo - 1) / 2) * w;
	const izquierda = x(0) - w / 2;
	const dentro = new Set(m.valores);

	l.rotulo('denso', izquierda, -92, 'Denso: los números que están, seguidos y sin huecos', { clase: 'titulo', ancla: 'inicio' });
	m.denso.forEach((dato, i) => {
		const vale = i < m.cuantos;
		const recienEscrito = m.porContar && i === m.cuantos;
		l.casilla(enDenso(i), x(i), 0, { w, h: ALTO, indice: i, lados: lados(i, m.universo), tono: vale ? 'b' : 'vacio', texto: vale ? undefined : dato.v, mono: !recienEscrito });
		if (vale) {
			l.valor(dato, x(i), 0, { w: Math.max(w - 12, 24), h: 32, tono: 'b', exacto: true });
		}
	});

	l.rotulo('disperso', izquierda, Y_DISPERSO + 62, 'Disperso: en qué posición del denso está cada número', { clase: 'titulo', ancla: 'inicio' });
	m.disperso.forEach((posicion, valor) => {
		const vale = dentro.has(valor);
		l.casilla(enDisperso(valor), x(valor), Y_DISPERSO, { w, h: ALTO, indice: valor, lados: lados(valor, m.universo), tono: vale ? 'a' : 'vacio', texto: posicion, mono: !vale && valor !== m.preguntado });
	});

	dibujarEnlaces(l, m, dentro);
	// Con todos dentro, la primera libre cae justo después de la última casilla.
	l.ancla(enDenso(m.universo), x(m.universo), 0, w, ALTO);
	l.puntero('cuantos', enDenso(m.cuantos), { fijo: true, texto: `hay ${m.cuantos}` });
}

/** Adónde señala la casilla de cada número de dentro, y la del que se está preguntando aunque sea basura. */
function dibujarEnlaces(l, m, dentro) {
	const enlazar = (valor, trazo) => l.arista(enlaceDe(valor), enDisperso(valor), enDenso(m.disperso[valor]), { puerto: 'arriba', puertoFin: { lado: 'abajo', dy: 23 }, trazo });
	dentro.forEach(valor => enlazar(valor));
	if (m.preguntado !== null && !dentro.has(m.preguntado) && m.disperso[m.preguntado] < m.universo) {
		enlazar(m.preguntado, 'discontinuo');
	}
}

const lados = (i, n) => (i === 0 ? 'izq' : i === n - 1 ? 'der' : 'ninguno');

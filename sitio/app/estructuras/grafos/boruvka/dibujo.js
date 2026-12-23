import { dibujarGrafo } from '../../_comun/grafo.js';
import { nombre, enGrupo, eleccion } from './modelo.js';

const CASILLA = 34;
const ELECCION = { ancho: 46, alto: 30, y: 46 };

/** El grafo con un color por grupo; debajo, cada grupo con la arista que elige. */
export function dibujar(l, m, ajustes) {
	dibujarGrafo(l, m, ajustes, { peso: true, tono: v => m.grupoDe(v)?.tono });
	if (m.grupos.length === 0) {
		return;
	}
	const titulo = `${m.ronda > 0 ? `Ronda ${m.ronda} · ` : ''}Grupos: ${m.grupos.length}`;
	l.grupo('grupos', titulo, g => dibujarGrupos(g, m), { separacion: 34 });
}

function dibujarGrupos(l, m) {
	// Con un solo grupo ya no hay nada que elegir.
	const eligen = m.grupos.length > 1;
	let x = 0;
	for (const grupo of m.grupos) {
		const ancho = Math.max(grupo.miembros.length * CASILLA, ELECCION.ancho);
		dibujarMiembros(l, grupo, x + (ancho - grupo.miembros.length * CASILLA) / 2);
		if (eligen) {
			dibujarEleccion(l, m, grupo, x + ancho / 2);
		}
		x += ancho + 10;
	}
	l.rotulo('titulo.grupo', -12, 0, 'Grupo', { ancla: 'fin' });
	if (!eligen) {
		l.reserva('hueco', x / 2, ELECCION.y + 10, x, ELECCION.alto + 30);
		return;
	}
	l.rotulo('titulo.elige', -12, ELECCION.y, 'Elige', { ancla: 'fin' });
	l.rotulo('titulo.peso', -12, ELECCION.y + 30, 'Peso', { ancla: 'fin' });
}

/** Los vértices de un mismo grupo van pegados y del mismo color. */
function dibujarMiembros(l, { miembros, tono }, x) {
	miembros.forEach((id, i) => {
		const lados = miembros.length === 1 ? 'todos' : i === 0 ? 'izq' : i === miembros.length - 1 ? 'der' : 'ninguno';
		l.casilla(enGrupo({ id }), x + (i + 0.5) * CASILLA, 0, { w: CASILLA, h: CASILLA, texto: id, tono, lados });
	});
}

function dibujarEleccion(l, m, grupo, x) {
	const arista = grupo.elige && m.arista(grupo.elige);
	l.casilla(eleccion(grupo), x, ELECCION.y, { w: ELECCION.ancho, h: ELECCION.alto, texto: arista ? nombre(arista) : grupo.cerrado ? '—' : '' });
	if (arista) {
		l.rotulo(`peso.${grupo.miembros[0]}`, x, ELECCION.y + 30, String(arista.peso), { clase: 'dato' });
	}
}

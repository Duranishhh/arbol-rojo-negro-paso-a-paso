import { dibujarArbol } from '../../_comun/arbol.js';
import { medir } from '../../../vista/medidas.js';
import { mostrar } from '../../../nucleo/textos.js';

const ALTO = 38;
const RENGLON = 88;
/** En el móvil la fila se parte en dos renglones o más. */
const renglonEstrecho = tamano => Math.max(9, Math.ceil(tamano / 2));

/** El árbol con el tamaño de cada rama y, durante una consulta, la fila de puestos. */
export function dibujar(l, m, { verPuestos }) {
	const puesto = new Map(verPuestos ? m.nodos().map((n, i) => [n.id, `${i + 1}.º`]) : []);
	dibujarArbol(l, m, {
		separacion: 26,
		insignia: n => n.nota ?? '?', insigniaGrande: true,
		pie: n => puesto.get(n.id)
	});
	if (m.puestos) {
		l.grupo('puestos', '', g => dibujarPuestos(g, m), { separacion: 30 });
	}
}

/**
 * Una casilla por puesto. Solo aparecen los valores que ya se han averiguado; el
 * corchete abarca los puestos entre los que sigue la búsqueda.
 */
function dibujarPuestos(l, m) {
	const { tamano } = m;
	const { buscado, delante, detras, rama, contando, fichas } = m.puestos;
	const w = Math.max(40, ...m.valores().map(v => Math.ceil(medir(mostrar(v))) + 18));
	const porRenglon = l.estrecho ? renglonEstrecho(tamano) : tamano;
	const x = puesto => ((puesto - 1) % porRenglon) * w;
	const y = puesto => Math.floor((puesto - 1) / porRenglon) * RENGLON;

	for (let k = 1; k <= tamano; k++) {
		const estado = k <= delante ? 'visitado' : k > tamano - detras ? 'descartado' : undefined;
		l.casilla(`puesto[${k}]`, x(k), y(k), { w, h: ALTO, indice: k, estado: l.estados.get(`puesto[${k}]`) ?? estado });
	}
	fichas.forEach(f => l.valor(f, x(f.puesto), y(f.puesto), { w: w - 8, h: ALTO - 8 }));
	if (buscado) {
		l.puntero('buscado', `puesto[${buscado}]`);
	}
	const izquierda = -w / 2;
	l.rotulo('titulo', izquierda - 12, 0, 'Puestos', { clase: 'titulo', ancla: 'fin' });
	// El corchete va y viene: su sitio se guarda siempre, para que la fila no salte.
	l.reserva('sitio', izquierda, -ALTO / 2 - 20, 0, 40);
	const quedan = tamano - delante - detras;
	if ((rama || contando) && quedan > 0 && tamano <= porRenglon) {
		const [desde, hasta] = [x(delante + 1) - w / 2 + 3, x(tamano - detras) + w / 2 - 3];
		l.tramo('quedan', desde, hasta, -ALTO / 2 - 10, contando ? `quedan ${quedan}` : `rama de ${mostrar(rama.v)}`);
	}
}

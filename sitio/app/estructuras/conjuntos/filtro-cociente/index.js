import { definir, numero } from '../../../nucleo/definir.js';
import { FiltroCociente, huellaDe, resto } from './modelo.js';
import { dibujar } from './dibujo.js';
import textos from './textos.js';
import guia from './guia.js';

// ---- Campos --------------------------------------------------------------------

const clave = proponer => numero('valor', 'Clave', { min: 0, max: 999, proponer });

/** La mitad de las veces, cerca de una que ya está: así se forman tramos y racimos. */
const nueva = clave((m, azar) => {
	if (m.claves.length === 0 || azar.real() < 0.5) {
		return azar.entre(0, 999);
	}
	const decena = Math.floor(azar.elegir(m.claves).v / 10) * 10;
	return Math.min(999, decena + azar.entre(0, 14));
});

/** Una que está, otra con la misma huella, otra de un tramo que existe o una cualquiera. */
const estaONo = clave((m, azar) => {
	const suerte = azar.real();
	if (m.claves.length === 0 || suerte < 0.25) {
		return azar.entre(0, 999);
	}
	const { v } = azar.elegir(m.claves);
	return suerte < 0.55 ? v : suerte < 0.7 ? azar.entre(0, 9) * 100 + huellaDe(v) : v - v % 10 + azar.entre(0, 9);
});

const hacer = operacion => (...valores) => valores.map(valor => [operacion, { valor }]);
const anadir = hacer('anadir');
const consultar = hacer('consultar');

// ---- Reglas --------------------------------------------------------------------

const sinCulpables = culpables => culpables.length === 0 || culpables;

/** Los restos que no van detrás de uno menor de su mismo tramo, sin ser el primero. */
function fueraDeOrden(m) {
	const vistos = new Set();
	const orden = m.enOrden();
	return orden.filter((p, i) => {
		const { dato } = m.casillas[p];
		if (!dato || !vistos.has(dato.q)) {
			vistos.add(dato?.q);
			return false;
		}
		const previo = m.casillas[orden[i - 1]].dato;
		return previo?.q !== dato.q || previo.v >= dato.v;
	}).map(resto);
}

const malRecuperadas = m => Object.entries(m.recuperar())
	.filter(([p, huella]) => huella !== m.casillas[p].dato.q * 10 + m.casillas[p].dato.v)
	.map(([p]) => resto(p));

const guardada = (m, huella) => m.casillas.some(({ dato }) => dato && dato.q * 10 + dato.v === huella);

export default definir({
	id: 'filtro-cociente',
	textos,
	guia,
	estados: ['activo', 'comparando', 'nuevo', 'encontrado', 'frontera', 'visitado', 'descartado', 'error'],
	leyenda: {
		activo: 'Lo que se mira o acaba de cambiar', nuevo: 'Recién guardado', encontrado: 'Está', frontera: 'Tiene que correrse',
		visitado: 'Ya se ha pasado', descartado: 'Demuestra que no está', error: 'Falso positivo'
	},
	variantes: {
		clasico: {
			titulo: 'Clásico',
			resumen: 'Un resto y tres bits en cada casilla.',
			modelo: FiltroCociente,
			dibujar,
			operaciones: {
				anadir: { titulo: 'Añadir', principal: true, campos: [nueva], ayuda: 'Guarda el resto de su huella' },
				consultar: { titulo: 'Consultar', campos: [estaONo], frecuencia: 9, ayuda: 'Dice «seguro que no» o «puede que sí»' },
				vaciar: { titulo: 'Vaciar' }
			},
			reglas: [
				{ texto: 'Los restos con el mismo cociente van seguidos y de menor a mayor.', revisar: m => sinCulpables(fueraDeOrden(m)) },
				{ texto: 'Con cada resto y los tres bits se puede recuperar la huella entera.', revisar: m => sinCulpables(malRecuperadas(m)) },
				{ texto: 'Toda clave añadida tiene su huella en la tabla.', revisar: m => sinCulpables(m.claves.filter(d => !guardada(m, huellaDe(d.v))).map(d => d.id)) }
			],
			escenarios: [
				{ titulo: 'Entrar en medio de un tramo', texto: 'El resto nuevo se cuela en su orden y empuja a los demás.', preparar: anadir(341, 47, 152), mostrar: anadir(644), muestra: ['partir', 'marcada', 'sitio.mayor', 'correr', 'colocar.sigue', 'anadir.fin'] },
				{ titulo: 'Tres huellas con el mismo cociente', texto: 'Las tres quieren la casilla 3. Forman un tramo ordenado.', preparar: anadir(235), mostrar: anadir(38, 132), muestra: ['sitio.fin', 'colocar.sigue', 'destronado'] },
				{ titulo: 'Buscar un tramo que no está en su sitio', texto: 'Tres tramos se han empujado. Los bits dicen dónde ha acabado cada uno.', preparar: anadir(341, 47, 152, 563), mostrar: consultar(563), muestra: ['consultar.hay', 'racimo.inicio', 'racimo.contar', 'racimo.llegar', 'mirar.igual', 'consultar.acierto'] },
				{ titulo: 'Seguro que no está', texto: 'Tres formas de saberlo: por el bit, por el orden y porque el tramo se acaba.', preparar: anadir(341, 47), mostrar: consultar(258, 44, 749), muestra: ['consultar.ajena', 'mirar.mayor', 'mirar.fin'] },
				{ titulo: 'El filtro se confunde', texto: 'Nadie ha añadido 847, pero comparte huella con otra que sí.', preparar: anadir(341, 147), mostrar: [...consultar(847), ...anadir(847)], muestra: ['consultar.falso', 'anadir.mismaHuella'] },
				{ titulo: 'Un tramo nuevo y la vuelta al principio', texto: 'Detrás de la casilla 9 viene la 0.', preparar: anadir(91, 95), mostrar: anadir(8, 490), muestra: ['racimo.detras', 'colocar.abre', 'correr.vuelta', 'destronado'] }
			],
			retos: [
				{
					titulo: 'Engaña al filtro', texto: 'Consulta una clave que no esté en la lista y consigue un «puede que sí».', preparar: anadir(318, 52, 926), limite: 1,
					pista: 'El filtro solo ve las dos últimas cifras.', solucion: consultar(418), logrado: ({ claves }) => claves.includes('consultar.falso')
				},
				{
					titulo: 'Un racimo con tres tramos', texto: 'Con cinco claves, forma un solo racimo que tenga tres tramos.', limite: 5,
					pista: 'Un tramo de varios restos se mete en las casillas siguientes. Después, añade claves que quieran esas casillas.', solucion: anadir(41, 42, 43, 51, 61),
					logrado: ({ modelo }) => modelo.claves.length === 5 && modelo.racimos().length === 1 && modelo.tramos().length === 3
				}
			],
			casosLimite: [
				[...consultar(0), ...anadir(0, 0, 100), ...consultar(0, 200, 5)],
				// Llena: ni una clave más, pero las repetidas no molestan.
				[...anadir(90, 91, 92, 93, 94, 95, 96, 97, 98), ...anadir(90), ...consultar(97, 98, 60), ['vaciar', {}], ...anadir(98)],
				// El último racimo entra por la casilla 0 y se junta con el que había allí.
				[...anadir(99, 5, 98, 12, 97, 3), ...consultar(12, 3, 99)]
			]
		}
	}
});

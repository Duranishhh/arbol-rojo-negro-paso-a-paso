import { definir, numero } from '../../../nucleo/definir.js';
import { VanEmdeBoas, TOTAL, GRUPO, contenido } from './modelo.js';
import { dibujar } from './dibujo.js';
import textos from './textos.js';
import guia from './guia.js';

const limites = { titulo: 'Número', min: 0, max: TOTAL - 1 };
const cualquiera = numero('valor', 'Número', limites);
const deDentro = numero('valor', 'Número', {
	...limites,
	proponer: (m, azar) => {
		const dentro = m.valores();
		return dentro.length > 0 && azar.real() < 0.7 ? azar.elegir(dentro) : azar.entero(TOTAL);
	}
});

const insertar = (...valores) => valores.map(valor => ['insertar', { valor }]);
const eliminar = (...valores) => valores.map(valor => ['eliminar', { valor }]);
const todos = Array.from({ length: TOTAL }, (_, n) => n);

const bloquesDeCuatro = m => [m.resumen, ...m.grupos];

/** El mínimo solo está en su campo: abajo no puede aparecer. */
function minimoSoloArriba(m) {
	const mal = bloquesDeCuatro(m).filter(b => b.minimo && b.parejas[b.minimo.v >> 1][b.minimo.v % 2]);
	const { minimo } = m;
	if (minimo && contenido(m.grupos[Math.floor(minimo.v / GRUPO)]).includes(minimo.v % GRUPO)) {
		mal.push('entero');
	}
	return mal.length === 0 || mal;
}

function resumenAlDia(m) {
	const conocidos = contenido(m.resumen);
	const mal = m.grupos.filter((grupo, g) => conocidos.includes(g) !== Boolean(grupo.minimo));
	bloquesDeCuatro(m).forEach(b => b.avisos.forEach((aviso, a) => {
		if (aviso !== b.parejas[a].some(Boolean)) {
			mal.push(`${b.id}.aviso${a}`);
		}
	}));
	return mal.length === 0 || mal;
}

function maximoAlDia(m) {
	const mal = bloquesDeCuatro(m).filter(b => (contenido(b).at(-1) ?? null) !== b.maximo);
	if ((m.valores().at(-1) ?? null) !== m.maximo) {
		mal.push('entero');
	}
	return mal.length === 0 || mal;
}

export default definir({
	id: 'van-emde-boas',
	textos,
	guia,
	estados: ['activo', 'comparando', 'nuevo', 'encontrado', 'borrar', 'descartado'],
	variantes: {
		dieciseis: {
			titulo: 'Números del 0 al 15',
			resumen: 'Cuatro grupos de cuatro y un resumen que dice cuáles no están vacíos.',
			modelo: VanEmdeBoas,
			dibujar,
			contadores: { bloques: 'Bloques visitados' },
			leyenda: { activo: 'Donde se está trabajando', comparando: 'Se mira', nuevo: 'Acaba de llegar', descartado: 'Vacío, no se entra' },
			operaciones: {
				insertar: { titulo: 'Insertar', principal: true, campos: [cualquiera], ayuda: 'Mete un número en el conjunto' },
				siguiente: { titulo: 'Siguiente', campos: [cualquiera], ayuda: 'El menor de los que son mayores' },
				anterior: { titulo: 'Anterior', campos: [cualquiera], ayuda: 'El mayor de los que son menores' },
				consultar: { titulo: 'Consultar', campos: [deDentro], ayuda: 'Dice si está' },
				eliminar: { titulo: 'Eliminar', frecuencia: 7, campos: [deDentro], ayuda: 'Lo saca del conjunto' },
				extremos: { titulo: 'Mínimo y máximo', frecuencia: 1, ayuda: 'Los dos están apuntados arriba' },
				vaciar: { titulo: 'Vaciar' }
			},
			reglas: [
				{ texto: 'El mínimo de cada bloque solo está ahí: no se repite más abajo.', revisar: minimoSoloArriba },
				{ texto: 'El resumen conoce justo los grupos que tienen a alguien.', revisar: resumenAlDia },
				{ texto: 'El máximo apuntado en cada bloque es de verdad el mayor.', revisar: maximoAlDia }
			],
			escenarios: [
				{
					titulo: 'El siguiente, en otro grupo o en el mismo', texto: 'El resumen lleva del 7 al 14 sin pasar por el grupo vacío. El siguiente del 5, en cambio, está al lado.',
					preparar: insertar(2, 3, 4, 5, 7, 14, 15), mostrar: [['siguiente', { valor: 7 }], ['siguiente', { valor: 5 }]], muestra: ['sig.partir', 'sig.noQuedan', 'sig.saltar', 'sig.quedan', 'sig.fin']
				},
				{
					titulo: 'Llega uno más pequeño', texto: 'El 1 le quita el puesto al mínimo, y es el 2 quien acaba bajando.',
					preparar: insertar(2, 3, 4, 5, 7, 14, 15), mostrar: insertar(1), muestra: ['insertar.menor', 'insertar.grupoOcupado', 'dentro.casilla']
				},
				{
					titulo: 'Estrenar un grupo', texto: 'El grupo 2 está vacío. Hay que guardar el 9 y, además, avisar al resumen.',
					preparar: insertar(2, 3, 4, 5, 7, 14, 15), mostrar: insertar(9), muestra: ['insertar.grupoVacio', 'insertar.apuntar', 'dentro.casilla']
				},
				{
					titulo: 'Eliminar el mínimo', texto: 'Otro número sube a su puesto, su grupo se vacía y el resumen se entera.',
					preparar: insertar(2, 5, 9, 11, 14), mostrar: eliminar(2), muestra: ['eliminar.minimo', 'fuera.unico', 'eliminar.grupoVacio', 'fuera.minimo']
				},
				{
					titulo: 'El anterior que no está en ningún grupo', texto: 'Hacia atrás hay que acordarse del mínimo, que solo está arriba.',
					preparar: insertar(2, 9, 11, 14), mostrar: [['anterior', { valor: 9 }]], muestra: ['ant.noQuedan', 'ant.soloMinimo']
				},
				{
					titulo: 'Empezar de cero', texto: 'El primer número se queda arriba. El segundo ya tiene que bajar, y estrena un grupo y el resumen.',
					mostrar: insertar(6, 11), muestra: ['insertar.primero', 'insertar.mayor', 'insertar.grupoVacio', 'insertar.resumenVacio']
				}
			],
			retos: [
				{
					titulo: 'Cuatro grupos con lo justo', texto: 'Haz que los cuatro grupos tengan a alguien insertando solo cinco números.', limite: 5,
					pista: 'Hay un número que no baja a ningún grupo. ¿Cuál es?', solucion: insertar(0, 1, 5, 9, 13),
					logrado: ({ modelo }) => modelo.grupos.every(g => g.minimo)
				},
				{
					titulo: 'Un borrado que vacía un grupo', texto: 'Elimina un solo número y consigue que el resumen pierda un grupo sin que cambie el mínimo.',
					preparar: insertar(1, 4, 6, 10, 12, 13), limite: 1, pista: 'Busca un grupo en el que solo haya un número.', solucion: eliminar(10),
					logrado: ({ claves }) => claves.includes('eliminar.grupoVacio') && !claves.includes('eliminar.minimo')
				}
			],
			casosLimite: [
				[['siguiente', { valor: 0 }], ['anterior', { valor: 15 }], ['consultar', { valor: 3 }], ['extremos', {}], ...eliminar(3), ...insertar(6), ['extremos', {}], ['siguiente', { valor: 6 }], ['anterior', { valor: 6 }], ...insertar(6), ...eliminar(6)],
				[...insertar(...todos), ...todos.flatMap(valor => [['consultar', { valor }], ['anterior', { valor }]]), ...eliminar(...todos)],
				[...insertar(...todos.toReversed()), ...insertar(0, 5, 15), ...eliminar(...todos.toReversed())],
				[...insertar(0, 15), ...eliminar(15), ['extremos', {}], ['consultar', { valor: 7 }]],
				[...insertar(2, 14, 12), ...insertar(14, 12), ...eliminar(2, 12)]
			]
		}
	}
});

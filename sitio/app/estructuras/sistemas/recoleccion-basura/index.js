import { definir, elemento } from '../../../nucleo/definir.js';
import { Contadores, MarcarYBarrer } from './modelo.js';
import { dibujarContadores, dibujarMarcas } from './dibujo.js';
import textos from './textos.js';
import guia from './guia.js';

const nuevo = de => ['nuevo', { de }];
const enlazar = (de, a) => ['enlazar', { de, a }];
const cortar = (de, a) => ['cortar', { de, a }];
const RECOGER = ['recoger', {}];

const desde = titulo => elemento('de', titulo, m => [...m.variables, ...m.alcanzables()].map(o => [o.id, o.v]));
const hasta = elemento('a', 'Hasta', m => m.alcanzables().map(o => [o.id, o.v]));

/** Una flecha que exista de verdad: así las propuestas al azar cortan algo casi siempre. */
function unaFlecha(m, azar) {
	const utiles = m.flechas.filter(f => m.variable(f.de) || m.alcanzables().some(o => o.id === f.de));
	if (utiles.length === 0) {
		return {};
	}
	const { de, a } = azar.elegir(utiles);
	return { de, a };
}

const operaciones = {
	nuevo: { titulo: 'Crear objeto', principal: true, campos: [desde('Lo señala')], ayuda: 'Crea un objeto y hace que alguien lo señale.', frecuencia: 7 },
	enlazar: { titulo: 'Enlazar', campos: [desde('Desde'), hasta], ayuda: 'Una variable solo señala a un objeto; si ya tenía flecha, la cambia.', frecuencia: 6 },
	cortar: { titulo: 'Cortar flecha', campos: [desde('Desde'), hasta], proponer: unaFlecha, frecuencia: 7 }
};
const finales = { vaciar: { titulo: 'Empezar de cero' }, explicar: { titulo: '¿Qué estoy viendo?', ayuda: 'Explica el dibujo pieza a pieza', frecuencia: 2 } };

const arrastrar = (m, id) => m.objeto(id) !== null;

// Cuatro parejas en círculo. Al crear cada una se pierde la anterior.
const LETRAS = 'ABCDEFGH';
const parejas = [0, 2, 4, 6].flatMap(i => [nuevo('r'), nuevo(LETRAS[i]), enlazar(LETRAS[i + 1], LETRAS[i])]);

const casosLimite = [
	[['explicar', {}], nuevo('p'), ['explicar', {}], cortar('p', 'A'), cortar('p', 'A'), enlazar('q', 'Z'), nuevo('Z')],
	[nuevo('p'), enlazar('p', 'A'), enlazar('A', 'q'), enlazar('A', 'A'), nuevo('A'), nuevo('A'), nuevo('A'), enlazar('A', 'C'), cortar('p', 'A'), nuevo('A'), ['explicar', {}], ['vaciar', {}]],
	[...'pqrABCDE'].map(nuevo).concat([nuevo('p'), nuevo('H'), ['explicar', {}]]),
	[...parejas, nuevo('G'), ['explicar', {}]],
	[nuevo('p'), nuevo('A'), enlazar('B', 'A'), nuevo('B'), enlazar('q', 'C'), cortar('p', 'A'), cortar('q', 'C')]
];

export default definir({
	id: 'recoleccion-basura',
	textos,
	guia,
	estados: ['activo', 'nuevo', 'encontrado', 'borrar', 'frontera', 'visitado', 'descartado', 'error'],
	variantes: {
		contar: {
			titulo: 'Contar flechas',
			resumen: 'Cada objeto sabe cuántas flechas le llegan. Con 0, se borra en el acto.',
			modelo: Contadores,
			dibujar: dibujarContadores,
			arrastrar,
			estados: ['activo', 'nuevo', 'borrar', 'frontera', 'visitado', 'error'],
			leyenda: { nuevo: 'Recién creado', borrar: 'Se va a borrar', frontera: 'También a 0: espera su turno', visitado: 'En uso', error: 'Perdido: nadie puede usarlo' },
			contadores: { cambios: 'Cambios de contador', borrados: 'Objetos borrados' },
			operaciones: { ...operaciones, ...finales },
			costes: [
				{ operacion: 'Crear una flecha', medio: '1', peor: '1' },
				{ operacion: 'Cortar una flecha', medio: '1', peor: 'n', porque: 'Casi siempre es restar 1. Si se borra una cadena, hay que pasar por todos sus objetos.' }
			],
			memoria: 'un número por objeto. Y lo que ocupen los ciclos perdidos.',
			reglas: [
				{
					texto: 'El número de cada objeto es el de flechas que le llegan.',
					revisar: m => {
						const mal = m.objetos.filter(o => o.contador !== m.flechas.filter(f => f.a === o.id).length);
						return mal.length === 0 || mal;
					}
				},
				{
					texto: 'Ningún objeto se queda con el contador a 0.',
					revisar: m => {
						const mal = m.objetos.filter(o => o.contador === 0);
						return mal.length === 0 || mal;
					}
				},
				{
					texto: 'A todo lo que ocupa memoria se llega desde una variable.', orientativa: true,
					revisar: m => {
						const mal = m.inalcanzables();
						return mal.length === 0 || mal;
					}
				}
			],
			escenarios: [
				{
					titulo: 'Un corte borra una cadena', texto: 'Al borrar A, B se queda sin flechas y también se borra. C se salva, porque lo señala q.',
					preparar: [nuevo('p'), nuevo('A'), nuevo('B'), enlazar('q', 'C')], mostrar: [cortar('p', 'A')], muestra: ['contar.cero', 'cadena.cero', 'cadena.queda', 'contar.borrado']
				},
				{
					titulo: 'El ciclo que se queda', texto: 'A y B se señalan en círculo: forman un ciclo. Al cortar la única entrada, nadie los borra.',
					preparar: [nuevo('p'), nuevo('A'), enlazar('B', 'A')], mostrar: [cortar('p', 'A')], muestra: ['contar.queda', 'contar.perdidos']
				},
				{
					titulo: 'Cambiar de objeto', texto: 'Primero sube el contador del nuevo y después baja el del viejo.',
					preparar: [nuevo('p'), nuevo('q')], mostrar: [enlazar('p', 'B')], muestra: ['contar.sube', 'contar.cero', 'contar.borrado']
				},
				{
					titulo: 'Abrir el ciclo antes', texto: 'Si se corta primero la flecha que cierra el círculo, se borra todo.',
					preparar: [nuevo('p'), nuevo('A'), enlazar('B', 'A')], mostrar: [cortar('B', 'A'), cortar('p', 'A')], muestra: ['contar.queda', 'cadena.cero', 'contar.borrado']
				},
				{
					titulo: 'Se señala a sí mismo', texto: 'El ciclo más pequeño: un objeto solo.',
					preparar: [nuevo('p'), enlazar('A', 'A')], mostrar: [cortar('p', 'A')], muestra: ['contar.perdidoSolo']
				},
				{
					titulo: 'La memoria se llena de perdidos', texto: 'Seis de los ocho sitios los ocupan objetos que nadie puede usar.',
					preparar: parejas, mostrar: [nuevo('q')], muestra: ['contar.llenaPerdidos']
				}
			],
			retos: [
				{
					titulo: 'Que no quede nadie', texto: 'A, B y C se señalan en círculo y p señala a A. Vacía la memoria con solo dos cortes.',
					preparar: [nuevo('p'), nuevo('A'), nuevo('B'), enlazar('C', 'A')], limite: 2,
					pista: 'Si cortas primero la flecha de p, ya no podrás tocar las demás.', solucion: [cortar('C', 'A'), cortar('p', 'A')],
					logrado: ({ modelo, operaciones: hechas }) => modelo.objetos.length === 0 && hechas.every(o => o === 'cortar')
				},
				{
					titulo: 'Perder tres de golpe', texto: 'Partiendo de cero, consigue que un solo corte deje tres objetos perdidos.', limite: 5,
					pista: 'Haz un círculo de tres al que solo llegue una variable.', solucion: [nuevo('p'), nuevo('A'), nuevo('B'), enlazar('C', 'A'), cortar('p', 'A')],
					logrado: ({ modelo, operaciones: hechas }) => modelo.perdidos.length >= 3 && hechas.at(-1) === 'cortar'
				}
			],
			casosLimite
		},
		marcar: {
			titulo: 'Marcar y barrer',
			resumen: 'De vez en cuando se marca todo lo que se alcanza desde las variables y se borra el resto.',
			modelo: MarcarYBarrer,
			dibujar: dibujarMarcas,
			arrastrar,
			leyenda: {
				activo: 'La flecha que se sigue, o lo que cambia', nuevo: 'Recién creado o recién marcado', encontrado: 'Se queda', borrar: 'Sin marca: se borra',
				frontera: 'Marcado, falta mirar a quién señala', visitado: 'Marcado y mirado', descartado: 'Basura sin recoger', error: 'Nadie puede usarlo'
			},
			contadores: { seguidas: 'Flechas seguidas', barridos: 'Objetos mirados al barrer' },
			operaciones: { ...operaciones, recoger: { titulo: 'Recoger', ayuda: 'Busca y borra todo lo que ya no se alcanza', frecuencia: 4 }, ...finales },
			costes: [
				{ operacion: 'Crear o cortar una flecha', medio: '1', peor: '1', porque: 'No se comprueba nada.' },
				{ operacion: 'Recoger', medio: 'n', peor: 'n', porque: 'Se siguen todas las flechas de lo que está en uso y después se recorre la memoria entera. Mientras tanto, el programa espera.' }
			],
			memoria: 'una marca por objeto y la lista de pendientes mientras se recoge.',
			reglas: [
				{
					texto: 'Todo lo que se alcanza desde una variable sigue en la memoria.',
					revisar: m => m.variables.every(v => !v.a || m.objeto(v.a)) && m.alcanzables().every(o => o.flechas.every(id => m.objeto(id)))
				},
				{
					texto: 'Al terminar de recoger, nadie se queda con la marca.',
					revisar: m => {
						const mal = m.objetos.filter(o => o.marca);
						return mal.length === 0 || mal;
					}
				}
			],
			escenarios: [
				{
					titulo: 'Marcar y barrer', texto: 'C y D se señalan entre ellos, pero ninguna variable lleva hasta ahí.',
					preparar: [nuevo('p'), nuevo('A'), nuevo('r'), nuevo('C'), enlazar('D', 'C'), cortar('r', 'C'), nuevo('q'), enlazar('E', 'B')], mostrar: [RECOGER],
					muestra: ['marcar.empieza', 'marcar.marca', 'marcar.yaTiene', 'marcar.sinFlechas', 'barrer.empieza', 'barrer.sobra', 'barrer.fin']
				},
				{
					titulo: 'El ciclo deja de ser un problema', texto: 'Lo que contando flechas se quedaba para siempre, aquí se borra.',
					preparar: [nuevo('p'), nuevo('A'), enlazar('B', 'A')], mostrar: [cortar('p', 'A'), RECOGER], muestra: ['marcar.corta', 'marcar.perdidos', 'marcar.sinSalida', 'barrer.sobra']
				},
				{
					titulo: 'Se recoge cuando falta sitio', texto: 'Crear un objeto con la memoria llena pone en marcha la recogida.',
					preparar: parejas, mostrar: [nuevo('q')], muestra: ['nuevo.recoge', 'marcar.yaTiene', 'barrer.sobra', 'marcar.nace']
				},
				{
					titulo: 'Nada que borrar', texto: 'Un círculo al que sí se llega está en uso.',
					preparar: [nuevo('p'), nuevo('A'), nuevo('B'), enlazar('C', 'A')], mostrar: [RECOGER], muestra: ['marcar.yaTiene', 'barrer.sinBasura', 'barrer.queda']
				}
			],
			retos: [
				{
					titulo: 'Que queden dos', texto: 'p lleva a A, B, C y D en fila, y q señala a C. Con un corte y una recogida, deja solo dos objetos.',
					preparar: [nuevo('p'), nuevo('A'), nuevo('B'), nuevo('C'), enlazar('q', 'C')], limite: 2,
					pista: 'Piensa a quién se seguirá llegando después de cada corte.', solucion: [cortar('p', 'A'), RECOGER], logrado: ({ modelo }) => modelo.objetos.length === 2
				}
			],
			casosLimite: [...casosLimite, [RECOGER, ...parejas, RECOGER, RECOGER]]
		}
	}
});

import { definir, numero, elemento } from '../../../nucleo/definir.js';
import { MonticuloIndexado, NOMBRES } from './modelo.js';
import { dibujarTodo, dibujarSinArreglo } from './dibujo.js';
import textos from './textos.js';
import guia from './guia.js';

/** Propone casi siempre un nombre que está dentro, o que está fuera, según convenga. */
const proponerNombre = quiereDentro => (m, azar) => {
	const buenos = m.elementos.filter(e => m.contiene(e) === quiereDentro).map(e => e.v);
	return { nombre: azar.elegir(buenos.length > 0 && azar.real() < 0.85 ? buenos : NOMBRES) };
};

const nombre = elemento('nombre', 'Nombre', NOMBRES);

const prioridad = numero('valor', 'Prioridad', { min: 0, max: 99 });

/** insertar('A4', 'B9') prepara a A con prioridad 4 y a B con prioridad 9. */
const insertar = (...fichas) => fichas.map(f => ['insertar', { nombre: f[0], valor: Number(f.slice(1)) }]);
const cambiar = (quien, valor) => ['cambiar', { nombre: quien, valor }];
const quitar = quien => ['quitar', { nombre: quien }];

export default definir({
	id: 'monticulo-indexado',
	textos,
	guia,
	estados: ['activo', 'comparando', 'nuevo', 'borrar', 'encontrado'],
	variantes: {
		minimo: {
			titulo: 'De mínimos',
			resumen: 'Sale antes quien tiene el número más bajo, y ese número se puede cambiar sobre la marcha.',
			modelo: MonticuloIndexado,
			dibujar: dibujarTodo,
			vistas: {
				todo: { titulo: 'Árbol, tabla y arreglo', dibujar: dibujarTodo },
				sinArreglo: { titulo: 'Árbol y tabla', dibujar: dibujarSinArreglo }
			},
			vistaMovil: 'sinArreglo',
			contadores: { anotaciones: 'Anotaciones en la tabla' },
			operaciones: {
				insertar: { titulo: 'Insertar', principal: true, campos: [nombre, prioridad], proponer: proponerNombre(false), ayuda: 'Mete un nombre con su prioridad' },
				cambiar: { titulo: 'Cambiar prioridad', campos: [nombre, prioridad], proponer: proponerNombre(true), ayuda: 'Le pone otro número a alguien que ya está dentro', frecuencia: 7 },
				sacar: { titulo: 'Sacar al primero', ayuda: 'Sale quien tiene el número más bajo', frecuencia: 3 },
				quitar: { titulo: 'Quitar', campos: [nombre], proponer: proponerNombre(true), ayuda: 'Saca a uno cualquiera, esté donde esté' },
				buscar: { titulo: 'Buscar', campos: [nombre], proponer: proponerNombre(true), ayuda: 'Mira en qué posición está', frecuencia: 2 },
				consultar: { titulo: 'Consultar', ayuda: 'Mira quién sería el primero, sin sacarlo', frecuencia: 2 },
				vaciar: { titulo: 'Vaciar' }
			},
			reglas: [
				{
					texto: 'Ningún padre tiene un número mayor que el de sus hijos.',
					revisar: m => {
						const mal = m.monticulo.filter((e, i) => {
							const padre = i > 0 && m.monticulo[(i - 1) >> 1];
							return e && padre && m.vaAntes(e, padre);
						});
						return mal.length === 0 || mal;
					}
				},
				{
					texto: 'La tabla y el montículo dicen lo mismo: cada uno está en la posición anotada.',
					revisar: m => {
						const mal = m.elementos.filter(e => {
							const real = m.monticulo.findIndex(otro => otro?.v === e.v);
							return (real < 0 ? null : real) !== m.posicionDe(e);
						});
						return mal.length === 0 || mal;
					}
				}
			],
			escenarios: [
				{
					titulo: 'Alguien se adelanta', texto: 'G espera con un 20 y pasa a tener un 5. Es lo que hace el algoritmo de Dijkstra cuando encuentra un camino más corto.',
					preparar: insertar('A4', 'B9', 'C6', 'D15', 'E12', 'F10', 'G20'), mostrar: [cambiar('G', 5)], muestra: ['localiza', 'cambiar.menor', 'cambio', 'subir.para']
				},
				{
					titulo: 'El primero se retrasa', texto: 'A está en la raíz y su número empeora: baja hasta encontrar su sitio.',
					preparar: insertar('A1', 'B3', 'C5', 'D8', 'E6', 'F9'), mostrar: [cambiar('A', 14)], muestra: ['cambiar.mayor', 'bajar.dos.cambia', 'bajar.hoja']
				},
				{
					titulo: 'Quitar a uno del medio', texto: 'Se va D y el último tapa su hueco. Esta vez el sustituto tiene que subir.',
					preparar: insertar('A1', 'B10', 'C2', 'D11', 'E12', 'F3', 'G4'), mostrar: [quitar('D')], muestra: ['retirar.hueco', 'retirar.tapa', 'subir.gana']
				},
				{
					titulo: 'Sale el primero', texto: 'La raíz sale, el último ocupa su lugar y baja.',
					preparar: insertar('A2', 'B6', 'C4', 'D9', 'E7', 'F5'), mostrar: [['sacar', {}]], muestra: ['sacar.raiz', 'bajar.dos.cambia', 'retirar.fin']
				},
				{
					titulo: 'Entra alguien nuevo', texto: 'Cada vez que dos se cambian de sitio, la tabla se corrige con ellos.',
					preparar: insertar('C8', 'A5', 'F11', 'B14'), mostrar: insertar('H3'), muestra: ['insertar.anota', 'cambio', 'subir.raiz']
				},
				{
					titulo: 'Dentro o fuera', texto: 'La tabla avisa de que B ya está y de que H no ha entrado.',
					preparar: insertar('A3', 'B7', 'C5'), mostrar: [...insertar('B1'), ['buscar', { nombre: 'H' }]], muestra: ['insertar.repetido', 'falta']
				}
			],
			retos: [
				{
					titulo: 'De último a primero', texto: 'Con una sola operación, haz que G sea el siguiente en salir sin que se vaya nadie.',
					preparar: insertar('A2', 'B5', 'C4', 'D9', 'E7', 'F8', 'G6'), limite: 1, pista: 'Necesita un número menor que el de la raíz.', solucion: [cambiar('G', 1)],
					logrado: ({ modelo }) => modelo.monticulo.length === 7 && modelo.monticulo[0]?.v === 'G'
				},
				{
					titulo: 'Sin dejar hueco', texto: 'Quita a uno de los cuatro sin que nadie más tenga que moverse.',
					preparar: insertar('A5', 'B8', 'C7', 'D2'), limite: 1, pista: 'Mira la tabla: ¿quién tiene anotada la última posición?', solucion: [quitar('B')],
					logrado: ({ claves }) => claves.includes('retirar.ultimo')
				}
			],
			casosLimite: [
				[['sacar', {}], ['consultar', {}], quitar('A'), cambiar('A', 3), ['vaciar', {}]],
				[...insertar('A5'), cambiar('A', 1), cambiar('A', 9), cambiar('A', 9), ['consultar', {}], ['sacar', {}]],
				[...insertar('A5', 'B5', 'C5', 'D5', 'E5', 'F5', 'G5', 'H5', 'A1'), quitar('B'), quitar('H'), ['sacar', {}]],
				[...insertar('A1', 'B2'), cambiar('A', 7), cambiar('B', 4), quitar('A'), quitar('B')],
				[...insertar('A1', 'B2', 'C3', 'D4', 'E5', 'F6', 'G7', 'H8'), quitar('B'), quitar('C'), quitar('D')]
			]
		}
	}
});

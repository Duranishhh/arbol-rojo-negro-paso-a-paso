import { definir, texto } from '../../../nucleo/definir.js';
import { parametrosGrafo, operacionesEditar, arrastrar, casosLimiteGrafo } from '../../_comun/grafo.js';
import { Voraz, PorGrado, PorSaturacion, GRAFOS } from './modelo.js';
import { dibujarVoraz, dibujarPorGrado, dibujarPorSaturacion } from './dibujo.js';
import textos from './textos.js';
import guia from './guia.js';

const colorear = ['colorear', {}];
const ordenar = orden => ['ordenar', { orden }];
const unir = (de, a) => ['conectar', { de, a }];
const separar = (de, a) => ['desconectar', { de, a }];
const en = ejemplo => ({ parametros: { ejemplo } });

/** Las letras del grafo, barajadas y a veces solo unas cuantas. */
function ordenAlAzar(m, azar) {
	const letras = m.vertices.map(v => v.id);
	for (let i = letras.length - 1; i > 0; i--) {
		const j = azar.entero(i + 1);
		[letras[i], letras[j]] = [letras[j], letras[i]];
	}
	return letras.slice(0, azar.real() < 0.7 ? letras.length : 3).join('') || 'A';
}

const campoOrden = texto('orden', 'Orden', {
	largo: 12, patron: /^[a-z]+$/i, ayuda: 'escribe las letras de los vértices seguidas, como BADC.', proponer: ordenAlAzar
});

const hastaVaciarlo = { ...en('cuatro'), acciones: [...'ABCD'].flatMap(v => [colorear, ['quitarVertice', { vertice: v }]]).concat([colorear]) };
const sinAristas = { ...en('cuatro'), acciones: [...['AB', 'AC', 'AD', 'BC', 'BD', 'CD'].map(([a, b]) => separar(a, b)), colorear] };
// Siete vértices, todos vecinos: más colores que tonos.
const siete = {
	...en('cuatro'),
	acciones: [...Array(3).fill(['agregarVertice', {}]), ...[...'ABCDEFG'].flatMap((a, i, todas) => todas.slice(i + 1).map(b => unir(a, b))), colorear]
};
const casosLimite = [...casosLimiteGrafo, hastaVaciarlo, sinAristas, siete];

const mayorGrado = m => Math.max(0, ...m.vertices.map(v => m.grado(v)));
const usados = m => new Set(Object.values(m.color)).size;

const reglas = [
	{
		texto: 'Ninguna arista une dos vértices del mismo color.',
		revisar: m => {
			const malas = m.aristas.filter(e => m.color[e.de] && m.color[e.de] === m.color[e.a]);
			return malas.length === 0 || malas.map(e => e.id);
		}
	},
	{
		texto: 'Quien lleva un color tiene vecinos con todos los colores más bajos: no podía llevar ninguno de ellos.',
		revisar: m => {
			const malos = m.vertices.filter(v => m.prohibidos(v).filter(c => c < m.color[v.id]).length < (m.color[v.id] || 1) - 1);
			return malos.length === 0 || malos.map(v => v.id);
		}
	},
	{ texto: 'Nunca se gastan más colores que el mayor número de vecinos más uno.', revisar: m => usados(m) <= mayorGrado(m) + 1 }
];

const comun = {
	arrastrar,
	casosLimite,
	parametros: parametrosGrafo({ ejemplos: GRAFOS }),
	contadores: { abiertos: 'Colores abiertos' }
};
const boton = { colorear: { titulo: 'Colorear', principal: true } };

export default definir({
	id: 'coloreo',
	textos,
	guia,
	estados: ['activo', 'comparando', 'nuevo', 'encontrado', 'descartado', 'borrar'],
	comun,
	variantes: {
		voraz: {
			titulo: 'Voraz',
			resumen: 'Uno tras otro, en el orden que elijas, con el color libre más bajo.',
			modelo: Voraz,
			dibujar: dibujarVoraz,
			leyenda: { activo: 'A quién le toca', comparando: 'Vecino ya pintado', nuevo: 'Recién pintado o añadido', encontrado: 'Pintado del todo', descartado: 'Color prohibido' },
			operaciones: { ...boton, ordenar: { titulo: 'Cambiar el orden', campos: [campoOrden] }, ...operacionesEditar() },
			reglas,
			costes: [{ operacion: 'Colorear', medio: 'V + A', peor: 'V + A', porque: 'A cada vértice se le miran los vecinos una vez. Cada arista se mira, por tanto, dos veces.' }],
			escenarios: [
				{ titulo: 'Un horario de exámenes', texto: 'Cada vértice es un examen y cada color, una hora. Se unen los que comparten alumnos.', mostrar: [colorear], muestra: ['mira.nadie', 'mira.prohibidos', 'pinta.libre', 'pinta.nuevo', 'fin.sobran'] },
				{ titulo: 'Un mal orden', texto: 'Este grafo se puede pintar con dos colores, pero el orden alfabético lo lleva a cuatro.', ...en('corona'), mostrar: [colorear], muestra: ['pinta.nuevo', 'fin.sobran'] },
				{ titulo: 'El mismo grafo, otro orden', texto: 'Primero los de arriba y luego los de abajo: ahora salen dos.', ...en('corona'), preparar: [ordenar('ACEGBDFH')], mostrar: [colorear], muestra: ['pinta.libre', 'fin.justo'] },
				{ titulo: 'Un ciclo de cinco', texto: 'Los colores se alternan, pero al cerrar la vuelta hace falta un tercero.', ...en('pentagono'), mostrar: [colorear], muestra: ['pinta.nuevo', 'fin.justo'] },
				{ titulo: 'Todos vecinos de todos', texto: 'Nadie puede compartir: hay tantos colores como vértices.', ...en('cuatro'), mostrar: [colorear], muestra: ['pinta.nuevo', 'fin.justo'] }
			],
			retos: [
				{
					titulo: 'Tres horas bastan', texto: 'Cambia el orden de los exámenes para que salgan solo tres colores, sin tocar las aristas.', limite: 2,
					pista: 'Empieza por los que forman triángulos en el centro y deja D para el final.', solucion: [ordenar('EFGBACD'), colorear],
					logrado: ({ modelo, claves }) => claves.includes('fin.justo') && modelo.vertices.length === 7 && modelo.aristas.length === 11
				},
				{
					titulo: 'Hasta cinco colores', texto: 'Une vértices del mapa hasta que cuatro colores no basten, y coloréalo.', ...en('mapa'), limite: 6,
					pista: 'Hacen falta cinco vértices que sean todos vecinos de todos.', solucion: [unir('A', 'C'), unir('A', 'D'), unir('B', 'D'), colorear],
					logrado: ({ modelo, claves }) => claves.includes('fin.justo') && modelo.abiertos === 5
				}
			]
		},
		grado: {
			titulo: 'Por grado (Welsh-Powell)',
			resumen: 'Primero los que tienen más vecinos, agotando cada color antes de abrir otro.',
			modelo: PorGrado,
			dibujar: dibujarPorGrado,
			leyenda: { activo: 'A quién miramos', comparando: 'Vecino con ese color', nuevo: 'Recién pintado o añadido', encontrado: 'Pintado del todo', descartado: 'Tiene que esperar' },
			operaciones: { ...boton, ...operacionesEditar() },
			reglas: [
				...reglas.slice(0, 2),
				{
					texto: 'Una vez ordenada la fila, nadie tiene más vecinos que quien va delante.',
					revisar: m => {
						const fila = m.enFila();
						const malos = m.prioridad.length ? fila.filter((v, i) => i > 0 && m.grado(v) > m.grado(fila[i - 1])) : [];
						return malos.length === 0 || malos.map(v => v.id);
					}
				}
			],
			costes: [
				{ operacion: 'Ordenar por grado', medio: 'n log n', peor: 'n log n', porque: 'Es ordenar los vértices una vez.' },
				{ operacion: 'Repartir los colores', medio: 'V²', peor: 'V²', porque: 'Cada color repasa la fila, y en el peor caso hay tantos colores como vértices. Se supone que cada recién pintado avisa a sus vecinos.' }
			],
			escenarios: [
				{ titulo: 'Un horario de exámenes', texto: 'El orden alfabético gastaba cinco colores. Atendiendo antes a los de más vecinos salen cuatro.', mostrar: [colorear], muestra: ['grado.orden', 'color.abre', 'color.entra', 'color.choca', 'fin.sobran'] },
				{ titulo: 'Una región rodeada', texto: 'La del centro toca a las cinco: va primera y nadie comparte su color.', ...en('mapa'), mostrar: [colorear], muestra: ['color.choca', 'color.ultimo', 'fin.justo'] },
				{ titulo: 'Todos con el mismo grado', texto: 'Si todos tienen el mismo número de vecinos, ordenar no ayuda: gasta cuatro colores y bastaban dos.', ...en('corona'), mostrar: [colorear], muestra: ['color.choca', 'fin.sobran'] }
			],
			retos: [
				{
					titulo: 'Arregla la corona', texto: 'Añade aristas a la corona de ocho, sin quitar ninguna, para que este método termine gastando el mínimo.', ...en('corona'), limite: 5,
					pista: 'Une a cada uno de arriba con el que tiene justo debajo.', solucion: [unir('A', 'B'), unir('C', 'D'), unir('E', 'F'), unir('G', 'H'), colorear],
					logrado: ({ modelo, claves }) => claves.includes('fin.justo') && modelo.vertices.length === 8 && modelo.aristas.length > 12
				}
			]
		},
		saturacion: {
			titulo: 'Por saturación (DSatur)',
			resumen: 'Le toca siempre a quien ve más colores distintos a su alrededor.',
			modelo: PorSaturacion,
			dibujar: dibujarPorSaturacion,
			leyenda: { activo: 'A quién le toca', nuevo: 'Lo que acaba de cambiar', encontrado: 'Pintado del todo', descartado: 'Color prohibido' },
			operaciones: { ...boton, ...operacionesEditar() },
			reglas: [
				...reglas.slice(0, 2),
				{
					texto: 'La saturación apuntada es el número de colores distintos entre los vecinos.',
					revisar: m => {
						const malos = m.sinPintar().filter(v => m.tabla[v.id] && m.tabla[v.id].sat !== m.prohibidos(v).length);
						return malos.length === 0 || malos.map(v => v.id);
					}
				}
			],
			costes: [{ operacion: 'Colorear', medio: 'V²', peor: 'V²', porque: 'Antes de cada turno se busca la saturación más alta entre todos los que faltan. Con un montículo mejora si hay pocas aristas.' }],
			escenarios: [
				{ titulo: 'Un horario de exámenes', texto: 'El mismo grafo que en los otros métodos: aquí salen tres colores, el mínimo.', mostrar: [colorear], muestra: ['elige.primeroIgual', 'elige.desempate', 'satura.sube', 'fin.justo'] },
				{ titulo: 'La corona, resuelta', texto: 'Los colores pasan de vecino en vecino y salen dos. Si un grafo admite dos colores, este método siempre lo consigue.', ...en('corona'), mostrar: [colorear], muestra: ['satura.igual', 'elige.igual', 'fin.justo'] },
				{ titulo: 'Una región rodeada', texto: 'La del centro tiene más vecinos que nadie: empieza ella, y las demás dan la vuelta.', ...en('mapa'), mostrar: [colorear], muestra: ['elige.primero', 'fin.justo'] },
				{ titulo: 'También se equivoca', texto: 'Un grafo de siete vértices en el que gasta un color de más.', ...en('tropiezo'), mostrar: [colorear], muestra: ['pinta.nuevo', 'fin.sobran'] },
				{ titulo: 'Un ciclo de cinco', texto: 'El último se encuentra con un color distinto a cada lado.', ...en('pentagono'), mostrar: [colorear], muestra: ['pinta.nuevo', 'fin.justo'] }
			],
			retos: [
				{
					titulo: 'Quita la trampa', texto: 'Corta una sola arista de este grafo para que el método gaste el mínimo de colores.', ...en('tropiezo'), limite: 2,
					pista: 'Prueba a cortar una arista de uno de los triángulos.', solucion: [separar('F', 'G'), colorear],
					logrado: ({ modelo, claves }) => claves.includes('fin.justo') && modelo.vertices.length === 7 && modelo.aristas.length === 9
				}
			]
		}
	}
});

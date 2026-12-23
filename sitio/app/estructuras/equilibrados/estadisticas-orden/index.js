import { definir, numero, presente } from '../../../nucleo/definir.js';
import { insertar, reglaOrden, MAXIMO } from '../../_comun/arbol.js';
import { cadaNodo, reglaEquilibrio } from '../../_comun/avl-anotado.js';
import { ArbolPosiciones } from './modelo.js';
import { dibujar } from './dibujo.js';
import textos from './textos.js';
import guia from './guia.js';

const eliminar = valor => ['eliminar', { valor }];
const elegir = puesto => ['elegir', { puesto }];
const puestoDe = valor => ['puestoDe', { valor }];
const contarEntre = (desde, hasta) => ['contarEntre', { desde, hasta }];

/** Metidos en este orden, llenan el árbol por niveles y no hay que girar. */
const DOCE = insertar(50, 25, 70, 12, 38, 60, 85, 6, 18, 31, 44, 78);

const valorPresente = presente(m => m.valores());

export default definir({
	id: 'estadisticas-orden',
	textos,
	guia,
	estados: ['activo', 'comparando', 'nuevo', 'borrar', 'encontrado', 'visitado', 'descartado', 'solucion', 'error'],
	variantes: {
		avl: {
			titulo: 'Sobre un AVL',
			resumen: 'Cada nodo anota cuántos hay en su rama, y los giros mantienen la cuenta.',
			modelo: ArbolPosiciones,
			dibujar,
			ajustes: { verPuestos: { titulo: 'Puesto debajo de cada nodo', inicial: false } },
			leyenda: { visitado: 'Va por delante', descartado: 'Va detrás', error: 'Se inclina demasiado', solucion: 'Entre los dos valores' },
			contadores: { notas: 'Tamaños cambiados' },
			operaciones: {
				insertar: { titulo: 'Insertar', principal: true, campos: [numero()] },
				eliminar: { titulo: 'Eliminar', campos: [valorPresente], frecuencia: 5 },
				elegir: { titulo: 'Elegir puesto', ayuda: 'Quién ocupa un puesto. El menor de todos ocupa el 1', campos: [numero('puesto', 'Puesto', { min: 1, max: m => m.tamano })] },
				puestoDe: { titulo: 'Situar', ayuda: 'Qué puesto ocupa un valor', campos: [valorPresente] },
				mediana: { titulo: 'Mediana', ayuda: 'El valor que queda en medio' },
				contarEntre: {
					titulo: 'Contar', ayuda: 'Cuántos hay entre dos valores, contándolos a ellos si están', campos: [numero('desde', 'Desde'), numero('hasta', 'Hasta')],
					proponer: (m, azar) => {
						const [desde, hasta] = [azar.entre(1, 99), azar.entre(1, 99)].sort((a, b) => a - b);
						return { desde, hasta };
					}
				},
				vaciar: { titulo: 'Vaciar' }
			},
			reglas: [
				{ texto: 'El número junto a cada nodo es su tamaño: cuántos hay en su rama, contándose a sí mismo.', revisar: cadaNodo((n, m) => n.nota === m.nodos(n).length) },
				reglaEquilibrio,
				reglaOrden
			],
			escenarios: [
				{ titulo: '¿Quién ocupa el puesto 6?', texto: 'Tres nodos mirados bastan para saberlo, sin recorrer los cinco anteriores.', preparar: DOCE, mostrar: [elegir(6)], muestra: ['elegir.izq', 'elegir.der', 'elegir.descuenta', 'elegir.es'] },
				{ titulo: '¿Qué puesto tiene el 78?', texto: 'La pregunta contraria: se busca el valor y se va sumando a los que quedan por delante.', preparar: DOCE, mostrar: [puestoDe(78)], muestra: ['puesto.mayor', 'puesto.menor', 'puesto.es'] },
				{ titulo: 'Un giro cambia dos tamaños', texto: 'El 5 obliga a girar. Los tamaños se arreglan sin volver a contar el árbol.', preparar: insertar(40, 20, 60, 10, 30), mostrar: insertar(5), muestra: ['insertar.suma', 'caso.recto', 'giro.medio', 'giro.sube', 'giro.baja'] },
				{ titulo: 'Eliminar un nodo con dos hijos', texto: 'La copia va arriba, pero el hueco se abre abajo. Lo que importa es desde dónde se resta.', preparar: DOCE, mostrar: [eliminar(50)], muestra: ['eliminar.copia', 'eliminar.resta.abajo'] },
				{ titulo: '¿Cuántos hay entre 20 y 62?', texto: 'Se apartan los que sobran por cada lado. Los de en medio no se visitan uno a uno.', preparar: DOCE, mostrar: [contarEntre(20, 62)], muestra: ['entre.antes.fuera', 'entre.despues.fuera', 'entre.despues.sigue', 'entre.fin'] },
				{ titulo: 'La mediana mientras llegan datos', texto: 'Entra un valor nuevo y la mediana cambia. No hay que volver a ordenar nada.', preparar: DOCE, mostrar: [['mediana', {}], ...insertar(47), ['mediana', {}]], muestra: ['mediana.par', 'mediana.impar', 'mediana.es'] }
			],
			retos: [
				{
					titulo: 'Acertar a la primera', texto: 'Pregunta por un puesto que se resuelva mirando un solo nodo.', preparar: insertar(60, 30, 80, 15, 45, 70, 90, 10, 20), limite: 1,
					pista: 'La búsqueda empieza en la raíz. ¿Cuántos van por delante de ella?', solucion: [elegir(6)],
					logrado: ({ claves }) => claves.includes('elegir.es') && !claves.includes('elegir.izq') && !claves.includes('elegir.der')
				},
				{
					titulo: 'Subir dos puestos', texto: 'El 60 ocupa el puesto 9. Con dos operaciones, haz que ocupe el 7.', preparar: DOCE, limite: 2,
					pista: 'Su puesto es uno más que los que van por delante. Los que van detrás no cuentan.', solucion: [eliminar(6), eliminar(44)], logrado: ({ modelo }) => modelo.valores()[6] === 60
				}
			],
			casosLimite: [
				[eliminar(5), puestoDe(5), elegir(1), ['mediana', {}], contarEntre(1, 9), ...insertar(5, 5), elegir(2), elegir(1), puestoDe(5), puestoDe(9), eliminar(9), ['mediana', {}], contarEntre(6, 9), contarEntre(9, 1), eliminar(5), ['vaciar', {}]],
				[...insertar(...Array.from({ length: MAXIMO + 1 }, (_, i) => i)), elegir(MAXIMO), puestoDe(MAXIMO), contarEntre(-999, 999)],
				[...insertar(40, 20, 60, 10, 30), ...insertar(35)],
				[...insertar(5, 8), eliminar(5), eliminar(8)],
				[...insertar(40, 20, 60, 10, 30), eliminar(60)],
				[...DOCE, contarEntre(25, 70), contarEntre(32, 37), eliminar(44), eliminar(25)]
			]
		}
	}
});

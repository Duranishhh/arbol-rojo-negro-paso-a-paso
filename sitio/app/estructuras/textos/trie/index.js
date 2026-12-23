import { definir } from '../../../nucleo/definir.js';
import { MAX_PALABRAS, insertar, palabraNueva, palabraPresente, prefijo, ramasDistintas, marcasJustas } from '../../_comun/palabras.js';
import { Trie } from './modelo.js';
import { dibujar } from './dibujo.js';
import textos from './textos.js';
import guia from './guia.js';

const con = (operacion, palabra) => [[operacion, { palabra }]];

const hojasMarcadas = {
	texto: 'Si de un nodo no sale ninguna rama, tiene marca de fin. Salvo la raíz.',
	revisar: m => {
		const mal = m.nodos().filter(n => n !== m.raiz && n.hijos.length === 0 && !n.fin);
		return mal.length === 0 || mal;
	}
};

export default definir({
	id: 'trie',
	textos,
	guia,
	estados: ['activo', 'nuevo', 'encontrado', 'comparando'],
	leyenda: { encontrado: 'Aquí termina la palabra', comparando: 'Letra sin rama' },
	variantes: {
		clasico: {
			titulo: 'Clásico',
			resumen: 'Una letra en cada rama.',
			modelo: Trie,
			dibujar,
			contadores: { letras: 'Letras leídas', creados: 'Nodos creados', borrados: 'Nodos borrados' },
			operaciones: {
				insertar: { titulo: 'Insertar', principal: true, campos: [palabraNueva] },
				buscar: { titulo: 'Buscar', campos: [palabraPresente] },
				autocompletar: { titulo: 'Autocompletar', campos: [prefijo], ayuda: 'Busca las palabras que empiezan por lo que escribas' },
				eliminar: { titulo: 'Eliminar', campos: [palabraPresente], frecuencia: 6 },
				listar: { titulo: 'Leer todas', ayuda: 'Recorre el trie y saca las palabras por orden alfabético', frecuencia: 2 },
				vaciar: { titulo: 'Vaciar' }
			},
			reglas: [hojasMarcadas, ramasDistintas, marcasJustas],
			escenarios: [
				{
					titulo: 'Compartir el principio', texto: 'Entra «casero»: la mitad del camino ya estaba hecha.',
					preparar: insertar('casa', 'casas', 'cosa', 'sol'), mostrar: insertar('casero'), muestra: ['insertar.sigue', 'insertar.crea', 'insertar.resto', 'insertar.marca']
				},
				{
					titulo: 'Dos maneras de no estar', texto: 'A «cama» le falta una rama. A «cas» solo le falta la marca de fin.',
					preparar: insertar('casa', 'casas', 'caso', 'cosa'), mostrar: [...con('buscar', 'cama'), ...con('buscar', 'cas')], muestra: ['buscar.falta', 'buscar.prefijo']
				},
				{
					titulo: 'Autocompletar', texto: 'Se escriben tres letras y salen todas las palabras que empiezan así.',
					preparar: insertar('casa', 'casas', 'caso', 'casco', 'cosa', 'sol'), mostrar: con('autocompletar', 'cas'), muestra: ['completar.zona', 'completar.avanza', 'completar.vuelve', 'completar.fin']
				},
				{
					titulo: 'Una palabra dentro de otra', texto: 'El camino de «sol» ya existe por «solar». Solo hay que marcarlo.',
					preparar: insertar('solar', 'sal', 'mar'), mostrar: insertar('sol'), muestra: ['insertar.soloMarca']
				},
				{
					titulo: 'Eliminar sin borrar nodos', texto: 'El camino de «casas» pasa por el nodo de «casa»: se le quita la marca de fin, pero el nodo se queda.',
					preparar: insertar('casa', 'casas', 'caso', 'sol'), mostrar: con('eliminar', 'casa'), muestra: ['eliminar.marca', 'eliminar.masRamas']
				},
				{
					titulo: 'Eliminar borrando hacia atrás', texto: 'Al quitar «camino» se van tres nodos, y se para donde empieza lo compartido.',
					preparar: insertar('cama', 'camino', 'cosa', 'sol'), mostrar: con('eliminar', 'camino'), muestra: ['eliminar.poda', 'eliminar.masRamas']
				}
			],
			retos: [
				{
					titulo: 'Gratis', texto: 'Guarda una palabra nueva sin que haga falta crear ningún nodo.', preparar: insertar('camino', 'panal', 'solar'), limite: 1,
					pista: 'Busca una palabra que ya esté escrita dentro del trie, empezando por la raíz.', solucion: insertar('pan'),
					logrado: ({ claves }) => claves.includes('insertar.soloMarca')
				},
				{
					titulo: 'Tres palabras, cuatro nodos', texto: 'Guarda tres palabras en un trie vacío usando solo cuatro nodos, sin contar la raíz.', limite: 3,
					pista: 'Cuanto más compartan, menos nodos. ¿Y si una es el principio de otra?', solucion: insertar('sino', 'sin', 'si'),
					logrado: ({ modelo: m }) => m.cuantas === 3 && m.nodos().length === 5
				}
			],
			casosLimite: [
				[['listar', {}], ...con('buscar', 'a'), ...con('autocompletar', 'a'), ...con('eliminar', 'a')],
				[...insertar('a', 'a'), ...con('eliminar', 'a'), ...con('buscar', 'a'), ['listar', {}]],
				[...insertar('sol', 'solar'), ...con('eliminar', 'solar'), ...con('eliminar', 'sol')],
				[...insertar('ñandúes', 'niño', 'nube', 'órbita', 'oca', 'pez'), ['listar', {}], ...con('autocompletar', 'ñ')],
				// Las más largas, hasta que no caben más; repetir una sí se puede.
				[...insertar(...[...'abcdefghijklm'].slice(0, MAX_PALABRAS + 1).map(letra => letra + 'aaaaaaa'), 'aaaaaaaa'), ['listar', {}]]
			]
		}
	}
});

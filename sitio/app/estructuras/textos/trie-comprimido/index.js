import { definir } from '../../../nucleo/definir.js';
import { MAX_PALABRAS, insertar, palabraNueva, palabraPresente, prefijo, ramasDistintas, marcasJustas } from '../../_comun/palabras.js';
import { TrieComprimido } from './modelo.js';
import { dibujar } from './dibujo.js';
import textos from './textos.js';
import guia from './guia.js';

const con = (operacion, palabra) => [[operacion, { palabra }]];

const sinNodosDePaso = {
	texto: 'Un nodo sin marca de fin tiene al menos dos ramas, salvo la raíz.',
	revisar: m => {
		const mal = m.nodos().filter(n => n !== m.raiz && !n.fin && n.hijos.length < 2);
		return mal.length === 0 || mal;
	}
};

export default definir({
	id: 'trie-comprimido',
	textos,
	guia,
	estados: ['activo', 'comparando', 'nuevo', 'encontrado', 'visitado'],
	leyenda: { encontrado: 'Aquí termina la palabra', visitado: 'Letras que coinciden', comparando: 'Letras que no coinciden' },
	variantes: {
		radix: {
			titulo: 'Árbol radix',
			resumen: 'Varias letras seguidas en cada rama.',
			modelo: TrieComprimido,
			dibujar,
			contadores: { letras: 'Letras leídas', creados: 'Nodos creados', borrados: 'Nodos borrados' },
			operaciones: {
				insertar: { titulo: 'Insertar', principal: true, campos: [palabraNueva] },
				buscar: { titulo: 'Buscar', campos: [palabraPresente] },
				autocompletar: { titulo: 'Autocompletar', campos: [prefijo], ayuda: 'Busca las palabras que empiezan por lo que escribas' },
				eliminar: { titulo: 'Eliminar', campos: [palabraPresente], frecuencia: 6 },
				listar: { titulo: 'Leer todas', ayuda: 'Recorre el trie y saca las palabras por orden alfabético', frecuencia: 2 },
				desplegar: { titulo: 'Desplegar', ayuda: 'Compara con el trie normal: un nodo por cada letra', frecuencia: 2 },
				vaciar: { titulo: 'Vaciar' }
			},
			reglas: [sinNodosDePaso, ramasDistintas, marcasJustas],
			escenarios: [
				{
					titulo: 'Partir una rama', texto: '«romance» y «romano» van juntas hasta la mitad de una rama.',
					preparar: insertar('romano', 'romanos', 'rosa', 'rubí'), mostrar: insertar('romance'), muestra: ['seguir', 'insertar.separa', 'insertar.parte', 'insertar.otraRama']
				},
				{
					titulo: 'Una palabra que acaba a la mitad', texto: '«sol» es el principio de «solar», pero ahí no hay ningún nodo.',
					preparar: insertar('solar', 'sal', 'mar'), mostrar: insertar('sol'), muestra: ['insertar.corta', 'insertar.parte', 'insertar.marcaMedio']
				},
				{
					titulo: 'Eliminar y volver a unir', texto: 'Sin «romance», un nodo se queda sin nada que separar.',
					preparar: insertar('romano', 'romance', 'rosa', 'rubí'), mostrar: con('eliminar', 'romance'), muestra: ['eliminar.hoja', 'eliminar.une']
				},
				{
					titulo: 'El mismo conjunto, sin comprimir', texto: 'Cinco palabras: compara los nodos que hacen falta de cada manera.',
					preparar: insertar('romano', 'romanos', 'romance', 'rosa', 'rubí'), mostrar: [['desplegar', {}]], muestra: ['desplegar.abre', 'desplegar.cierra']
				},
				{
					titulo: 'Tres maneras de no estar', texto: 'Falta la rama, se separa a la mitad o se acaba a la mitad.',
					preparar: insertar('camino', 'camisa', 'cosa'), mostrar: [...con('buscar', 'sol'), ...con('buscar', 'casa'), ...con('buscar', 'camis')], muestra: ['buscar.falta', 'buscar.separa', 'buscar.corta']
				},
				{
					titulo: 'Autocompletar desde media rama', texto: 'El prefijo no llega a ningún nodo, y aun así sirve.',
					preparar: insertar('camino', 'camisa', 'camisas', 'cosa'), mostrar: con('autocompletar', 'cam'), muestra: ['completar.corta', 'completar.vuelve']
				}
			],
			retos: [
				{
					titulo: 'Dos cortes', texto: 'Con tres palabras, haz que se partan dos ramas.', limite: 3,
					pista: 'Busca una tercera que se separe de las otras antes de lo que ellas se separan entre sí.', solucion: insertar('casa', 'caso', 'cama'),
					logrado: ({ claves }) => claves.filter(c => c === 'insertar.parte').length === 2
				},
				{
					titulo: 'Un borrado sin borrar', texto: 'Elimina una palabra sin que desaparezca ningún nodo.', preparar: insertar('sol', 'solar', 'solo', 'mar', 'mares'), limite: 1,
					pista: 'Busca una palabra en cuyo final se separen otras dos.', solucion: con('eliminar', 'sol'),
					logrado: ({ claves }) => claves.includes('eliminar.masRamas') && !claves.includes('eliminar.hoja')
				}
			],
			casosLimite: [
				[['listar', {}], ['vaciar', {}], ['desplegar', {}], ...con('buscar', 'a'), ...con('autocompletar', 'a'), ...con('eliminar', 'a')],
				[...insertar('a', 'b', 'a'), ['desplegar', {}], ...con('eliminar', 'a'), ...con('eliminar', 'b'), ['listar', {}]],
				[...insertar('sol', 'solar', 'solares'), ...con('eliminar', 'solar'), ...con('eliminar', 'sol'), ...con('eliminar', 'solares')],
				[...insertar('casa', 'caso', 'cas'), ...con('buscar', 'cas'), ...con('eliminar', 'cas'), ...con('buscar', 'cas'), ...con('autocompletar', 'cama')],
				// Las más largas, hasta que no caben más; repetir una sí se puede.
				[...insertar(...[...'abcdefghijklm'].slice(0, MAX_PALABRAS + 1).map(letra => letra + 'aaaaaaa'), 'aaaaaaaa'), ['desplegar', {}], ['listar', {}]]
			]
		}
	}
});

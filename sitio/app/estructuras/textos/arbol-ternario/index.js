import { definir } from '../../../nucleo/definir.js';
import { MAX_PALABRAS, compararLetras, insertar, palabraNueva, palabraPresente, prefijo, marcasJustas } from '../../_comun/palabras.js';
import { ArbolTernario, SALIDAS } from './modelo.js';
import { dibujar, dibujarDePie } from './dibujo.js';
import textos from './textos.js';
import guia from './guia.js';

const con = (operacion, palabra) => [[operacion, { palabra }]];

const sinNodosDeSobra = {
	texto: 'En cada nodo termina una palabra o continúa alguna por la salida igual.',
	revisar: m => {
		const mal = m.nodos().filter(n => !n.fin && !n.igual);
		return mal.length === 0 || mal;
	}
};

/** Las letras que compiten por un mismo sitio: un nodo y lo que cuelga de sus lados. */
const mismoSitio = n => (n ? [...mismoSitio(n.menor), n, ...mismoSitio(n.mayor)] : []);

const ladosEnOrden = {
	texto: 'Por menor solo hay letras que van antes; por mayor, solo letras que van después.',
	revisar: m => {
		const mal = m.nodos().filter(n => {
			const [antes, despues] = [mismoSitio(n.menor), mismoSitio(n.mayor)];
			return antes.some(o => compararLetras(o.v, n.v) >= 0) || despues.some(o => compararLetras(o.v, n.v) <= 0);
		});
		return mal.length === 0 || mal;
	}
};

/** Cuántas veces se sale por un lado, como mucho, antes de acertar la primera letra. */
const ladosDesde = n => (n ? 1 + Math.max(ladosDesde(n.menor), ladosDesde(n.mayor)) : 0);

const CINCO = ['ala', 'eco', 'luz', 'paz', 'uva'];

export default definir({
	id: 'arbol-ternario',
	textos,
	guia,
	estados: ['comparando', 'activo', 'visitado', 'nuevo', 'encontrado', 'borrar'],
	leyenda: { activo: 'Por aquí seguimos', visitado: 'Letra ya acertada', encontrado: 'Aquí termina la palabra' },
	variantes: {
		clasico: {
			titulo: 'Clásico',
			resumen: 'Menor, igual o mayor en cada letra.',
			modelo: ArbolTernario,
			dibujar,
			vistas: { tumbado: { titulo: 'De lado', dibujar }, pie: { titulo: 'De pie', dibujar: dibujarDePie } },
			vistaMovil: 'pie',
			ajustes: { vacias: { titulo: 'Mostrar salidas vacías', inicial: false } },
			contadores: { creados: 'Nodos creados', borrados: 'Nodos borrados' },
			operaciones: {
				insertar: { titulo: 'Insertar', principal: true, campos: [palabraNueva] },
				buscar: { titulo: 'Buscar', campos: [palabraPresente] },
				autocompletar: { titulo: 'Autocompletar', campos: [prefijo], ayuda: 'Busca las palabras que empiezan por lo que escribas' },
				eliminar: { titulo: 'Eliminar', campos: [palabraPresente], frecuencia: 7 },
				listar: { titulo: 'Leer todas', ayuda: 'Saca todas las palabras por orden alfabético', frecuencia: 2 },
				contarVacias: { titulo: 'Salidas vacías', ayuda: 'Compara el sitio que gasta con el de un trie', frecuencia: 2 },
				vaciar: { titulo: 'Vaciar' }
			},
			reglas: [ladosEnOrden, sinNodosDeSobra, marcasJustas],
			escenarios: [
				{
					titulo: 'Tres salidas', texto: 'Entra «cosa» y usa las tres. Solo por la salida igual se pasa a la letra siguiente.',
					preparar: insertar('mesa', 'casa', 'cama', 'sol'), mostrar: insertar('cosa'), muestra: ['bajar.menor', 'bajar.igual', 'bajar.mayor', 'insertar.crea', 'insertar.resto', 'insertar.marca']
				},
				{
					titulo: 'Dos maneras de no estar', texto: 'De «cena» falta el nodo de la segunda letra. A «cas» solo le falta la marca de fin.',
					preparar: insertar('mesa', 'casa', 'caso', 'cosa'), mostrar: [...con('buscar', 'cena'), ...con('buscar', 'cas')], muestra: ['buscar.falta', 'buscar.prefijo']
				},
				{
					titulo: 'Autocompletar', texto: 'Se aciertan las letras del prefijo y se lee lo que cuelga por igual.',
					preparar: insertar('mar', 'sol', 'mesa', 'marea', 'marco', 'mil'), mostrar: con('autocompletar', 'mar'), muestra: ['completar.zona', 'completar.propia', 'completar.sigue', 'completar.vuelve', 'completar.fin']
				},
				{
					titulo: 'Si llegan ya ordenadas', texto: 'Cinco palabras por orden alfabético forman una escalera. Hay que bajarla entera para acertar la primera letra de «uva».',
					preparar: insertar(...CINCO), mostrar: con('buscar', 'uva'), muestra: ['bajar.mayor', 'buscar.si']
				},
				{
					titulo: 'Eliminar y poner un relevo', texto: 'Al quitar «mes» sobra la raíz, pero de ella cuelgan letras a los dos lados.',
					preparar: insertar('mes', 'casa', 'sol', 'pan', 'rosa', 'tren'), mostrar: con('eliminar', 'mes'), muestra: ['eliminar.marca', 'eliminar.hoja', 'eliminar.busca', 'eliminar.relevaDeja']
				},
				{
					titulo: 'Lo que se ahorra', texto: 'Tres salidas por nodo o una por cada letra del alfabeto.',
					preparar: insertar('mesa', 'casa', 'caso', 'pan', 'sol'), mostrar: [['contarVacias', {}]], muestra: ['vacias.aqui', 'vacias.trie']
				}
			],
			retos: [
				{
					titulo: 'Sin escalera', texto: 'Guarda «ala», «eco», «luz», «paz» y «uva» de forma que la primera letra de cualquiera se acierte en tres comparaciones o menos.', limite: 5,
					pista: 'La primera que llega se queda en la raíz. ¿Cuál deja dos a cada lado?', solucion: insertar('luz', 'eco', 'paz', 'ala', 'uva'),
					logrado: ({ modelo: m }) => m.palabras().join() === CINCO.join() && ladosDesde(m.raiz) <= 3
				},
				{
					titulo: 'Cambio de raíz', texto: 'Consigue que la raíz sea otra letra eliminando solo dos palabras.', preparar: insertar('mar', 'mes', 'col', 'pan', 'pie', 'rey'), limite: 2,
					pista: 'La raíz solo sobra cuando ninguna palabra empieza por ella. ¿Cuántas empiezan por la «m»?', solucion: [...con('eliminar', 'mar'), ...con('eliminar', 'mes')],
					logrado: ({ modelo: m }) => m.cuantas === 4 && m.raiz.v !== 'm'
				}
			],
			casosLimite: [
				[...con('buscar', 'a'), ...con('autocompletar', 'a'), ...con('eliminar', 'a'), ['listar', {}], ['contarVacias', {}]],
				[...insertar('a', 'a'), ...con('buscar', 'a'), ...con('autocompletar', 'a'), ...con('eliminar', 'a'), ...con('buscar', 'a'), ['listar', {}]],
				[...insertar('sol', 'solar', 'so'), ...con('eliminar', 'sol'), ...con('eliminar', 'solar'), ...con('eliminar', 'so')],
				[...insertar('m', 'c', 't', 'p', 'r'), ...con('eliminar', 'm'), ...con('eliminar', 'c'), ...con('eliminar', 'p'), ...con('eliminar', 't'), ...con('eliminar', 'r')],
				[...insertar('m', 'c', 't'), ...con('eliminar', 'm')],
				[...insertar('ñandúes', 'niño', 'nube', 'órbita', 'oca', 'pez'), ['listar', {}], ...con('autocompletar', 'n')],
				// Las más largas y por orden alfabético, hasta que no caben más; repetir una sí se puede.
				[...insertar(...[...'abcdefghijklm'].slice(0, MAX_PALABRAS + 1).map(letra => letra + 'aaaaaaa'), 'aaaaaaaa'), ['listar', {}]]
			]
		}
	}
});

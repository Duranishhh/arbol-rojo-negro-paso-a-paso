import { definir, texto } from '../../../nucleo/definir.js';
import { leer } from '../../_comun/palabras.js';
import { ArbolDeSufijos } from './modelo.js';
import { dibujar } from './dibujo.js';
import textos from './textos.js';
import guia from './guia.js';

const MAX_LETRAS = 11;
const DE_PRUEBA = ['banana', 'papaya', 'patata', 'ananas', 'barbara', 'cancan', 'tartar', 'luna', 'abcabxabcd', 'aabbab', 'aaaaaa', 'ñoño', 'cocotero', 'mississippi', 'abracadabra', 'a'];

const letras = { largo: MAX_LETRAS, minusculas: true, patron: /^[a-záéíóúüñ]+$/i, ayuda: 'solo letras, sin espacios ni números.' };

const campoTexto = texto('texto', 'Texto', { ...letras, proponer: (m, azar) => azar.elegir(DE_PRUEBA) });

/** Casi siempre algo que está en el texto. A veces se le cambia la última letra. */
const campoTrozo = texto('trozo', 'Trozo', {
	...letras, proponer: (m, azar) => {
		const dentro = leer(m.texto.slice(0, -1));
		const de = dentro && azar.real() < 0.9 ? dentro : azar.elegir(DE_PRUEBA);
		const desde = azar.entero(de.length);
		const trozo = de.slice(desde, desde + azar.entre(1, 5));
		return azar.real() < 0.2 ? trozo.slice(0, -1) + azar.elegir(['a', 'n', 's']) : trozo;
	}
});

const construir = escrito => ['construir', { texto: escrito }];
const con = (operacion, trozo) => [operacion, { trozo }];
const oCulpables = mal => mal.length === 0 || mal;
const interiores = m => m.caminos().slice(1).map(c => c.at(-1)).filter(n => n.hijos.length > 0);

const hojasJustas = {
	texto: 'Desde la raíz hasta cada hoja se lee el sufijo que empieza en la posición apuntada en ella.',
	revisar: m => oCulpables(m.caminos().filter(c => c.at(-1).posicion !== null && m.leerCamino(c) !== leer(m.texto.slice(c.at(-1).posicion))).map(c => c.at(-1)))
};

const sinNodosDePaso = {
	texto: 'De un nodo que no es la raíz ni una hoja salen al menos dos ramas.',
	revisar: m => oCulpables(interiores(m).filter(n => n.hijos.length < 2))
};

const ramasDistintas = {
	texto: 'De un nodo nunca salen dos ramas que empiecen por la misma letra.',
	revisar: m => oCulpables(m.caminos().map(c => c.at(-1)).filter(n => new Set(n.hijos.map(h => m.texto[h.desde].v)).size < n.hijos.length))
};

export default definir({
	id: 'arbol-sufijos',
	textos,
	guia,
	estados: ['activo', 'visitado', 'nuevo', 'comparando', 'frontera', 'encontrado'],
	leyenda: { visitado: 'Letras que coinciden', comparando: 'Letra que no coincide', frontera: 'Aquí se separan', encontrado: 'Está en el texto' },
	variantes: {
		insercion: {
			titulo: 'Sufijo a sufijo',
			resumen: 'Se guardan los finales del texto de uno en uno.',
			modelo: ArbolDeSufijos,
			dibujar,
			ajustes: { posiciones: { titulo: 'Posiciones de cada rama', inicial: true } },
			contadores: { letras: 'Letras comparadas', creados: 'Nodos creados', partidas: 'Ramas partidas' },
			operaciones: {
				construir: { titulo: 'Construir', principal: true, campos: [campoTexto], ayuda: 'Guarda todos los finales de un texto, de hasta once letras', frecuencia: 4 },
				buscar: { titulo: 'Buscar', campos: [campoTrozo], ayuda: 'Dice si el trozo está en el texto', frecuencia: 6 },
				contarApariciones: { titulo: 'Contar', campos: [campoTrozo], ayuda: 'Cuántas veces está el trozo, y dónde', frecuencia: 6 },
				masRepetido: { titulo: 'Repetido más largo', ayuda: 'El trozo más largo que está al menos dos veces', frecuencia: 3 },
				desplegar: { titulo: 'Desplegar', ayuda: 'Compara con el trie de sufijos: un nodo por cada letra', frecuencia: 2 }
			},
			reglas: [hojasJustas, sinNodosDePaso, ramasDistintas],
			escenarios: [
				{
					titulo: 'Todos los finales de «banana»', texto: 'Cuando un sufijo se separa a mitad de una rama, hay que partirla.',
					mostrar: [construir('banana')], muestra: ['construir.inicio', 'construir.primero', 'construir.entero', 'construir.comparte', 'construir.parte', 'construir.cuelgaNuevo', 'construir.fin']
				},
				{
					titulo: 'Está, falta la rama o se separa', texto: '«nan» se acaba a mitad de una rama, y aun así está. «nab» y «bar» no están.',
					preparar: [construir('banana')], mostrar: [con('buscar', 'nan'), con('buscar', 'nab'), con('buscar', 'bar')], muestra: ['seguir.rama', 'seguir.corta', 'buscar.si', 'seguir.falta', 'seguir.separa']
				},
				{
					titulo: 'Contar apariciones', texto: 'Cada hoja que hay después del trozo es una vez que aparece.',
					preparar: [construir('banana')], mostrar: [con('contarApariciones', 'an')], muestra: ['seguir.corta', 'contar.hojas']
				},
				{
					titulo: 'El trozo repetido más largo', texto: 'Hay cuatro candidatos. Gana el que está a más letras de la raíz, aunque llegue a él una sola rama.',
					preparar: [construir('barbara')], mostrar: [['masRepetido', {}]], muestra: ['repetido.separan', 'repetido.fin']
				},
				{
					titulo: 'El trie de sufijos, desplegado', texto: 'El mismo texto con una letra por rama: compara cuántos nodos hacen falta.',
					preparar: [construir('banana')], mostrar: [['desplegar', {}]], muestra: ['desplegar.inicio', 'desplegar.abre', 'desplegar.cierra']
				},
				{
					titulo: 'Todas las letras iguales', texto: 'Cada sufijo es el principio del anterior: sin la marca «$» no tendrían hoja propia.',
					mostrar: [construir('aaaa')], muestra: ['construir.parte', 'construir.soloMarca']
				}
			],
			retos: [
				{
					titulo: 'Tres cortes', texto: 'Construye el árbol de un texto de solo cuatro letras en el que haya que partir una rama tres veces.', limite: 1,
					pista: 'Solo se parte una rama cuando un sufijo empieza igual que otro. Busca que eso pase todas las veces posibles.', solucion: [construir('aaaa')],
					logrado: ({ modelo: m, claves }) => m.texto.length === 5 && claves.filter(c => c === 'construir.parte').length === 3
				},
				{
					titulo: 'Ni un corte', texto: 'Construye el árbol de un texto de al menos cinco letras sin partir ninguna rama.', limite: 1,
					pista: 'Si ningún sufijo empieza igual que otro, todos salen de la raíz.', solucion: [construir('lunes')],
					logrado: ({ modelo: m }) => m.texto.length > 5 && interiores(m).length === 0
				}
			],
			casosLimite: [
				[con('buscar', 'a'), con('contarApariciones', 'a'), ['masRepetido', {}], ['desplegar', {}]],
				[construir('a'), con('buscar', 'a'), con('buscar', 'aa'), con('contarApariciones', 'a'), ['masRepetido', {}], ['desplegar', {}]],
				[construir('aaaaaaaaaaa'), con('contarApariciones', 'aaaaa'), con('buscar', 'aaaaaaaaaaa'), ['masRepetido', {}], ['desplegar', {}]],
				[construir('abcdefghijk'), con('contarApariciones', 'k'), ['masRepetido', {}], ['desplegar', {}]],
				// Aquí hay sufijos que se cuelgan de un nodo que ya existía, y repetidos que empatan, con y sin otros más cortos.
				[construir('aabbab'), construir('abab'), construir('aabb'), ['masRepetido', {}], construir('ababcbc'), ['masRepetido', {}], construir('ñoñería'), con('buscar', 'ñ')]
			]
		}
	}
});

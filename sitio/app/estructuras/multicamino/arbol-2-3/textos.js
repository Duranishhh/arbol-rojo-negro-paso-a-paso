const RAMA = { t: 'Estamos en el nodo {nodo}. ¿Por dónde sigue {valor}?' };
const PADRE = {
	t: 'Va a subir {mediana} al padre, {padre}. ¿Cómo quedará el padre?',
	opciones: ['Le cabe: hemos terminado', 'Se pasa: también habrá que partirlo']
};
const HUECO = {
	t: 'Hay que tapar el hueco. Se mira primero al hermano izquierdo y luego al derecho. ¿Qué toca?',
	opciones: ['Presta el hermano izquierdo', 'Presta el hermano derecho', 'Ninguno puede prestar: dos nodos se unen']
};

/** Bajar, buscar y recorrer: igual en el árbol 2-3 y en el 2-3-4. */
export const textosBajar = {
	'vacio': { t: 'El árbol está vacío: no hay ningún nodo.' },
	'vaciar': { t: 'Se quitan todas las claves y el árbol queda vacío.' },
	'lleno': { t: 'El dibujo admite {maximo} claves. Elimina alguna para seguir.' },

	'bajar.izq': { t: '{valor} es menor que {siguiente}: seguimos por la izquierda.', pregunta: RAMA },
	'bajar.medio': {
		t: '{valor} está entre {anterior} y {siguiente}: seguimos por el hijo que cuelga entre las dos.', pregunta: RAMA,
		porque: 'Cada clave separa dos ramas. Con una clave hay dos caminos; con dos claves, tres.'
	},
	'bajar.der': { t: '{valor} es mayor que {anterior}: seguimos por la derecha.', pregunta: RAMA },

	'buscar.si': {
		t: '{clave} está en este nodo. Nodos visitados: {visitas}.',
		porque: 'Un árbol de búsqueda corriente, con estas mismas claves llegadas en el mismo orden, habría visitado {corriente} {corriente|nodo|nodos}.'
	},
	'buscar.no': { t: '{valor} no está en la hoja {hoja}, y debajo no hay nada más: no está en el árbol. Nodos visitados: {visitas}.' },

	'recorrer.hoja': { t: 'La hoja {hoja} sale entera.' },
	'recorrer.separa': { t: 'Después va {clave}, que separa esa rama de la siguiente.' },
	'recorrer.fin': { t: 'Las claves han salido de menor a mayor, sin ordenar nada.' }
};

/** Insertar y eliminar de abajo arriba. Las cantidades van en palabras, para no confundirlas con claves. */
export const textosArreglar = ({ caben, sobran, tras, division }) => ({
	'insertar.primera': { t: 'El árbol estaba vacío: {clave} forma el primer nodo, que es raíz y hoja a la vez.' },
	'insertar.repetida': { t: '{clave} ya está en el árbol. Cada clave aparece una sola vez, así que no cambia nada.' },
	'insertar.cabe': {
		t: 'La hoja {hoja} tiene sitio: {clave} entra a su lado y hemos terminado.', caso: 'Cabe',
		pregunta: { t: '{clave} llega a la hoja {hoja}. En un nodo caben ' + caben + ' claves. ¿Qué toca?', opciones: ['Entra y hemos terminado', 'Entra, pero habrá que partir la hoja'] },
		porque: 'Lo nuevo entra siempre por una hoja. Más arriba, una clave más necesitaría un hijo más, y todavía no existe.'
	},
	'insertar.desborda': {
		t: `{clave} entra en la hoja {hoja}, pero ya son ${sobran} claves y caben ${caben}: hay que partirla.`, caso: 'No cabe',
		pregunta: { t: '{clave} llega a la hoja {hoja}. En un nodo caben ' + caben + ' claves. ¿Qué toca?', opciones: ['Entra y hemos terminado', 'Entra, pero habrá que partir la hoja'] },
		porque: 'Un árbol corriente colgaría un nodo nuevo debajo. Esa rama quedaría más larga que las demás, y eso es lo que aquí nunca se permite.'
	},
	'dividir.hoja': {
		...division, caso: 'División',
		pregunta: { t: 'Hay que partir el nodo {nodo}. ¿Qué clave sube?' }
	},
	'dividir.conHijos': { t: `De este nodo subirá {mediana}. Los hijos se repartirán: los de su izquierda, a un nodo; los de su derecha, a otro.`, caso: 'División' },
	'dividir.sube': {
		t: '{mediana} sube al padre, {padre}, que tenía sitio, y separa las dos mitades: {izquierda} y {derecha}.', caso: 'División', pregunta: PADRE,
		porque: 'El padre tiene ahora un hijo más, y justo una clave más para separarlo del vecino.'
	},
	'dividir.sigue': {
		t: `{mediana} sube al padre, {padre}, y separa las dos mitades. Ahora es el padre quien tiene ${sobran} claves: también se parte.`, caso: 'División', pregunta: PADRE
	},
	'dividir.raiz': {
		t: 'Encima no hay ningún padre: {mediana} forma una raíz nueva, con una mitad a cada lado. El árbol gana un nivel.', caso: 'Raíz nueva',
		pregunta: { t: 'El nodo que se parte es la raíz: no tiene padre. ¿Adónde va {mediana}?', opciones: ['A una raíz nueva, encima', 'A una hoja nueva, debajo', 'A la mitad más vacía'] },
		porque: 'Es la única forma de ganar altura. Como el nivel nuevo aparece arriba, todas las hojas bajan a la vez y siguen igualadas.'
	},
	'insertar.fin': { t: '{clave} ya está dentro y ningún nodo se pasa. Nodos partidos: {divisiones}.' },

	'eliminar.hoja': { t: '{clave} está en una hoja: se puede quitar sin dejar ningún hijo suelto.' },
	'eliminar.interna': {
		t: '{clave} separa dos ramas: no se puede quitar sin poner a otra en su sitio. Servirá la que va justo después en el orden.', caso: 'Clave con hijos',
		pregunta: { t: '{clave} separa dos ramas. ¿Quién puede ocupar su sitio?', opciones: ['La menor de la rama de su derecha', 'La mayor de la rama de su derecha', 'La primera clave de la raíz'] },
		porque: 'También valdría la que va justo antes. Son las dos únicas que pueden ponerse ahí sin desordenar nada, y las dos están siempre en hojas.'
	},
	'relevo.baja': { t: 'La siguiente en el orden está en la rama derecha, abajo a la izquierda: desde {nodo} bajamos por el primer hijo.', caso: 'Clave con hijos' },
	'relevo.hoja': { t: 'Llegamos a una hoja. Su primera clave, {relevo}, es la menor de la rama: la que va justo después de {clave}.', caso: 'Clave con hijos' },
	'relevo.sube': { t: '{relevo} ocupa el sitio de {clave}, que desaparece. Ahora es su hoja la que tiene una clave menos.', caso: 'Clave con hijos' },
	'quitar.basta': { t: 'La hoja todavía tiene {queda}: no está vacía, así que hemos terminado.' },
	'quitar.hueco': {
		t: 'La hoja se ha quedado sin claves. Ese hueco hay que taparlo.', caso: 'Hueco',
		porque: 'Si se quitara la hoja vacía sin más, al padre le sobraría una clave. Y si se dejara, el árbol se iría llenando de nodos vacíos.'
	},
	'eliminar.vacio': { t: 'Era la única clave: el árbol queda vacío.' },

	'prestar.izquierda': { t: `El hermano izquierdo, {hermano}, tiene ${tras}: puede prestar la última, {presta}.`, caso: 'Préstamo', pregunta: HUECO },
	'prestar.derecha': { t: `El hermano derecho, {hermano}, tiene ${tras}: puede prestar la primera, {presta}.`, caso: 'Préstamo', pregunta: HUECO },
	'prestar.gira': {
		t: '{separa}, la que separaba a los dos hermanos, baja al hueco. {presta} sube y la sustituye. Hemos terminado.', caso: 'Préstamo',
		porque: 'Si {presta} pasara directamente al hueco, quedaría al lado equivocado de {separa}. Dando la vuelta por el padre, el orden se mantiene.'
	},
	'prestar.giraConHijo': {
		t: '{separa} baja al hueco y {presta} sube a sustituirla. El hijo {hijo}, que quedaba entre las dos, cambia de padre. Hemos terminado.', caso: 'Préstamo',
		porque: 'El hermano da una clave, así que le sobra un hijo; el hueco recibe una clave, así que le falta otro. Las claves de {hijo} van entre {presta} y {separa}: ese es su sitio.'
	},
	'fusion.ver': {
		t: 'Ningún hermano del hueco puede dar una clave sin quedarse vacío. El hueco se unirá con {hermano}.', caso: 'Unión', pregunta: HUECO
	},
	'fusion.une': {
		t: 'Baja {separa}, la que los separaba, y los dos nodos pasan a ser uno: {unido}.', caso: 'Unión',
		porque: 'El padre tiene un hijo menos, así que le sobra una clave: justo la que separaba a esos dos.'
	},
	'fusion.uneConHijos': {
		t: 'Baja {separa}, la que los separaba, y los dos nodos pasan a ser uno: {unido}. Los hijos de ambos cuelgan ahora de él.', caso: 'Unión',
		porque: 'El hueco tenía un solo hijo y su hermano, uno más que claves. Al bajar una clave, la cuenta vuelve a cuadrar.'
	},
	'padre.basta': { t: 'El padre ha cedido {separa} y aún le queda {padre}: el arreglo termina aquí.', caso: 'Unión' },
	'padre.hueco': { t: 'El padre solo tenía {separa} y la ha cedido. Ahora el hueco es él: hay que taparlo un nivel más arriba.', caso: 'Hueco' },
	'padre.raiz': { t: 'El padre solo tenía {separa} y la ha cedido. Ahora el hueco es él, y es la raíz: no tiene hermanos que lo ayuden.', caso: 'Hueco' },
	'raiz.fuera': {
		t: 'La raíz vacía se quita y su único hijo, {raiz}, ocupa su sitio. El árbol pierde un nivel.', caso: 'Un nivel menos',
		pregunta: { t: 'La raíz se ha quedado sin claves y con un solo hijo. ¿Qué se hace?', opciones: ['Quitarla: su hijo será la raíz', 'Subirle una clave de su hijo', 'Bajarla para convertirla en hoja'] },
		porque: 'El árbol solo gana niveles por arriba y solo los pierde por arriba. Por eso las hojas siguen siempre igualadas.'
	}
});

export default {
	...textosBajar,
	...textosArreglar({
		caben: 'dos', sobran: 'tres', tras: 'dos claves',
		division: {
			t: 'De las tres claves subirá la del medio, {mediana}. Las otras dos se quedarán abajo, cada una en su nodo.',
			porque: 'Subiendo la del medio, una queda a cada lado: menores a la izquierda, mayores a la derecha.'
		}
	})
};

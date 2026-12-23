import { textosArbol } from '../../_comun/arbol.js';

const { vacio, vaciar, lleno } = textosArbol;

// ---- Bajar --------------------------------------------------------------------

const LLEGA = { t: '{valor} llega a {actual}. ¿Qué toca?', opciones: ['Seguir por la izquierda', 'Seguir por la derecha', 'Parar: son iguales'] };
const LLEGA_IGUAL = { ...LLEGA, t: 'Ahora se compara el valor buscado con {nodo}. ¿Qué toca?' };

const baja = (que, lado, otro, contrario) => ({
	t: `{valor} es ${que} que {actual}: seguimos por la ${lado}. La rama ${otro} queda descartada entera, sin mirarla.`,
	porque: `Todo lo que cuelga a la ${otro} de {actual} es ${contrario} que él. {valor} es ${que}: ahí no puede estar.`,
	pregunta: LLEGA
});
const bajaSola = (que, lado, otro) => ({
	t: `{valor} es ${que} que {actual}: seguimos por la ${lado}. A la ${otro} no hay nada; solo se descarta {actual}.`,
	porque: 'Una comparación ahorra mucho trabajo cuando descarta una rama grande. Si casi nunca hay nada que descartar, el árbol se parece a una lista.',
	pregunta: LLEGA
});

// ---- Eliminar -----------------------------------------------------------------

const CASO = {
	t: 'Hemos encontrado {nodo}. ¿Cómo se quita?',
	opciones: ['Basta con soltarlo', 'Su único hijo ocupa su sitio', 'Hay que buscar otro valor que ocupe su sitio']
};
const CASO_ABAJO = { t: 'Queda quitar el {nodo} de abajo. ¿Cómo se quita?', opciones: ['Basta con soltarlo', 'Su único hijo ocupa su sitio'] };

const DOS = 'Dos hijos';
const ABAJO_SIN_HIJOS = 'El {nodo} de abajo no tiene hijos: el enlace {enlace}';
const ABAJO_UN_HIJO = 'El {nodo} de abajo tiene un hijo, {hijo}: el enlace {enlace}';
const PORQUE_SALTO = 'El hijo y todo lo que le cuelga ya estaban en ese mismo lado de {padre}. Al subir un nivel, el orden no cambia.';

const elegirRelevo = (quien, nombre) => ({
	caso: DOS,
	porque: `Es el valor más cercano a {nodo} por ese lado, su ${nombre}: con él arriba, todo lo que queda a cada lado sigue en orden.`,
	pregunta: { t: `El sitio de {nodo} lo ocupará ${quien} que él. ¿Cuál es?` }
});

/** Los pasos para encontrar al que ocupará el sitio, según de qué lado salga. */
const relevo = ({ quien, nombre, lado, vuelta, contrario }) => ({
	busca: { ...elegirRelevo(quien, nombre), t: `En el sitio de {nodo} servirá ${quien} que él. Están todos a su ${lado}: empezamos por {hijo}.` },
	directo: { ...elegirRelevo(quien, nombre), t: `En el sitio de {nodo} servirá ${quien} que él. Están todos a su ${lado}, y {hijo} no tiene nada a la ${vuelta}: es el que buscamos.` },
	baja: { t: `{hijo} es ${contrario} que el anterior, y a su ${vuelta} todavía queda alguno. Seguimos por ese lado.`, caso: DOS },
	llega: { t: `{hijo} es ${contrario} que el anterior y no tiene nada a la ${vuelta}: es ${quien}.`, caso: DOS },
	copia: {
		t: '{valor} se copia en el sitio de {viejo}. Ahora está dos veces: sobra el de abajo.', caso: DOS,
		porque: `Quitar el de abajo es fácil: nunca tiene dos hijos. Si tuviera algo a la ${vuelta}, sería ${contrario} que él, y entonces ${quien} no sería él.`
	}
});
const PRE = relevo({ quien: 'el mayor de los menores', nombre: 'predecesor', lado: 'izquierda', vuelta: 'derecha', contrario: 'mayor' });
const SUC = relevo({ quien: 'el menor de los mayores', nombre: 'sucesor', lado: 'derecha', vuelta: 'izquierda', contrario: 'menor' });

/** Las mismas frases con otro prefijo: { busca } → { 'pre.busca' }. */
const conPrefijo = (prefijo, textos) => Object.fromEntries(Object.entries(textos).map(([clave, texto]) => [`${prefijo}.${clave}`, texto]));

// ---- Extremos y siguiente -------------------------------------------------------

const extremo = (que, contrario, lado, otro) => ({
	sigue: {
		t: `Buscamos el ${que}. {nodo} tiene a la ${lado} otro ${que} que él: pasamos a {hijo}.`,
		pregunta: { t: `Buscamos el ${que} y estamos en {nodo}. ¿Qué toca?`, opciones: [`Seguir por la ${lado}`, `Parar: {nodo} es el ${que}`, `Seguir por la ${otro}`] }
	},
	es: {
		t: `{nodo} no tiene nada a la ${lado}: es el ${que} del árbol.`,
		porque: `Da igual lo que tenga a la ${otro}: todo eso es ${contrario} que él. No ha hecho falta comparar ningún valor, solo seguir los enlaces.`,
		pregunta: { t: `Buscamos el ${que} y estamos en {nodo}. ¿Qué toca?`, opciones: [`Seguir por la ${lado}`, `Parar: {nodo} es el ${que}`, `Seguir por la ${otro}`] }
	}
});

const SIGUIENTE = {
	t: 'Buscamos el primer valor mayor que {valor}. Llegamos a {nodo}. ¿Qué toca?',
	opciones: ['Apuntarlo y seguir por la izquierda', 'Descartarlo y seguir por la derecha']
};

export default {
	vacio, vaciar, lleno,

	'bajar.izq': baja('menor', 'izquierda', 'derecha', 'mayor'),
	'bajar.der': baja('mayor', 'derecha', 'izquierda', 'menor'),
	'bajar.izq.sola': bajaSola('menor', 'izquierda', 'derecha'),
	'bajar.der.sola': bajaSola('mayor', 'derecha', 'izquierda'),

	'buscar.si': { t: 'Son iguales: {nodo} es el que buscábamos. Comparaciones: {veces}. Valores en el árbol: {total}.', pregunta: LLEGA_IGUAL },
	'buscar.no': {
		t: 'A la {lado} de {padre} no hay nada. Si {valor} estuviera en el árbol, estaría justo ahí: no está.',
		porque: 'Cada comparación ha descartado todo lo demás. Por eso basta con un solo camino para saber que un valor no está.'
	},

	'insertar.raiz': { t: 'El árbol estaba vacío: {valor} es el primer nodo, la raíz.' },
	'insertar.hueco': {
		t: 'A la {lado} de {padre} no hay nada. Ese hueco es el sitio de {valor}.',
		porque: 'Es el mismo camino que se haría para buscarlo. El hueco donde termina es el único sitio en el que después se le podrá encontrar.'
	},
	'insertar.hoja': {
		t: 'El enlace {enlace} de {padre}, que era nulo, señala ahora a {valor}. No cambia nada más.',
		porque: 'Un valor nuevo siempre entra abajo del todo, sin hijos. Se dice que entra como hoja.'
	},
	'insertar.repetido': {
		t: '{valor} ya está en el árbol, y aquí cada valor aparece una sola vez. No se inserta nada.',
		pregunta: { ...LLEGA, t: 'Ahora se compara el valor nuevo con {valor}. ¿Qué toca?' }
	},

	// ---- Los tres casos ---------------------------------------------------------
	'hoja.ver': { t: '{nodo} no tiene hijos: basta con que su padre, {padre}, deje de señalarlo.', caso: 'Sin hijos', pregunta: CASO },
	'hoja.suelta': { t: 'El enlace {enlace} de {padre} pasa a ser nulo y {nodo} desaparece. No cambia nada más.', caso: 'Sin hijos' },
	'hoja.verUnica': { t: '{nodo} es el único nodo del árbol: no hay más que quitarlo.', caso: 'Sin hijos', pregunta: CASO },
	'hoja.ultima': { t: '{nodo} desaparece y la raíz pasa a ser nula: el árbol queda vacío.', caso: 'Sin hijos' },

	'unHijo.ver': { t: '{nodo} tiene un solo hijo, {hijo}, que puede ocupar su sitio.', caso: 'Un hijo', pregunta: CASO },
	'unHijo.salta': { t: 'El enlace {enlace} de {padre} se salta a {nodo} y señala a {hijo}. A {nodo} ya no lo señala nadie.', caso: 'Un hijo', porque: PORQUE_SALTO },
	'unHijo.saltaRaiz': { t: '{nodo} era la raíz, así que la raíz pasa a ser {hijo}. A {nodo} ya no lo señala nadie.', caso: 'Un hijo' },
	'unHijo.sube': { t: '{nodo} desaparece y {hijo} ocupa su sitio, con todo lo que le cuelgue.', caso: 'Un hijo' },

	'dosHijos.ver': {
		t: '{nodo} tiene dos hijos y no se puede quitar sin más: quedarían dos ramas sueltas. Se queda el nodo y se le cambia el valor.', caso: DOS, pregunta: CASO,
		porque: 'Quien señala a {nodo} lo hace con un solo enlace, y en uno solo no caben dos hijos.'
	},
	...conPrefijo('pre', PRE),
	...conPrefijo('suc', SUC),
	// «pegado»: el nodo que sobra cuelga del que acaba de recibir su valor.
	'abajo.suelta': { t: `${ABAJO_SIN_HIJOS} de {padre} pasa a ser nulo y listo.`, caso: DOS, pregunta: CASO_ABAJO },
	'abajo.suelta.pegado': { t: `${ABAJO_SIN_HIJOS} del {nodo} de arriba pasa a ser nulo y listo.`, caso: DOS, pregunta: CASO_ABAJO },
	'abajo.salta': { t: `${ABAJO_UN_HIJO} de {padre} se lo salta y señala a {hijo}.`, caso: DOS, pregunta: CASO_ABAJO, porque: PORQUE_SALTO },
	'abajo.salta.pegado': { t: `${ABAJO_UN_HIJO} del {nodo} de arriba se lo salta y señala a {hijo}.`, caso: DOS, pregunta: CASO_ABAJO },
	'abajo.sube': { t: 'El {nodo} de abajo desaparece y {hijo} ocupa su sitio, con todo lo que le cuelgue.', caso: DOS },

	// ---- Mínimo, máximo y siguiente -----------------------------------------------
	...conPrefijo('minimo', extremo('menor', 'mayor', 'izquierda', 'derecha')),
	...conPrefijo('maximo', extremo('mayor', 'menor', 'derecha', 'izquierda')),
	'siguiente.candidato': {
		t: '{nodo} es mayor que {valor}: de momento es el mejor candidato. Si hay otro más cercano, estará a su izquierda.', pregunta: SIGUIENTE,
		porque: 'Todo lo que cuelga a la derecha de {nodo} es aún mayor, y por tanto queda más lejos de {valor}.'
	},
	'siguiente.pasa': {
		t: '{nodo} no es mayor que {valor}: no sirve, ni él ni nada de su izquierda. Seguimos por la derecha.', pregunta: SIGUIENTE
	},
	'siguiente.igual': { t: 'Hemos llegado al propio {valor}. Buscamos uno mayor, así que seguimos por la derecha.', pregunta: SIGUIENTE },
	'siguiente.si': { t: 'Aquí se acaba el camino. El último candidato, {nodo}, es el siguiente de {valor}.' },
	'siguiente.no': { t: 'Aquí se acaba el camino sin ningún candidato: en el árbol no hay nada mayor que {valor}.' },

	// ---- Recorrer -----------------------------------------------------------------
	'recorrer.sinIzquierda': { t: 'A la izquierda de {nodo} no hay nadie a quien esperar: sale {nodo}.' },
	'recorrer.trasIzquierda': { t: 'Todo lo que cuelga a la izquierda de {nodo} ya ha salido. Ahora sale él.', porque: 'Lo que falta es mayor: primero lo que cuelga a su derecha y después los nodos de más arriba que aún esperan.' },
	'recorrer.fin': { t: 'Los valores han salido de menor a mayor, sin ordenar nada: el orden ya estaba en la forma del árbol.' },

	// ---- Altura -------------------------------------------------------------------
	'altura.uno': { t: 'Con un solo nodo, {nodo}, el árbol tiene un nivel. No puede ser más bajo.' },
	'altura.camino': {
		t: 'Ningún camino hacia abajo es más largo que el de {raiz} a {nodo}. Pasa por {niveles} nodos: esa es la altura del árbol.',
		porque: 'La altura es lo que manda: ninguna búsqueda hace más comparaciones que niveles tiene el árbol.'
	},
	'altura.optima': {
		t: 'Con {total} valores hacen falta {niveles} niveles como mínimo: este árbol ya es lo más bajo posible.',
		porque: 'En cada nivel cabe el doble de nodos que en el anterior: 1, 2, 4, 8… Hasta que no se llena un nivel no hace falta otro.'
	},
	'altura.ideal': {
		t: 'Los mismos {total} valores caben en {minimo} niveles. A la derecha, el árbol más bajo que se puede hacer con ellos.',
		porque: 'En cada nivel cabe el doble de nodos que en el anterior: 1, 2, 4, 8… Hasta que no se llena un nivel no hace falta otro.',
		pregunta: { t: 'Este árbol tiene {niveles} niveles. ¿Con cuántos bastaría para los mismos {total} valores?' }
	},
	'altura.precio': {
		t: 'Encontrar {nodo} cuesta {niveles} comparaciones en este árbol y {alli} en el otro, con los mismos valores. La forma depende del orden en que entran.',
		porque: 'Para conseguir el de la derecha habría que insertar primero el valor de en medio, {medio}, y hacer lo mismo con cada mitad.'
	}
};

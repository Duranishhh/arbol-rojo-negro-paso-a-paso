const PORQUE_NO_SE_TOCA = 'La regla de un árbol persistente es que un nodo no cambia nunca después de crearse. Así cualquier versión antigua se sigue leyendo igual, y compartir nodos no tiene peligro.';

const LLEGA = { t: '{valor} llega a {actual}. ¿Qué toca?', opciones: ['Seguir por la izquierda', 'Seguir por la derecha', 'Parar: son iguales'] };
const LLEGA_IGUAL = { ...LLEGA, t: '{valor} llega a {nodo}. ¿Qué toca?' };

const COLGAR = {
	porque: PORQUE_NO_SE_TOCA,
	pregunta: {
		t: '{hijo} ya tiene nodo. ¿Qué es lo mínimo que hay que hacer para colgarlo de {original} sin estropear {version}?',
		opciones: ['Cambiar un enlace de {original}', 'Copiar {original}', 'Copiar el árbol entero']
	}
};
const HASTA_ARRIBA = 'Quien señala a algo nuevo tiene que ser nuevo también: por eso se copian todos los de arriba, hasta la raíz.';

const SIN_HIJOS = 'Sin hijos';
const UN_HIJO = 'Un hijo';
const DOS_HIJOS = 'Dos hijos';

const nace = {
	porque: 'Una versión no es más que un nombre que señala a su raíz. Crear otra no toca las que ya había.'
};
const CUANTOS_SOBRAN = { t: 'Vamos a olvidar {version}. ¿Cuántos nodos dejarán de hacer falta?' };

export default {
	'empezar': {
		t: 'Empezamos con una sola versión, {version}. Es un árbol de búsqueda normal: en cada nodo, los menores a la izquierda y los mayores a la derecha.'
	},
	'empezar.recorta': { t: 'Empezamos con una sola versión, {version}. No caben todos los valores: el dibujo admite {niveles} niveles y {valores} valores.' },
	'vacia': { t: '{version} está vacía: no hay ningún valor que buscar ni que eliminar.' },
	'noExiste': { t: 'No hay ninguna versión que se llame {version}. Puede que ya se haya olvidado.' },
	'lleno.versiones': { t: 'En el dibujo caben {maximo} versiones a la vez. Olvida alguna para poder crear otra.' },
	'lleno.arbol': { t: 'En el dibujo caben árboles de {valores} valores y {niveles} niveles como mucho, y este se saldría.' },

	// ---- Nace una versión -----------------------------------------------------------
	'nace.comparte': { ...nace, t: 'La raíz de {version} es el {raiz} nuevo. Nodos creados: {nuevos}. Nodos que comparte: {compartidos}. {antes} se lee igual que antes.' },
	'nace.sola': { ...nace, t: 'La raíz de {version} es el {raiz} nuevo. Nodos creados: {nuevos}. No comparte ninguno con {antes}, que se lee igual que antes.' },
	'nace.sinCrear': { ...nace, t: 'La raíz de {version} es {raiz}, que ya existía. No se crea ningún nodo: esa rama de {antes} ya era el árbol que buscábamos.' },
	'nace.vacia': { ...nace, t: '{version} queda vacía y no señala a ningún nodo. {antes} se lee igual que antes.' },

	// ---- Bajar y buscar ---------------------------------------------------------------
	'bajar.izq': { t: '{valor} es menor que {actual}: seguimos por la izquierda.', pregunta: LLEGA },
	'bajar.der': { t: '{valor} es mayor que {actual}: seguimos por la derecha.', pregunta: LLEGA },
	'buscar.si': {
		t: '{nodo} está en {version}. Comparaciones: {veces}.', pregunta: LLEGA_IGUAL,
		porque: 'Buscar en una versión es buscar en un árbol normal: se parte de su raíz y se siguen los enlaces. Que haya otras versiones no lo hace más lento.'
	},
	'buscar.no': { t: 'A la {lado} de {padre} no hay nada: {valor} no está en {version}.' },
	'buscar.enNinguna': { t: 'A la {lado} de {padre} no hay nada: {valor} no está en {version}, ni en ninguna otra versión.' },
	'buscar.soloEnOtras': {
		t: 'A la {lado} de {padre} no hay nada: {valor} no está en {version}. Sí está en {otras}.',
		porque: 'Cada versión solo llega a los nodos que cuelgan de su raíz. Desde esta no hay ningún camino hasta ese valor.'
	},

	// ---- Insertar ------------------------------------------------------------------------
	'insertar.raiz': { t: '{version} está vacía: {valor} será el único nodo, la raíz.' },
	'insertar.repetido': { t: '{nodo} ya está en {version}. La versión nueva sería igual, así que no se crea nada.', pregunta: LLEGA_IGUAL },
	'insertar.hoja': {
		t: 'A la {lado} de {padre} no hay nada: ahí va {valor}. Se crea su nodo, al que todavía no señala nadie.',
		porque: 'Hacen falta el nodo de {valor} y una copia de cada nodo por el que se ha pasado al bajar. Todo lo demás se comparte.',
		pregunta: { t: '{valor} irá a la {lado} de {padre}. {version} tiene {total} {total|nodo|nodos}. ¿Cuántos habrá que crear para la versión nueva?' }
	},

	// ---- Copiar el camino -------------------------------------------------------------------
	'colgar.comparte': { ...COLGAR, t: '{original} no se toca. Se hace una copia que señala a {hijo} por la {lado} y al mismo {otro} de siempre por la {otroLado}.' },
	'colgar.sola': { ...COLGAR, t: '{original} no se toca. Se hace una copia que señala a {hijo} por la {lado}. Por la {otroLado} no tiene nada, como el original.' },
	'subir.comparte': {
		t: 'También se copia {original}. A la {lado}, la copia señala al {hijo} nuevo; a la {otroLado}, al mismo {otro} de siempre.',
		porque: `De {otro} para abajo no ha cambiado nada, así que sirve tal como está. ${HASTA_ARRIBA}`,
		pregunta: {
			t: 'Hay que copiar {original}. A la {lado}, la copia señalará al {hijo} nuevo. ¿Y a la {otroLado}, donde {original} tiene a {otro}?',
			opciones: ['Al mismo {otro} de siempre', 'A una copia de {otro}', 'A nadie']
		}
	},
	'subir.sola': { t: 'También se copia {original}, para que la copia señale al {hijo} nuevo. A la {otroLado} no tiene nada.', porque: HASTA_ARRIBA },
	'subir.resto': { t: 'Con los de más arriba pasa lo mismo, uno detrás de otro: se copian {originales}.', porque: HASTA_ARRIBA },

	// ---- Eliminar ------------------------------------------------------------------------------
	'eliminar.no': { t: 'A la {lado} de {padre} no hay nada: {valor} no está en {version} y no hay nada que eliminar.' },
	'hoja.ver': {
		t: '{nodo} no tiene hijos. No se borra, porque es de {version}: en la versión nueva, su sitio quedará vacío.', caso: SIN_HIJOS, porque: PORQUE_NO_SE_TOCA
	},
	'unHijo.ver': {
		t: '{nodo} tiene un solo hijo, {hijo}. No se borra, porque es de {version}: en la versión nueva, {hijo} ocupará su sitio.', caso: UN_HIJO, porque: PORQUE_NO_SE_TOCA
	},
	'dosHijos.ver': {
		t: '{nodo} tiene dos hijos. En la versión nueva irá en su sitio el mayor de los menores, {relevo}: un paso a la izquierda y, desde ahí, todo a la derecha.', caso: DOS_HIJOS,
		porque: 'Es el valor que va justo antes de {nodo}. Con él en su sitio, todo lo que queda a cada lado sigue en orden.'
	},
	'quitar.comparte': { t: 'Se copia {original}. La copia no tiene nada a la {lado}, donde estaba {viejo}; a la {otroLado} señala al mismo {otro} de siempre.', porque: PORQUE_NO_SE_TOCA },
	'quitar.sola': { t: 'Se copia {original}. La copia no tiene nada a la {lado}, donde estaba {viejo}, ni tampoco a la {otroLado}.', porque: PORQUE_NO_SE_TOCA },
	'saltar.comparte': {
		t: 'Se copia {original}. A la {lado}, la copia se salta a {viejo} y señala a {hijo}; a la {otroLado}, al mismo {otro} de siempre.',
		porque: '{hijo} no se copia: ni él ni lo que le cuelga han cambiado. Solo está un nivel más arriba en esta versión, y eso él no lo sabe.'
	},
	'saltar.sola': {
		t: 'Se copia {original}. A la {lado}, la copia se salta a {viejo} y señala a {hijo}. A la {otroLado} no tiene nada.',
		porque: '{hijo} no se copia: ni él ni lo que le cuelga han cambiado. Solo está un nivel más arriba en esta versión, y eso él no lo sabe.'
	},
	'relevo.copia': { t: 'Se crea un nodo con {relevo} para el sitio de {nodo}. A la izquierda señala al {izq} nuevo; a la derecha, al mismo {der} de siempre.', caso: DOS_HIJOS },
	'relevo.comparte': { t: 'Se crea un nodo con {relevo} para el sitio de {nodo}. Lo que tiene debajo no se copia: señala a {izq} y a {der}, los mismos de siempre.', caso: DOS_HIJOS },
	'relevo.sola': { t: 'Se crea un nodo con {relevo} para el sitio de {nodo}. A la izquierda no le queda nada; a la derecha señala al mismo {der} de siempre.', caso: DOS_HIJOS },

	// ---- Ir de una versión a otra -----------------------------------------------------------------
	'elegir': {
		t: 'Partimos de {version}. Desde su raíz, {raiz}, se lee {valores}: lo mismo que el día en que se creó.',
		porque: 'Elegir una versión no cambia ningún nodo. Solo decide desde qué raíz se busca y de qué árbol sale la siguiente versión.'
	},
	'elegir.vacia': { t: 'Partimos de {version}, que está vacía.' },
	'olvidar.suelta': {
		t: 'Se borra el nombre {version}. Ninguna otra versión llega a {basura}: {sobran|es un nodo que sobra|son nodos que sobran}. A eso se le llama basura.',
		porque: 'Mirando un nodo suelto no se sabe si sobra. Los lenguajes que usan estos árboles llevan un recolector de basura que lo averigua, o cuentan cuántos señalan a cada nodo.',
		pregunta: CUANTOS_SOBRAN
	},
	'olvidar.nada': { t: 'Se borra el nombre {version}. Todos sus nodos los usa también alguna otra versión, así que no sobra ninguno.', pregunta: CUANTOS_SOBRAN },
	'olvidar.vacia': { t: 'Se borra el nombre {version}. Estaba vacía, así que no hay ningún nodo que liberar.' },
	'olvidar.libera': { t: 'Se libera la memoria de {basura}. Los demás se quedan: todavía los usa alguna versión.' },
	'olvidar.liberaTodo': { t: 'Se libera la memoria de {basura}. Ya no queda ningún nodo: {quedan|la versión que queda está vacía|las versiones que quedan están vacías}.' },
	'olvidar.elige': { t: 'Vamos a olvidar {version}, que es de la que partíamos. A partir de ahora partimos de {otra}, la más reciente de las demás.' },
	'olvidar.unica': { t: '{version} es la única versión que queda. Para empezar de cero, usa «Empezar con…».' }
};

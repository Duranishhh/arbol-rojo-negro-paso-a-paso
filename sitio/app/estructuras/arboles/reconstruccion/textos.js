const RAIZ = { t: 'Toca este trozo: {trozo}. ¿Cuál es su raíz?' };
const IZQUIERDA = { t: 'Buscamos {raiz} en este trozo del inorden. ¿Qué letras cuelgan a su izquierda?' };

export default {
	// ---- Entradas que no sirven -----------------------------------------------------
	'sinLetras': { t: 'No hay ninguna letra en los recorridos: el árbol está vacío.' },
	'mal.muchas': { t: 'Con más de {maximo} letras el dibujo no se leería bien. Escribe {maximo} como mucho.' },
	'mal.cuantas': {
		t: 'Letras del {recorrido}: {a}. Letras del inorden: {b}. Los dos pasan por todos los nodos, así que deberían tener las mismas.', caso: 'No encajan'
	},
	'mal.repetida': {
		t: '{letra} aparece más de una vez en el {donde}. Así no se sabe por dónde partir.', caso: 'Letra repetida',
		porque: 'Para partir el inorden hay que encontrar la raíz en un solo sitio. Con letras iguales habría varios cortes posibles.'
	},
	'mal.falta': { t: '{letra} está en el {recorrido}, pero no en el inorden. No pueden ser del mismo árbol.', caso: 'No encajan' },
	'pre.noEncaja': {
		t: 'Justo detrás de {raiz} tendría que ir lo que cuelga a su izquierda: {debidas}. Pero ahí aparece {intrusa}, que cuelga a su derecha. Ningún árbol da estos dos recorridos.', caso: 'No encajan',
		porque: 'El inorden ya ha decidido qué letras van a la izquierda de {raiz}. El preorden puede darlas en otro orden, pero no cambiarlas por otras.'
	},
	'post.noEncaja': {
		t: 'Este trozo del postorden tendría que empezar por lo que cuelga a la izquierda de {raiz}: {debidas}. Pero ahí aparece {intrusa}, que cuelga a su derecha. Ningún árbol da estos dos recorridos.', caso: 'No encajan',
		porque: 'El inorden ya ha decidido qué letras van a la izquierda de {raiz}. El postorden puede darlas en otro orden, pero no cambiarlas por otras.'
	},

	// ---- El árbol crece ---------------------------------------------------------------
	'inicio': {
		t: 'Al principio todo es un solo trozo: {letras}. Hay que averiguar cuál es la raíz y qué va a cada lado.',
		porque: 'El {recorrido} dirá quién es la raíz. El inorden dirá qué hay a su izquierda y qué hay a su derecha. Ninguno basta por sí solo.'
	},
	'pre.primera': {
		t: 'El preorden empieza siempre por la raíz. Por eso su primera letra, {raiz}, es la raíz del árbol.', pregunta: RAIZ
	},
	'pre.raiz': {
		t: 'Seguimos con {trozo}, lo que cuelga a la {lado} de {padre}. En el preorden, la primera de esas letras es {raiz}: es la raíz del trozo.', pregunta: RAIZ,
		porque: 'Cada trozo es un árbol más pequeño, y su parte del preorden también empieza por su raíz.'
	},
	'post.primera': {
		t: 'El postorden deja la raíz para el final. Por eso su última letra, {raiz}, es la raíz del árbol.', pregunta: RAIZ
	},
	'post.raiz': {
		t: 'Seguimos con {trozo}, lo que cuelga a la {lado} de {padre}. En el postorden, la última de esas letras es {raiz}: es la raíz del trozo.', pregunta: RAIZ,
		porque: 'Cada trozo es un árbol más pequeño, y su parte del postorden también acaba en su raíz.'
	},
	'partir.dos': {
		t: 'En este trozo del inorden, lo que hay antes de {raiz} cuelga a su izquierda: {izq}. Lo que hay después cuelga a su derecha: {der}.', caso: 'Dos lados', pregunta: IZQUIERDA,
		porque: 'El inorden escribe toda la izquierda, después la raíz y después toda la derecha. Por eso la raíz separa las dos partes.'
	},
	'partir.soloIzq': {
		t: 'En este trozo del inorden, después de {raiz} no hay nada: no tiene hijo derecho. Lo demás, {izq}, cuelga a su izquierda.', caso: 'Un lado vacío', pregunta: IZQUIERDA
	},
	'partir.soloDer': {
		t: 'En este trozo del inorden, antes de {raiz} no hay nada: no tiene hijo izquierdo. Lo demás, {der}, cuelga a su derecha.', caso: 'Un lado vacío', pregunta: IZQUIERDA
	},
	'pre.repartir': {
		t: 'En el preorden, justo detrás de {raiz} va la parte izquierda, {izq}, y después la derecha, {der}.', caso: 'Dos lados',
		porque: 'El preorden no marca dónde acaba la izquierda. Lo sabemos porque el inorden ya ha dicho cuántas letras son: {cuantas}.'
	},
	'post.repartir': {
		t: 'En este trozo del postorden va primero la parte izquierda, {izq}, y después la derecha, {der}. La raíz, {raiz}, cierra.', caso: 'Dos lados',
		porque: 'El inorden ya ha dicho cuántas van a la izquierda: {cuantas}. Leyendo de atrás hacia delante, tras la raíz viene la derecha; por eso seguimos por ella.'
	},
	'hoja': { t: 'A la {lado} de {padre} solo queda una letra, {letra}. No hay nada que partir: es una hoja.', caso: 'Una sola letra' },
	'unica': { t: 'Hay una sola letra, {letra}: es la raíz, y el árbol termina ahí.', caso: 'Una sola letra' },
	'fin': {
		t: 'No queda ningún trozo por colocar. Este es el único árbol que da esos dos recorridos.',
		porque: 'En cada trozo la raíz venía obligada, y lo que iba a cada lado también. En ningún momento hubo que elegir.'
	},

	// ---- Por qué hacen falta dos --------------------------------------------------------
	'duda.inicio': { t: 'Nos dan solo un {recorrido} de dos letras: {letras}. La raíz es A. ¿A qué lado va B?' },
	'duda.izq': { t: 'Con B a la izquierda, el {recorrido} es {letras}. Encaja.' },
	'duda.der': { t: 'Con B a la derecha, el {recorrido} también es {letras}. Con un solo recorrido no se puede decidir.' },
	'duda.fin': {
		t: 'El inorden deshace la duda: en el primer árbol sale {una} y en el segundo, {otra}.',
		porque: 'Tener el preorden y el postorden a la vez tampoco ayuda: en los dos árboles son A B y B A. Cuando un nodo tiene un solo hijo, solo el inorden dice de qué lado está.'
	}
};

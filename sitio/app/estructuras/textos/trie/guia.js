export default {
	idea: 'Un árbol para guardar palabras en el que cada rama es una letra. Las que empiezan igual comparten camino hasta que dejan de parecerse.',
	analogia: 'Es como buscar en un diccionario yendo primero a la c, después a la a y después a la s. En cada paso solo queda lo que empieza por las letras que ya has leído.',
	partes: [
		['Raíz', 'El punto de partida de todas las palabras. Es el texto sin letras.'],
		['Rama', 'Lleva una sola letra. De un nodo nunca salen dos con la misma.'],
		['Nodo', 'El texto que se lee desde la raíz hasta él. No hace falta guardarlo: ya lo dice el camino.'],
		['Prefijo', 'El principio de una palabra. Todos los nodos son el prefijo de alguna.'],
		['Marca de fin', 'El contorno doble. Dice que ahí termina una palabra guardada.']
	],
	costes: [
		{ operacion: 'Buscar una palabra de n letras', mejor: '1', medio: 'n', peor: 'n', porque: 'Un paso por letra, haya diez palabras guardadas o un millón. Si falta la primera rama, se acaba enseguida.' },
		{ operacion: 'Insertar o eliminar una de n letras', medio: 'n', peor: 'n', porque: 'Al insertar se crea, como mucho, un nodo por letra. Al eliminar se borra, como mucho, uno por letra.' },
		{ operacion: 'Autocompletar, con n nodos tras el prefijo', medio: 'n', peor: 'n', porque: 'Llegar al prefijo cuesta un paso por letra. Después hay que recorrer todo lo que sale de él.' }
	],
	memoria: 'un nodo por cada prefijo distinto. Además, cada nodo necesita sitio para sus ramas: con un hueco reservado para cada letra del alfabeto se avanza muy rápido, pero casi todos quedan vacíos.',
	usos: [
		'Completar lo que se escribe en un buscador o en el teclado del móvil.',
		'Correctores: saber al instante si una palabra existe o si algo puede empezar así.',
		'Encaminar datos en internet, donde gana la dirección guardada que coincide en más cifras del principio.'
	],
	evitar: [
		'Si solo se pregunta por palabras enteras: una tabla hash suele gastar menos memoria.',
		'Si las palabras son largas y se parecen poco: casi todos los nodos tienen una sola rama. Para eso está el trie comprimido.'
	],
	errores: [
		'Olvidar la marca de fin y dar por guardado cualquier prefijo.',
		'Al eliminar, borrar nodos por los que todavía pasa otra palabra.',
		'Borrar los nodos de una palabra que es el principio de otra: basta con quitarle la marca.',
		'Creer que buscar tarda más cuantas más palabras hay. Solo cuenta lo larga que es la que se busca.'
	]
};

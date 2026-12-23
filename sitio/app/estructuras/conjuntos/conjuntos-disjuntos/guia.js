export default {
	idea: 'Reparte elementos en grupos y responde a una sola pregunta: ¿están estos dos en el mismo? Los grupos se pueden unir, pero nunca separar.',
	analogia: 'Como empresas que se van comprando: para saber si dos tiendas son de la misma, se pregunta a cada una quién es su dueño, y al dueño quién es el suyo, hasta llegar arriba del todo.',
	partes: [
		['Grupo', 'Un conjunto de elementos. Se llaman disjuntos porque ningún elemento está en dos a la vez.'],
		['Representante', 'Un elemento elegido para dar nombre a su grupo. Dos elementos están juntos si tienen el mismo representante.'],
		['Padre', 'El elemento que cada uno tiene encima. Las flechas suben: aquí son los hijos los que señalan al padre.'],
		['Raíz', 'El que se señala a sí mismo. Hay exactamente una por grupo, y es su representante.'],
		['Tamaño', 'Cuántos elementos tiene el grupo. En las dos últimas variantes lo apunta cada raíz.'],
		['Compresión', 'Al buscar, dejar todo el camino recorrido señalando directamente a la raíz. Hay versiones que, mientras suben, enganchan a cada uno con el padre de su padre: basta con una pasada y de media cuestan lo mismo.'],
		['Unión por rango', 'Otra forma de elegir quién se cuelga: en vez de contar elementos, cada raíz guarda la altura de su árbol, que solo crece cuando se unen dos iguales. Garantiza lo mismo. Si además se comprime, esa altura no se corrige y queda como un máximo.']
	],
	memoria: 'una casilla por elemento y nada más; por tamaño, dos.',
	usos: [
		'El algoritmo de Kruskal, para saber si una arista cerraría un ciclo.',
		'Contar las partes separadas de una red mientras se le van añadiendo conexiones.',
		'Reconocer manchas en una imagen: los puntos vecinos del mismo color se unen en un grupo.'
	],
	evitar: [
		'Si hay que separar grupos o quitar elementos de ellos: no se guarda quién venía de dónde.',
		'Si hace falta la lista de los que forman un grupo: solo se sabe subir hacia la raíz, no bajar.'
	],
	errores: [
		'Enlazar los dos elementos en vez de sus raíces: parte del grupo se queda atrás.',
		'Creer que buscar sirve para encontrar un valor. Sirve para saber en qué grupo está.',
		'En la búsqueda rápida, no apuntar el número viejo antes de empezar: cambia por el camino y se quedan casillas sin actualizar.',
		'Comparar los tamaños de los elementos en vez de los de sus raíces.',
		'Dibujar las flechas del padre al hijo. Se guarda justo lo contrario.'
	]
};

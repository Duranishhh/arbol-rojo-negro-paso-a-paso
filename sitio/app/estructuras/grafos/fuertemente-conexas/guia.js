export default {
	idea: 'Un grafo con flechas se parte en grupos: dentro de cada uno se puede ir de cualquiera a cualquiera y volver.',
	analogia: 'Como los barrios de una ciudad con calles de un solo sentido: en un mismo barrio siempre puedes volver a casa. Si cruzas a otro, quizá ya no haya calle de vuelta.',
	partes: [
		['Componente fuertemente conexa', 'Cada uno de los grupos. Un vértice que no tiene ida y vuelta con nadie es un grupo él solo.'],
		['Resumen (o condensación)', 'El grafo que queda al juntar cada grupo en un punto. Nunca tiene ciclos.'],
		['Pila en Kosaraju', 'Los vértices por orden de terminación: arriba, el último con el que se terminó.'],
		['Flechas al revés', 'El mismo grafo con todas las flechas dadas la vuelta. También se llama grafo transpuesto. Tiene los mismos grupos.'],
		['Número y alcance en Tarjan', 'El orden de llegada de un vértice y el número más bajo de la pila al que se ha visto que sabe volver. No siempre es el más bajo posible: basta con saber si es menor que el suyo. En los libros se llaman índice y «low».'],
		['Pila en Tarjan', 'Los visitados que todavía no tienen grupo. No es la lista de los que están a medias: se puede haber terminado con un vértice y que siga en la pila.'],
		['Algoritmo de Gabow', 'Un pariente del de Tarjan que cambia los alcances por una segunda pila.']
	],
	usos: [
		'Compiladores: las funciones que se llaman unas a otras en círculo forman un grupo y se tratan juntas.',
		'Encontrar dependencias circulares entre módulos o entre celdas de una hoja de cálculo.',
		'Estudiar redes grandes: qué páginas web se alcanzan unas a otras siguiendo enlaces.',
		'Resolver condiciones del tipo «o esto o aquello» (2-SAT): hay solución si nada acaba en el mismo grupo que su contrario.'
	],
	evitar: ['Si las aristas no son flechas: ir y volver es lo mismo, así que basta con buscar componentes conexas.'],
	errores: [
		'Hacer el segundo recorrido de Kosaraju sin dar la vuelta a las flechas: mezcla grupos distintos.',
		'Apilar los vértices al llegar a ellos, en vez de al terminar.',
		'En Tarjan, contar las flechas hacia un vértice que ya tiene grupo. «Visitado» y «en la pila» son cosas distintas.',
		'En Tarjan, sacar de la pila a un vértice en cuanto se termina con él.',
		'Creer que dos vértices van juntos porque hay un camino de uno a otro. Hacen falta los dos sentidos.',
		'Copiar la regla del alcance para buscar puentes o puntos de articulación: allí las cuentas no son exactamente las mismas.'
	]
};

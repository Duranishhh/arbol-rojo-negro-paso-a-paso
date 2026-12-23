export default {
	idea: 'Recorrer un árbol es pasar por todos sus nodos una vez. Lo que cambia es en qué momento se visita cada uno.',
	analogia: 'Piensa en visitar un edificio. Puedes saludar en cada piso al llegar, al volver de un lado o justo antes de irte. O ir planta por planta. La gente es la misma; el orden, no.',
	partes: [
		['Llegar y visitar', 'Son cosas distintas. A un nodo se llega para poder bajar a sus hijos; visitarlo es usar su valor.'],
		['Preorden', 'Primero el nodo, después toda su izquierda y después toda su derecha.'],
		['Inorden', 'Primero toda su izquierda, en medio el nodo y después toda su derecha. También se llama orden simétrico.'],
		['Postorden', 'Primero toda su izquierda, después toda su derecha y al final el nodo.'],
		['Por niveles', 'De arriba abajo y de izquierda a derecha. También se llama recorrido en anchura.'],
		['Pila de llamadas', 'Recuerda en qué nodos nos hemos quedado a medias y por qué lado íbamos en cada uno.'],
		['Cola', 'La usa el recorrido por niveles: guarda los nodos ya descubiertos y los atiende por orden de llegada.']
	],
	costes: [
		{ operacion: 'Recorrerlo entero', medio: 'n', peor: 'n', porque: 'A cada nodo se llega una vez y se vuelve de él otra. No hay manera de hacerlo con menos si hay que verlos todos.' },
		{ operacion: 'Memoria de la pila', mejor: 'log n', medio: 'log n', peor: 'n', porque: 'Guarda un nodo por nivel. En un árbol repartido son pocos; en uno que parece una lista, todos.' }
	],
	usos: [
		'Preorden: copiar un árbol o guardarlo en un fichero, con cada padre antes que sus hijos.',
		'Inorden: sacar en orden los valores de un árbol de búsqueda.',
		'Postorden: calcular el tamaño de una carpeta, que depende de lo que tiene dentro, o borrar un árbol sin dejar nodos sueltos.',
		'Por niveles: encontrar lo más cercano a la raíz.'
	],
	evitar: ['Si solo buscas un valor en un árbol de búsqueda: no hace falta recorrerlo, basta con bajar por un lado.'],
	errores: [
		'Creer que en inorden la raíz sale la primera porque se llega antes a ella. Se llega, pero se visita más tarde.',
		'Con una pila propia en preorden, apilar primero el hijo izquierdo: el recorrido sale cambiado de lado.',
		'Con una pila propia en postorden, olvidar cuál fue el último visitado: se baja por la derecha una y otra vez.',
		'Usar una pila para ir por niveles. Hace falta una cola.',
		'Olvidar que la recursión gasta memoria: en un árbol muy hondo la pila de llamadas puede desbordarse.'
	]
};

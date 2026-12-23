export default {
	idea: 'Todos los finales de un texto en un solo árbol, sin nodos de sobra. Sirve para saber enseguida si un trozo está en el texto, cuántas veces y dónde.',
	analogia: 'Es como el índice de un libro que apunta a páginas en lugar de repetir lo que dicen. Cada rama dice «lee el texto desde aquí hasta aquí», y así el árbol ocupa poco aunque el texto sea largo.',
	partes: [
		['Sufijo', 'Un final del texto: lo que queda al quitarle letras por delante. Se nombra por la posición donde empieza.'],
		['Rama', 'Lleva una o varias letras seguidas. De un nodo nunca salen dos que empiecen igual.'],
		['Números de la rama', 'Las posiciones del texto donde empieza y donde acaba lo que se lee en ella. Es lo único que se guarda: las letras ya están en el texto.'],
		['Nodo interior', 'Un punto donde se separan al menos dos sufijos. Lo que se lee hasta él está repetido en el texto.'],
		['Hoja', 'El final de un sufijo. Su número dice en qué posición del texto empieza.'],
		['Marca «$»', 'Un signo que no sale en el texto y se añade al final. Gracias a ella, cada sufijo acaba en su propia hoja.']
	],
	costes: [
		{ operacion: 'Construirlo sufijo a sufijo, con n letras', medio: 'n log n', peor: 'n²', porque: 'Cada sufijo recorre desde la raíz la parte que ya tiene camino. Suele ser corta, salvo que el texto se repita mucho.' },
		{ operacion: 'Construirlo con el método de Ukkonen, con n letras', medio: 'n', peor: 'n', porque: 'Lee el texto una sola vez y usa atajos entre nodos para no volver a empezar desde la raíz. Es bastante más difícil de programar.' },
		{ operacion: 'Buscar un trozo', mejor: '1', medio: 'largo', peor: 'largo', porque: 'Se compara cada letra del trozo una vez, por largo que sea el texto.' },
		{ operacion: 'Contar apariciones, con n hojas tras el trozo', medio: 'n', peor: 'n', porque: 'Después del trozo hay menos del doble de nodos que de hojas. Si cada nodo lleva anotadas las suyas, se lee al momento.' },
		{ operacion: 'Encontrar el repetido más largo, con n letras', medio: 'n', peor: 'n', porque: 'Se recorre el árbol una vez, apuntando cuántas letras hay hasta cada nodo interior.' }
	],
	memoria: 'como mucho el doble de nodos que de hojas, y dos posiciones por rama. Crece al ritmo del texto, aunque cada letra acaba costando bastante más memoria que en el propio texto.',
	usos: [
		'Buscar muchos trozos distintos en un texto que no cambia.',
		'Estudiar secuencias de ADN: repeticiones largas y partes comunes de dos secuencias.',
		'Descubrir fragmentos copiados entre documentos, guardando en un mismo árbol los sufijos de todos.'
	],
	evitar: [
		'Si solo se va a buscar una vez: es más rápido recorrer el texto que construir el árbol.',
		'Si la memoria va justa: un arreglo de sufijos responde a casi lo mismo con mucha menos.',
		'Si el texto cambia a menudo: hay que rehacerlo.'
	],
	errores: [
		'Guardar en cada rama una copia de sus letras. Entonces la memoria vuelve a dispararse: hay que guardar solo dos posiciones.',
		'Olvidar la marca del final. Sin ella, un sufijo puede quedarse a mitad de una rama, sin hoja propia.',
		'Creer que un trozo no está porque se acaba a mitad de una rama. Si se han leído todas sus letras, está.',
		'Buscar el repetido más largo contando ramas. Lo que cuenta son las letras que llevan.'
	]
};

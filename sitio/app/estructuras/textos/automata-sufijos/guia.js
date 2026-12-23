export default {
	idea: 'Un dibujo de estados y flechas en el que se puede leer cualquier trozo de un texto y nada más. Es el más pequeño que, además, distingue cuáles son finales del texto.',
	analogia: 'Es como el plano de una red de metro en la que cada tramo es una letra. Subiendo en el inicio, cualquier viaje deletrea un trozo del texto; y si un trozo no está, en algún trasbordo falta la vía.',
	partes: [
		['Trozo', 'Letras seguidas del texto. En «banana» lo son «nan» y «a», pero «bnn» no.'],
		['Final', 'Un trozo que llega hasta la última letra del texto. También se llama sufijo.'],
		['Estado', 'Reúne los trozos que terminan justo en los mismos sitios del texto. Se llama como el más largo de ellos.'],
		['Flecha', 'Lleva una letra. Dice a qué estado se pasa al leerla.'],
		['Enlace de sufijo', 'La línea discontinua. Va de un estado al que guarda sus finales más cortos.'],
		['«Hasta»', 'Junto a un estado que guarda varios trozos: el más corto de ellos. «abc» hasta «c» son «abc», «bc» y «c».'],
		['Contorno doble', 'Estados con finales del texto entero.'],
		['Estado de color', 'No nació al añadir una letra: se separó de otro estado. Los libros lo llaman clon.']
	],
	costes: [
		{ operacion: 'Añadir una letra a un texto de n', medio: '1 amortizado', peor: 'n', porque: 'Una letra puede dar muchos saltos, pero entonces las siguientes dan pocos. Entre todas, los saltos no pasan de unos pocos por letra.' },
		{ operacion: 'Saber si un trozo está', medio: 'largo', peor: 'largo', porque: 'Una flecha por letra del trozo. No importa lo largo que sea el texto.' },
		{ operacion: 'Contar las apariciones de un trozo, en un texto de n', medio: 'n', peor: 'n', porque: 'Aquí se visitan una a una. Si se dejan contadas de antemano en cada estado, basta con leer el trozo.' },
		{ operacion: 'Contar los trozos distintos', medio: 'n', peor: 'n', porque: 'Una resta por estado, aunque los trozos sean muchísimos más.' }
	],
	memoria: 'como mucho dos estados y tres flechas por letra, sea cual sea el texto.',
	usos: [
		'Preguntar muchas veces por trozos distintos de un mismo texto.',
		'Encontrar el trozo más largo que comparten dos textos: con uno se construye el autómata y con el otro se recorre.',
		'Contar repeticiones en secuencias de ADN.'
	],
	evitar: [
		'Si solo se busca una vez: construirlo cuesta más que mirar el texto de principio a fin.',
		'Si el texto cambia por el medio. Solo crece bien por el final.',
		'Si falta memoria: el arreglo de sufijos responde a lo mismo con mucho menos.'
	],
	errores: [
		'Olvidar separar el estado cuando la flecha lleva a un trozo más largo de la cuenta. Funciona con muchos textos y falla sin avisar en otros.',
		'Al separar, cambiar solo la primera flecha. Las de los finales más cortos también tienen que ir al estado separado.',
		'Creer que es un árbol: a un estado pueden llegar varias flechas. Eso es justo lo que lo hace pequeño.',
		'Confundirlo con el árbol de sufijos. Allí se bifurcan los caminos por lo que sigue; aquí se juntan los trozos por dónde terminan.'
	]
};

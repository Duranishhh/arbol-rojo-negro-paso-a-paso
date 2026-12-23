export default {
	idea: 'Claves y servidores se colocan en un mismo anillo, y cada clave se guarda en el primer servidor que encuentra al avanzar. Si llega o se va un servidor, solo se mudan las claves de su trozo.',
	analogia: 'Como una carretera circular con gasolineras. Si vas siempre en el mismo sentido, paras en la primera que aparece. Si abren una nueva, solo cambian de sitio quienes pasaban por ella antes de llegar a la suya.',
	partes: [
		['Servidor', 'Un ordenador que guarda una parte de las claves y responde cuando alguien se las pide.'],
		['Anillo', 'Las posiciones que puede dar la función hash. Aquí van de la 0 a la 99, y después de la 99 viene otra vez la 0. Los de verdad tienen miles de millones.'],
		['Función hash', 'Una cuenta que convierte una clave o el nombre de un servidor en una posición, siempre la misma.'],
		['Marca', 'El lugar de un servidor en el anillo. Las marcas se dibujan por dentro, y las claves, por fuera.'],
		['Tramo', 'Lo que hay desde la marca anterior hasta la propia. Lleva el color del servidor que responde de él.'],
		['Nodo virtual', 'Cada una de las marcas de un servidor que tiene varias. Sirven para igualar el reparto.']
	],
	usos: [
		'Bases de datos repartidas entre muchos ordenadores, como Cassandra o Dynamo.',
		'Cachés repartidas: al añadir una máquina, casi todo lo guardado en las demás sigue sirviendo.',
		'Redes que sirven páginas y vídeos: deciden qué servidor guarda la copia de cada archivo.'
	],
	evitar: [
		'Si todo cabe en un solo ordenador: una tabla hash corriente es más sencilla y más rápida.',
		'Si el número de servidores no cambia nunca: basta el resto de dividir entre cuántos hay.',
		'Si hace falta recorrer las claves en orden: la función hash las desperdiga.'
	],
	errores: [
		'Creer que reparte por igual sin más. Con una marca por servidor, uno puede quedarse con la mitad del anillo.',
		'Olvidar la vuelta: una clave que cae después de la última marca pertenece a la primera.',
		'Mover claves que no están en el tramo afectado. Al añadir un servidor, las claves solo viajan hacia él.',
		'Tomar un nodo virtual por otro ordenador. Si se apaga un servidor, desaparecen todas sus marcas a la vez.',
		'Confundir el nombre: «consistente» no quiere decir que todas las copias de un dato estén al día. Quiere decir que casi todas las claves conservan su servidor.'
	]
};
